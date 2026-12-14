-- VM1-T109 · Vencimiento del aviso Simple editable desde BackOffice › Configuración
--
-- Decisión del fundador (13/12/2026): el aviso Simple vence a los 180 días desde su publicación
-- (valor por defecto) y esa cantidad de días la cambia el SuperAdmin desde el BackOffice, sin
-- tocar código ni hacer deploy. Reemplaza «el Simple no vence por ahora» (F-05, 04/12).
-- Destacado y Premium siguen en 30 días y quedan fuera de esta variable.
--
-- Se REUTILIZA la variable que ya existía: `public.configuracion.simple_duracion_dias` (la tarea la
-- nombraba `simple_dias_vigencia`; es la misma cosa, no se crea otra).
--
--   1. configuracion.simple_duracion_dias: valor inicial 180, obligatorio, entre 1 y 365 (el servidor
--      lo exige con una restricción CHECK y otra vez dentro de la función que lo cambia).
--   2. aviso.vencimiento_avisado_en: cuándo se avisó por email que el aviso está por vencer.
--   3. Trigger de aviso: deja que SOLO el sistema, dentro de la función de recálculo, mueva vence_en.
--   4. privado.recalcular_vencimiento_simple(): UNA sola función con la regla de recálculo.
--   5. public.bo_vigencia_simple(), bo_vista_previa_vigencia_simple(), bo_cambiar_vigencia_simple():
--      leer, estimar el efecto y cambiar el valor (SuperAdmin; auditado; sin IP ni user agent).
--   6. public.simple_por_vencer() y simple_marcar_avisados(): cola del email previo.
--
-- No se aplica a ningún entorno desde acá: la aplica quien revisa el PR (staging, luego producción).

-- ---------------------------------------------------------------------------------------------
-- 1. Configuración: 180 por defecto, obligatorio, 1 a 365
-- ---------------------------------------------------------------------------------------------
alter table public.configuracion drop constraint if exists configuracion_simple_duracion_dias_check;
update public.configuracion
set simple_duracion_dias = case when simple_duracion_dias is null then 180 else least(simple_duracion_dias, 365) end;
alter table public.configuracion alter column simple_duracion_dias set default 180;
alter table public.configuracion alter column simple_duracion_dias set not null;
alter table public.configuracion drop constraint if exists configuracion_simple_duracion_dias_rango;
alter table public.configuracion
  add constraint configuracion_simple_duracion_dias_rango check (simple_duracion_dias between 1 and 365);
comment on column public.configuracion.simple_duracion_dias is
  'Días que dura un aviso Simple desde su publicación (1 a 365; 180 por defecto). Lo cambia el SuperAdmin en BackOffice › Configuración con public.bo_cambiar_vigencia_simple().';

-- ---------------------------------------------------------------------------------------------
-- 2. Marca del email «por vencer»
-- ---------------------------------------------------------------------------------------------
alter table public.aviso add column if not exists vencimiento_avisado_en timestamptz;
comment on column public.aviso.vencimiento_avisado_en is
  'Cuándo se registró el email de aviso previo al vencimiento. Se limpia al republicar o cuando cambia vence_en. Nunca lo escribe el anunciante.';
create index if not exists aviso_por_vencer_idx on public.aviso (vence_en)
  where estado = 'activa' and vencimiento_avisado_en is null;

-- ---------------------------------------------------------------------------------------------
-- 3. Trigger de aviso
-- ---------------------------------------------------------------------------------------------
-- Igual que el de la migración de avisos, con dos cambios: (a) al publicar o republicar se limpia
-- vencimiento_avisado_en; (b) sin transición, vence_en y vencimiento_avisado_en solo se mueven si
-- el actor es el sistema y la transacción declara el recálculo o el registro del email.
create or replace function privado.aviso_antes_de_escribir()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_actor        text := public.aviso_actor();
  v_error        text;
  v_conf         public.configuracion;
  v_tipo         public.tipo_aviso;
  v_dias         integer;
  v_localidad    text;
  v_exenta       boolean;
  v_publicados   integer;
  v_inicio_dia   timestamptz;
  v_transicion   boolean := tg_op = 'UPDATE' and new.estado is distinct from old.estado;
  v_vence        timestamptz;
  v_avisado      timestamptz;
begin
  if v_actor is null then
    raise exception 'aviso_sin_permiso' using errcode = '42501';
  end if;

  -- Mantenimiento del sistema sobre la fecha de vencimiento (recálculo del Simple al cambiar su
  -- vigencia, o marca de «ya avisamos»): cambia solo esas dos fechas y nada más. No vuelve a
  -- validar el contenido del aviso: un dato viejo incompleto no puede frenar el cambio de vigencia.
  if tg_op = 'UPDATE' and v_actor = 'sistema' and not v_transicion
     and (current_setting('vm.recalculo_vencimiento', true) = 'si'
          or current_setting('vm.aviso_vencimiento', true) = 'si') then
    v_vence := new.vence_en;
    v_avisado := new.vencimiento_avisado_en;
    new := old;
    if current_setting('vm.recalculo_vencimiento', true) = 'si' then
      new.vence_en := v_vence;
    end if;
    new.vencimiento_avisado_en := v_avisado;
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- Todo aviso nace borrador y en el tipo gratuito (F-04).
    if new.estado <> 'borrador' then
      raise exception 'aviso_nace_borrador' using errcode = 'P0001';
    end if;
    new.tipo_aviso_id := public.aviso_tipo_inicial();
    new.slug := null;
    new.tipo_snapshot := null;
    new.creado_en := now();
    new.publicado_en := null;
    new.vence_en := null;
    new.vencimiento_avisado_en := null;
    new.pausado_en := null;
    new.pausada_por := null;
    new.eliminado_en := null;
    new.destaque_vence_en := null;
  else
    if old.estado = 'eliminada' then
      raise exception 'aviso_eliminado' using errcode = 'P0001';
    end if;
    if new.id <> old.id or new.anunciante_id <> old.anunciante_id
       or new.seccion_id <> old.seccion_id or new.creado_en <> old.creado_en
       or new.slug is distinct from old.slug and old.slug is not null then
      raise exception 'aviso_campo_inmutable' using errcode = 'P0001';
    end if;
  end if;
  new.actualizado_en := now();

  -- El rubro tiene que ser de la misma sección.
  if new.categoria_id is not null and not exists (
    select 1 from public.categoria c where c.id = new.categoria_id and c.seccion_id = new.seccion_id
  ) then
    raise exception 'aviso_categoria_de_otra_seccion' using errcode = 'P0001';
  end if;

  -- Derivados.
  new.descripcion_texto := public.aviso_texto_plano(new.descripcion_html);
  select exists (
    select 1 from public.seccion_campo sc
    where sc.seccion_id = new.seccion_id and sc.activo and sc.exime_ubicacion is not null
      and new.atributos ->> sc.clave = sc.exime_ubicacion
  ) into v_exenta;
  if v_exenta then
    new.localidad_id := null;
  end if;
  select l.provincia_id, l.nombre into new.provincia_id, v_localidad
  from public.localidad l where l.id = new.localidad_id;
  if new.localidad_id is null then
    new.provincia_id := null;
  end if;

  -- Transiciones: solo las de la tabla, por el actor que corresponde, con sus guardas.
  if v_transicion then
    if not public.aviso_transicion_permitida(old.estado, new.estado, v_actor) then
      raise exception 'aviso_transicion_no_permitida' using errcode = 'P0001',
        detail = format('%s -> %s (%s)', old.estado, new.estado, v_actor);
    end if;

    if new.estado = 'activa' and old.estado = 'pausada' then
      if v_actor = 'anunciante' and old.pausada_por = 'moderacion' then
        raise exception 'aviso_pausado_por_moderacion' using errcode = 'P0001';
      end if;
      if old.vence_en is not null and old.vence_en <= now() then
        raise exception 'aviso_vigencia_terminada' using errcode = 'P0001';
      end if;
    end if;

    if new.estado = 'vencida' and (old.vence_en is null or old.vence_en > now()) then
      raise exception 'aviso_todavia_vigente' using errcode = 'P0001';
    end if;

    -- Publicar o republicar: foto del tipo, vigencia, slug y límite diario.
    if new.estado = 'activa' and old.estado in ('borrador', 'vencida') then
      select * into v_tipo from public.tipo_aviso t where t.id = old.tipo_aviso_id;
      -- Un tipo pago solo lo publica el sistema con el pago acreditado (Fase 6).
      if v_tipo.precio_ars > 0 and v_actor <> 'sistema' then
        raise exception 'aviso_requiere_pago' using errcode = 'P0001';
      end if;
      select * into v_conf from public.configuracion where id;
      v_dias := (to_jsonb(v_conf) ->> v_tipo.duracion_config)::integer;

      if v_actor = 'anunciante' and v_tipo.precio_ars = 0 and v_conf.limite_avisos_diarios is not null then
        -- Serializa las publicaciones de un mismo anunciante para que el conteo sea exacto.
        perform pg_advisory_xact_lock(hashtextextended('aviso_publicar:' || new.anunciante_id::text, 0));
        v_inicio_dia := date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires')
                        at time zone 'America/Argentina/Buenos_Aires';
        select count(*) into v_publicados
        from public.aviso a
        where a.anunciante_id = new.anunciante_id and a.id <> new.id
          and a.publicado_en >= v_inicio_dia
          and coalesce((a.tipo_snapshot ->> 'precio_ars')::integer, 0) = 0;
        if v_publicados >= v_conf.limite_avisos_diarios then
          raise exception 'aviso_limite_diario' using errcode = 'P0001';
        end if;
      end if;

      new.publicado_en := now();
      new.vencimiento_avisado_en := null;
      new.vence_en := case when v_dias is null then null else new.publicado_en + make_interval(days => v_dias) end;
      new.tipo_snapshot := jsonb_build_object(
        'codigo', v_tipo.codigo, 'nombre', v_tipo.nombre, 'precio_ars', v_tipo.precio_ars, 'duracion_dias', v_dias);
      if new.slug is null then
        new.slug := public.aviso_slug(new.titulo, v_localidad, new.id);
      end if;
    end if;

    if new.estado = 'pausada' then
      new.pausado_en := now();
      new.pausada_por := case v_actor when 'anunciante' then 'anunciante' when 'moderacion' then 'moderacion' else 'reportes' end;
    elsif old.estado = 'pausada' then
      new.pausado_en := null;
      new.pausada_por := null;
    end if;

    if new.estado = 'eliminada' then
      new.eliminado_en := now();
    end if;
  elsif tg_op = 'UPDATE' then
    -- Sin transición, las marcas de estado no se tocan.
    new.publicado_en := old.publicado_en;
    -- Únicas excepciones, solo del sistema y dentro de su transacción: el recálculo del Simple al
    -- cambiar su vigencia (privado.recalcular_vencimiento_simple) y el registro del email de aviso.
    new.vence_en := case
      when v_actor = 'sistema' and current_setting('vm.recalculo_vencimiento', true) = 'si' then new.vence_en
      else old.vence_en end;
    new.vencimiento_avisado_en := case
      when v_actor = 'sistema' and current_setting('vm.recalculo_vencimiento', true) = 'si' then new.vencimiento_avisado_en
      when v_actor = 'sistema' and current_setting('vm.aviso_vencimiento', true) = 'si' then new.vencimiento_avisado_en
      else old.vencimiento_avisado_en end;
    new.pausado_en := old.pausado_en;
    new.pausada_por := old.pausada_por;
    new.eliminado_en := old.eliminado_en;
    new.tipo_snapshot := old.tipo_snapshot;
    new.tipo_aviso_id := case when v_actor = 'sistema' then new.tipo_aviso_id else old.tipo_aviso_id end;
  end if;

  -- Atributos: formato siempre que cambian; obligatorios al publicar.
  if tg_op = 'INSERT' or new.atributos is distinct from old.atributos or (v_transicion and new.estado = 'activa') then
    v_error := public.aviso_atributos_error(new.seccion_id, new.atributos, new.estado in ('activa', 'pausada'));
    if v_error is not null then
      raise exception 'aviso_%', v_error using errcode = 'P0001';
    end if;
  end if;

  -- Un aviso visible (o pausado) tiene que estar completo.
  if new.estado in ('activa', 'pausada') then
    if char_length(coalesce(btrim(new.titulo), '')) < 5 then
      raise exception 'aviso_incompleto:titulo' using errcode = 'P0001';
    elsif char_length(coalesce(new.descripcion_texto, '')) < 40 then
      raise exception 'aviso_incompleto:descripcion' using errcode = 'P0001';
    elsif new.categoria_id is null then
      raise exception 'aviso_incompleto:categoria' using errcode = 'P0001';
    elsif new.localidad_id is null and not v_exenta then
      raise exception 'aviso_incompleto:localidad' using errcode = 'P0001';
    elsif new.nombre_anunciante is null then
      raise exception 'aviso_incompleto:anunciante' using errcode = 'P0001';
    elsif new.contacto_email is null then
      raise exception 'aviso_incompleto:contacto_email' using errcode = 'P0001';
    elsif new.redireccion_url is null and not new.recibir_email and not new.recibir_whatsapp then
      raise exception 'aviso_incompleto:canales' using errcode = 'P0001';
    end if;
  end if;

  -- Con redirección a la web del anunciante no hay preguntas (PRD §6.3).
  if new.redireccion_url is not null and tg_op = 'UPDATE'
     and exists (select 1 from public.aviso_pregunta p where p.aviso_id = new.id) then
    raise exception 'aviso_redireccion_con_preguntas' using errcode = 'P0001';
  end if;

  return new;
end;
$$;
revoke execute on function privado.aviso_antes_de_escribir() from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. Recálculo (la ÚNICA regla; fácil de cambiar)
-- ---------------------------------------------------------------------------------------------
-- Regla vigente (propuesta pendiente de confirmación del fundador): al cambiar la cantidad de días,
-- los Simple ya publicados (activa o pausada) vencen `p_dias` días después de SU fecha de
-- publicación. Si esa fecha ya pasó, el proceso automático (privado.vencer_avisos) los pasa a
-- «vencida» en su próxima corrida. Para cambiar la regla (p. ej. «solo los nuevos toman el valor
-- nuevo») se toca únicamente esta función y la siguiente.
create or replace function privado.simple_vence_en(p_publicado_en timestamptz, p_dias integer)
returns timestamptz
language sql
immutable
set search_path = ''
as $$ select p_publicado_en + make_interval(days => p_dias) $$;
revoke execute on function privado.simple_vence_en(timestamptz, integer) from public, anon, authenticated;

-- Con p_aplicar = false no escribe nada: solo cuenta (vista previa para el SuperAdmin).
-- Devuelve cuántos avisos cambian de fecha y cuántos quedarían ya vencidos.
create or replace function privado.recalcular_vencimiento_simple(p_dias integer, p_aplicar boolean)
returns table (recalculados integer, pasan_a_vencer integer)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_dias is null or p_dias not between 1 and 365 then
    raise exception 'config_fuera_de_rango' using errcode = '22023';
  end if;

  -- Los Simple de verdad: los que hoy tienen el tipo cuya duración sale de simple_duracion_dias
  -- (un Destacado o Premium vigente no entra: su duración es la propia).
  if p_aplicar then
    perform set_config('vm.recalculo_vencimiento', 'si', true);
    with cambiados as (
      update public.aviso a
      set vence_en = privado.simple_vence_en(a.publicado_en, p_dias),
          vencimiento_avisado_en = null          -- una fecha nueva vuelve a merecer su aviso previo
      from public.tipo_aviso t
      where t.id = a.tipo_aviso_id and t.duracion_config = 'simple_duracion_dias'
        and a.estado in ('activa', 'pausada') and a.publicado_en is not null
        and a.vence_en is distinct from privado.simple_vence_en(a.publicado_en, p_dias)
      returning a.vence_en as nuevo, (select o.vence_en from public.aviso o where o.id = a.id) as anterior
    )
    select count(*)::integer,
           (count(*) filter (where nuevo <= now() and (anterior is null or anterior > now())))::integer
    into recalculados, pasan_a_vencer
    from cambiados;
    perform set_config('vm.recalculo_vencimiento', 'no', true);
  else
    select count(*)::integer,
           (count(*) filter (where privado.simple_vence_en(a.publicado_en, p_dias) <= now()
                               and (a.vence_en is null or a.vence_en > now())))::integer
    into recalculados, pasan_a_vencer
    from public.aviso a
    join public.tipo_aviso t on t.id = a.tipo_aviso_id and t.duracion_config = 'simple_duracion_dias'
    where a.estado in ('activa', 'pausada') and a.publicado_en is not null
      and a.vence_en is distinct from privado.simple_vence_en(a.publicado_en, p_dias);
  end if;
  return next;
end;
$$;
revoke execute on function privado.recalcular_vencimiento_simple(integer, boolean) from public, anon, authenticated;

-- Quién puede tocar la configuración: solo SuperAdmin activo (nunca user_metadata).
create or replace function privado.exigir_superadmin(p_actor uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_rol text;
begin
  select r.rol into v_rol
  from privado.rol_bo r
  where r.usuario_id = p_actor and r.activo and r.rol = 'superadmin';
  if v_rol is null then
    raise exception 'config_sin_permiso' using errcode = '42501';
  end if;
  return v_rol;
end;
$$;
revoke execute on function privado.exigir_superadmin(uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5. Funciones del BackOffice (solo service_role; el actor tiene que ser SuperAdmin activo)
-- ---------------------------------------------------------------------------------------------
-- Estado actual: valor, rango permitido y último cambio auditado (quién, cuándo, antes y después).
create or replace function public.bo_vigencia_simple(p_actor uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_dias   integer;
  v_cambio jsonb;
begin
  perform privado.exigir_superadmin(p_actor);
  select c.simple_duracion_dias into v_dias from public.configuracion c where c.id;
  select jsonb_build_object(
           'en', x.ocurrido_en,
           'por', coalesce((select u.email from auth.users u where u.id = x.actor_id), 'Usuario eliminado'),
           'antes', (x.antes ->> 'simple_duracion_dias')::integer,
           'despues', (x.despues ->> 'simple_duracion_dias')::integer)
  into v_cambio
  from public.auditoria x
  where x.accion = 'config_simple_dias' and x.entidad = 'configuracion'
  order by x.ocurrido_en desc, x.id desc
  limit 1;
  return jsonb_build_object(
    'dias', v_dias, 'minimo', 1, 'maximo', 365, 'por_defecto', 180,
    'ultimo_cambio', v_cambio,
    'simples_vigentes', (
      select count(*)::integer from public.aviso a
      join public.tipo_aviso t on t.id = a.tipo_aviso_id
      where t.duracion_config = 'simple_duracion_dias' and a.estado in ('activa', 'pausada')));
end;
$$;

-- Vista previa de solo lectura: cuántos avisos cambiarían de fecha y cuántos pasarían a vencer.
create or replace function public.bo_vista_previa_vigencia_simple(p_actor uuid, p_dias integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_r record;
begin
  perform privado.exigir_superadmin(p_actor);
  if p_dias is null or p_dias not between 1 and 365 then
    raise exception 'config_fuera_de_rango' using errcode = '22023';
  end if;
  select * into v_r from privado.recalcular_vencimiento_simple(p_dias, false);
  return jsonb_build_object('dias', p_dias, 'recalculados', v_r.recalculados, 'pasan_a_vencer', v_r.pasan_a_vencer);
end;
$$;

-- Cambia el valor, recalcula los Simple publicados y audita, todo en una transacción.
-- Mismo valor = no hace nada y no audita.
create or replace function public.bo_cambiar_vigencia_simple(p_actor uuid, p_dias integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol   text;
  v_antes integer;
  v_r     record;
begin
  v_rol := privado.exigir_superadmin(p_actor);
  if p_dias is null or p_dias not between 1 and 365 then
    raise exception 'config_fuera_de_rango' using errcode = '22023';
  end if;
  perform pg_advisory_xact_lock(hashtext('vm.configuracion'));
  select c.simple_duracion_dias into v_antes from public.configuracion c where c.id for update;
  if v_antes = p_dias then
    return jsonb_build_object('dias', p_dias, 'antes', v_antes, 'cambio', false, 'recalculados', 0, 'pasan_a_vencer', 0);
  end if;
  update public.configuracion set simple_duracion_dias = p_dias where id;
  select * into v_r from privado.recalcular_vencimiento_simple(p_dias, true);
  insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues, meta)
  values (p_actor, v_rol, 'config_simple_dias', 'configuracion', 'simple_duracion_dias',
          jsonb_build_object('simple_duracion_dias', v_antes),
          jsonb_build_object('simple_duracion_dias', p_dias),
          jsonb_build_object('recalculados', v_r.recalculados, 'pasan_a_vencer', v_r.pasan_a_vencer));
  return jsonb_build_object('dias', p_dias, 'antes', v_antes, 'cambio', true,
                            'recalculados', v_r.recalculados, 'pasan_a_vencer', v_r.pasan_a_vencer);
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 6. Email previo al vencimiento (la base decide a quién; el envío lo hace el servidor)
-- ---------------------------------------------------------------------------------------------
-- Mismo criterio que el destaque por vencer (F-14): 3 días antes, con la opción de renovar
-- (renovar = republicar desde Mis avisos). Devuelve los Simple activos que vencen dentro de
-- `p_dias_antes` días y todavía no fueron avisados. El email es el de la cuenta del anunciante.
create or replace function public.simple_por_vencer(p_dias_antes integer default 3, p_limite integer default 200)
returns table (aviso_id bigint, codigo text, titulo text, slug text, vence_en timestamptz, email text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, a.codigo, a.titulo, a.slug, a.vence_en, u.email::text
  from public.aviso a
  join public.tipo_aviso t on t.id = a.tipo_aviso_id and t.duracion_config = 'simple_duracion_dias'
  join auth.users u on u.id = a.anunciante_id
  where a.estado = 'activa'
    and a.vencimiento_avisado_en is null
    and a.vence_en is not null
    and a.vence_en > now()
    and a.vence_en <= now() + make_interval(days => greatest(1, least(coalesce(p_dias_antes, 3), 30)))
    and u.email is not null
  order by a.vence_en, a.id
  limit greatest(1, least(coalesce(p_limite, 200), 1000));
$$;

-- Registra que el email ya salió (para no repetirlo). Devuelve cuántos avisos marcó.
create or replace function public.simple_marcar_avisados(p_aviso_ids bigint[])
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_n integer;
begin
  perform set_config('vm.aviso_vencimiento', 'si', true);
  update public.aviso
  set vencimiento_avisado_en = now()
  where id = any (coalesce(p_aviso_ids, '{}')) and estado = 'activa' and vencimiento_avisado_en is null;
  get diagnostics v_n = row_count;
  perform set_config('vm.aviso_vencimiento', 'no', true);
  return v_n;
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.bo_vigencia_simple(uuid)',
    'public.bo_vista_previa_vigencia_simple(uuid, integer)',
    'public.bo_cambiar_vigencia_simple(uuid, integer)',
    'public.simple_por_vencer(integer, integer)',
    'public.simple_marcar_avisados(bigint[])'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- 7. Recálculo inicial
-- ---------------------------------------------------------------------------------------------
-- Hasta hoy el Simple no vencía (`vence_en` vacío). Con la regla nueva (180 días) los Simple ya
-- publicados toman su fecha desde la publicación, igual que cuando el SuperAdmin cambie el valor.
-- Es idempotente: sin avisos o con las fechas ya puestas no toca nada. Si algún Simple se publicó
-- hace más de 180 días, el proceso automático lo pasa a «vencida» en su próxima corrida.
select privado.recalcular_vencimiento_simple(180, true);
