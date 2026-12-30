-- VM1-T76 + VM1-T82: moderación mínima y «Denunciar».
--
-- Qué hace
--   1. `reporte_aviso`: las denuncias que llegan desde «Denunciar» (F-09, F-10, F-11), con número
--      R-xxxx. RLS activa, sin políticas y sin permisos para nadie de la API: se escribe y se lee solo
--      por las funciones de abajo. No guarda IP ni user agent; el email es opcional.
--   2. `reporte_aviso_crear()`: única puerta de alta (solo service_role: el servidor ya validó
--      reCAPTCHA y límites). Un repetido devuelve exactamente lo mismo que un alta: `ok` y un número
--      nuevo. Ese número queda en una fila mínima (`repetido`, sin descripción ni email) que apunta al
--      reporte original, así quien lo cite se puede encontrar.
--   3. `aviso.moderacion_motivo`: el motivo que cargó el SuperAdmin al pausar o eliminar. Lo lee el
--      dueño del aviso (Mis avisos); anon no. Nunca lleva datos de quien denunció.
--   4. Trigger de `aviso`: guarda y limpia ese motivo, y cierra un hueco: un aviso pausado por la
--      moderación que después vencía se podía republicar desde la cuenta. Ahora el bloqueo sigue.
--   5. Funciones del BackOffice (`bo_listar_avisos`, `bo_moderar_aviso`, `bo_listar_reportes`,
--      `bo_descartar_reporte`, `bo_contar_reportes_abiertos`). A diferencia de las de Notas, se llaman
--      con la sesión de la persona (no con la clave de servicio) y cada una exige
--      `public.mi_rol_bo() = 'superadmin'`, que solo responde si la sesión pasó la verificación en dos
--      pasos (aal2): el rol y el segundo factor los comprueba la base, y el actor de la auditoría
--      sale del token, no de un parámetro.
--
-- Fuera de alcance: pausa automática por cantidad de reportes y emails (al denunciante y al anunciante).
--
-- No se aplica a ningún entorno desde acá: la aplica quien revisa el PR (staging, luego producción).

-- ---------------------------------------------------------------------------------------------
-- 1. Reportes
-- ---------------------------------------------------------------------------------------------
create table public.reporte_aviso (
  id          bigint generated always as identity primary key,
  -- R-0001 (mínimo 4 dígitos, sin cortar), como el código del aviso.
  codigo      text not null generated always as ('R-' || lpad(id::text, greatest(4, char_length(id::text)), '0')) stored unique,
  aviso_id    bigint not null references public.aviso (id) on delete cascade,
  -- Claves de MOTIVOS_DENUNCIA (packages/validacion); las etiquetas son las del diseño.
  motivo      text not null check (motivo in ('falso', 'pide_dinero', 'contacto_falso', 'ofensivo',
                                              'no_disponible', 'categoria', 'otro')),
  descripcion text check (descripcion is null or char_length(btrim(descripcion)) between 10 and 1000),
  email       text check (email is null or (char_length(email) <= 254 and email = lower(email)
                                            and email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$')),
  -- abierto · pausado («Pausó el aviso») · resuelto (se eliminó el aviso) · descartado · repetido
  estado      text not null default 'abierto'
              check (estado in ('abierto', 'pausado', 'resuelto', 'descartado', 'repetido')),
  repetido_de bigint references public.reporte_aviso (id) on delete cascade,
  -- Para reconocer el mismo texto enviado dos veces (sin mayúsculas, tildes ni espacios de más).
  huella      text generated always as (
                md5(lower(public.f_unaccent(regexp_replace(btrim(descripcion), '\s+', ' ', 'g'))))) stored,
  creado_en   timestamptz not null default now(),
  cerrado_en  timestamptz,
  -- Sin FK a auth.users, como la auditoría: el registro sobrevive al usuario.
  cerrado_por uuid,
  constraint reporte_aviso_repetido check (
    (estado = 'repetido') = (repetido_de is not null)
    and (estado <> 'repetido' or (descripcion is null and email is null))
    and (estado = 'repetido' or descripcion is not null)),
  constraint reporte_aviso_cierre check ((estado in ('pausado', 'resuelto', 'descartado')) = (cerrado_en is not null))
);
comment on table public.reporte_aviso is
  'Denuncias de avisos (F-10, F-11). Se escribe y se lee solo por funciones. Sin IP ni user agent.';

create index reporte_aviso_aviso_idx on public.reporte_aviso (aviso_id, id desc);
-- Bandeja, contador del menú, abiertos por aviso y detección de repetidos.
create index reporte_aviso_abierto_idx on public.reporte_aviso (aviso_id, id desc) where estado = 'abierto';
create index reporte_aviso_estado_idx on public.reporte_aviso (estado, id desc);
create index reporte_aviso_repetido_idx on public.reporte_aviso (repetido_de) where repetido_de is not null;

alter table public.reporte_aviso enable row level security;
revoke all on public.reporte_aviso from public, anon, authenticated, service_role;

-- ---------------------------------------------------------------------------------------------
-- 2. Alta de un reporte (la única puerta)
-- ---------------------------------------------------------------------------------------------
-- resultado: ok | aviso_no_activo | datos. Un repetido (mismo aviso y mismo email, o mismo texto, con el
-- reporte anterior todavía abierto) también es `ok` con un número nuevo: ni el servidor ni quien
-- denuncia pueden distinguirlo, así nadie averigua si un correo ya denunció el aviso.
create or replace function public.reporte_aviso_crear(
  p_aviso_id    bigint,
  p_motivo      text,
  p_descripcion text,
  p_email       text
)
returns table (resultado text, codigo text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_desc   text := btrim(coalesce(p_descripcion, ''));
  v_email  text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  v_previo bigint;
  v_codigo text;
begin
  if not exists (
    select 1 from public.aviso a
    where a.id = p_aviso_id and a.estado = 'activa' and (a.vence_en is null or a.vence_en > now())
  ) then
    return query select 'aviso_no_activo'::text, null::text; return;
  end if;

  -- Dos envíos iguales a la vez: el segundo espera y se reconoce como repetido.
  perform pg_advisory_xact_lock(hashtextextended('reporte_aviso:' || p_aviso_id::text, 0));

  select r.id into v_previo
  from public.reporte_aviso r
  where r.aviso_id = p_aviso_id and r.estado = 'abierto'
    and ((v_email is not null and r.email = v_email)
         or r.huella = md5(lower(public.f_unaccent(regexp_replace(v_desc, '\s+', ' ', 'g')))))
  order by r.id
  limit 1;

  begin
    if v_previo is null then
      insert into public.reporte_aviso as n (aviso_id, motivo, descripcion, email)
      values (p_aviso_id, p_motivo, v_desc, v_email)
      returning n.codigo into v_codigo;
    else
      insert into public.reporte_aviso as n (aviso_id, motivo, estado, repetido_de)
      values (p_aviso_id, p_motivo, 'repetido', v_previo)
      returning n.codigo into v_codigo;
    end if;
  exception
    when check_violation or not_null_violation then
      return query select 'datos'::text, null::text; return;
  end;
  return query select 'ok'::text, v_codigo;
end;
$$;
comment on function public.reporte_aviso_crear(bigint, text, text, text) is
  'Alta de una denuncia. Solo service_role: el servidor valida reCAPTCHA y límites antes. Un repetido responde igual que un alta.';
revoke execute on function public.reporte_aviso_crear(bigint, text, text, text) from public, anon, authenticated;
grant execute on function public.reporte_aviso_crear(bigint, text, text, text) to service_role;

-- ---------------------------------------------------------------------------------------------
-- 3. Motivo de la moderación en el aviso
-- ---------------------------------------------------------------------------------------------
-- El dueño ya lee todas las columnas de sus avisos (grant select + RLS). No puede escribir esta: los
-- permisos de insert y update de `authenticated` son por columna y no la incluyen. Anon no la lee.
alter table public.aviso add column moderacion_motivo text
  check (moderacion_motivo is null or char_length(btrim(moderacion_motivo)) between 5 and 500);
comment on column public.aviso.moderacion_motivo is
  'Por qué lo pausó o eliminó la moderación. Lo ve el anunciante en Mis avisos: nunca datos de quien denunció.';

-- Listado del BackOffice: búsqueda por título (contiene, sin mayúsculas ni tildes) y filtro por estado.
create index aviso_titulo_trgm_idx on public.aviso
  using gin (public.f_unaccent(lower(titulo)) extensions.gin_trgm_ops);
create index aviso_estado_id_idx on public.aviso (estado, id desc);

-- ---------------------------------------------------------------------------------------------
-- 4. Quién escribe y trigger de aviso
-- ---------------------------------------------------------------------------------------------
-- Suma un caso a la versión anterior: dentro de `bo_moderar_aviso` (SECURITY DEFINER, corre como el
-- dueño de la función) la transacción declara que el actor es la moderación. La declaración solo
-- cuenta para los roles internos: un anunciante sigue siendo `anunciante`, diga lo que diga.
create or replace function public.aviso_actor()
returns text
language sql
stable
set search_path = ''
as $$
  select case
    when current_user = 'authenticated' then 'anunciante'
    when current_user = 'anon' then null
    when current_user = 'service_role' then
      case when current_setting('vm.actor', true) = 'sistema' then 'sistema' else 'moderacion' end
    else
      case when current_setting('vm.actor', true) = 'moderacion' then 'moderacion' else 'sistema' end
  end
$$;

-- Igual que la versión de 20261216120000, con cuatro cambios: (a) `moderacion_motivo` se guarda al pausar o
-- eliminar desde la moderación y se borra cuando esa decisión deja de regir; (b) sin transición no se
-- toca; (c) un aviso pausado por la moderación que vence conserva el bloqueo y el anunciante no lo
-- puede republicar; (d) la moderación puede pausar un aviso aunque su contenido viejo esté incompleto.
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
  v_renueva      boolean := false;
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

  -- Renovación del Simple: el anunciante la pide escribiendo renovado_en (Mis avisos o el link del
  -- email «por vencer»). Solo él, sin cambiar de estado y dentro de la ventana previa al vencimiento.
  if tg_op = 'UPDATE' and not v_transicion and new.renovado_en is distinct from old.renovado_en then
    -- Se puede solo si es un Simple activo (su duración sale de simple_duracion_dias) que vence
    -- dentro de los próximos 7 días y todavía no venció. Va acá adentro (y no en una función de
    -- `privado`) porque el trigger corre con los permisos del anunciante.
    if v_actor <> 'anunciante'
       or not (old.estado = 'activa'
               and old.vence_en is not null
               and old.vence_en > now()
               and old.vence_en <= now() + make_interval(days => public.simple_dias_aviso_previo())
               and exists (select 1 from public.tipo_aviso t
                           where t.id = old.tipo_aviso_id and t.duracion_config = 'simple_duracion_dias')) then
      raise exception 'aviso_renovacion_no_disponible' using errcode = 'P0001';
    end if;
    v_renueva := true;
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
    new.renovado_en := null;
    new.pausado_en := null;
    new.pausada_por := null;
    new.moderacion_motivo := null;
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
    new.renovado_en := old.renovado_en;
    if not public.aviso_transicion_permitida(old.estado, new.estado, v_actor) then
      raise exception 'aviso_transicion_no_permitida' using errcode = 'P0001',
        detail = format('%s -> %s (%s)', old.estado, new.estado, v_actor);
    end if;

    -- Lo que pausó la moderación solo lo reactiva la moderación, aunque mientras tanto haya vencido.
    if new.estado = 'activa' and v_actor = 'anunciante' and old.pausada_por = 'moderacion' then
      raise exception 'aviso_pausado_por_moderacion' using errcode = 'P0001';
    end if;
    if new.estado = 'activa' and old.estado = 'pausada' then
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
      new.renovado_en := null;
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
    elsif new.estado = 'vencida' and old.pausada_por = 'moderacion' then
      -- Vence, pero el bloqueo de la moderación sigue en pie.
      new.pausado_en := old.pausado_en;
      new.pausada_por := old.pausada_por;
    else
      new.pausado_en := null;
      new.pausada_por := null;
    end if;

    -- El motivo que ve el anunciante existe solo mientras rige una decisión de la moderación.
    new.moderacion_motivo := case
      when v_actor = 'moderacion' and new.estado in ('pausada', 'eliminada') then new.moderacion_motivo
      when new.estado = 'vencida' and new.pausada_por = 'moderacion' then old.moderacion_motivo
      else null end;

    if new.estado = 'eliminada' then
      new.eliminado_en := now();
    end if;
  elsif tg_op = 'UPDATE' then
    -- Sin transición, las marcas de estado no se tocan.
    new.publicado_en := old.publicado_en;
    -- Únicas excepciones, solo del sistema y dentro de su transacción: el recálculo del Simple al
    -- cambiar su vigencia (privado.recalcular_vencimiento_simple) y el registro del email de aviso.
    if v_renueva then
      -- Renovar: los días vuelven a contar desde ahora, con la vigencia configurada hoy.
      select * into v_conf from public.configuracion where id;
      new.renovado_en := now();
      -- Misma fórmula que privado.simple_vence_en (inline: el trigger no llega al esquema privado).
      new.vence_en := new.renovado_en + make_interval(days => v_conf.simple_duracion_dias);
      new.vencimiento_avisado_en := null;
    else
      new.renovado_en := old.renovado_en;
      new.vence_en := case
        when v_actor = 'sistema' and current_setting('vm.recalculo_vencimiento', true) = 'si' then new.vence_en
        else old.vence_en end;
      new.vencimiento_avisado_en := case
        when v_actor = 'sistema' and current_setting('vm.recalculo_vencimiento', true) = 'si' then new.vencimiento_avisado_en
        when v_actor = 'sistema' and current_setting('vm.aviso_vencimiento', true) = 'si' then new.vencimiento_avisado_en
        else old.vencimiento_avisado_en end;
    end if;
    new.pausado_en := old.pausado_en;
    new.pausada_por := old.pausada_por;
    new.moderacion_motivo := old.moderacion_motivo;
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

  -- Un aviso visible (o pausado) tiene que estar completo. Excepción: pausarlo desde la moderación (o
  -- el sistema) no se frena porque el contenido viejo esté incompleto: lo urgente es sacarlo del sitio.
  if new.estado = 'activa' or (new.estado = 'pausada' and not (v_transicion and v_actor <> 'anunciante')) then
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
-- 5. Funciones del BackOffice
-- ---------------------------------------------------------------------------------------------
-- La sesión que llama tiene que ser de un SuperAdmin activo y con segundo factor (aal2).
create or replace function privado.exigir_sesion_superadmin()
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_rol text := public.mi_rol_bo();
begin
  if v_rol is distinct from 'superadmin' then
    raise exception 'moderacion_sin_permiso' using errcode = '42501';
  end if;
  return v_rol;
end;
$$;
revoke execute on function privado.exigir_sesion_superadmin() from public, anon, authenticated;

-- Texto de búsqueda como patrón de LIKE: sin mayúsculas ni tildes y con los comodines escapados.
create or replace function privado.patron_busqueda(p_q text)
returns text
language sql
immutable
set search_path = ''
as $$
  select '%' || public.f_unaccent(lower(replace(replace(replace(
           left(nullif(btrim(coalesce(p_q, '')), ''), 120), '\', '\\'), '%', '\%'), '_', '\_'))) || '%'
$$;
revoke execute on function privado.patron_busqueda(text) from public, anon, authenticated;

-- «#vm-1048», «VM-1048» o «1048» -> «VM-1048» (y lo mismo con R-).
create or replace function privado.codigo_buscado(p_q text, p_prefijo text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when x.q ~ '^[0-9]{1,18}$'
              then p_prefijo || '-' || lpad(x.q, greatest(4, char_length(x.q)), '0')
              else x.q end
  from (select upper(ltrim(btrim(coalesce(p_q, '')), '#')) as q) x
$$;
revoke execute on function privado.codigo_buscado(text, text) from public, anon, authenticated;

-- Una página de todos los avisos del sitio, del más nuevo al más viejo, con paginación por cursor sobre
-- el id. `p_sentido`: 'despues' (hacia los más viejos) o 'antes'. SQL dinámico solo para que la base
-- elija el índice según los filtros que llegan: los valores van siempre como parámetros.
create or replace function public.bo_listar_avisos(
  p_estado    text default null,
  p_q         text default null,
  p_cursor_id bigint default null,
  p_sentido   text default 'despues',
  p_limite    integer default 20
)
returns table (
  id bigint, codigo text, slug text, titulo text, descripcion text, seccion_slug text, seccion text,
  localidad text, provincia_slug text, provincia text, anunciante text, email text,
  estado text, pausada_por text, moderacion_motivo text, tipo_codigo text, tipo_nombre text,
  creado_en timestamptz, publicado_en timestamptz, vence_en timestamptz,
  vistas integer, interesados integer, reportes_abiertos integer, historial jsonb,
  total bigint, antes bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  c_filtro constant text :=
    '($1::public.aviso_estado is null or a.estado = $1::public.aviso_estado)
     and ($2::text is null or a.codigo = $3 or public.f_unaccent(lower(a.titulo)) like $2)';
  v_limite  integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_sentido text := coalesce(p_sentido, 'despues');
  v_patron  text := privado.patron_busqueda(p_q);
  v_codigo  text := privado.codigo_buscado(p_q, 'VM');
  v_ids     bigint[];
  v_total   bigint;
  v_antes   bigint;
begin
  perform privado.exigir_sesion_superadmin();
  if v_sentido not in ('despues', 'antes')
     or (p_estado is not null and p_estado not in ('borrador', 'activa', 'pausada', 'vencida', 'eliminada')) then
    raise exception 'moderacion_filtro_invalido' using errcode = '22023';
  end if;

  execute format(
    'select array_agg(p.id order by p.id desc) from (
       select a.id from public.aviso a where %s and ($4::bigint is null or a.id %s $4) order by a.id %s limit $5) p',
    c_filtro, case v_sentido when 'antes' then '>' else '<' end, case v_sentido when 'antes' then 'asc' else 'desc' end)
    into v_ids using p_estado, v_patron, v_codigo, p_cursor_id, v_limite;
  if v_ids is null then
    return;
  end if;
  execute format('select count(*), count(*) filter (where a.id > $4) from public.aviso a where %s', c_filtro)
    into v_total, v_antes using p_estado, v_patron, v_codigo, v_ids[1];

  return query
  select a.id, a.codigo, a.slug, a.titulo, a.descripcion_texto, s.slug, s.nombre,
         l.nombre, pr.slug, pr.nombre, coalesce(a.nombre_anunciante, an.nombre_visible), a.contacto_email,
         a.estado::text, a.pausada_por, a.moderacion_motivo, t.codigo, t.nombre,
         a.creado_en, a.publicado_en, a.vence_en,
         (select count(*)::integer from public.aviso_vista v
           where v.aviso_id = a.id and v.creado_en > now() - interval '30 days'),
         (select count(*)::integer from public.contacto c where c.aviso_id = a.id),
         (select count(*)::integer from public.reporte_aviso r where r.aviso_id = a.id and r.estado = 'abierto'),
         coalesce((select jsonb_agg(jsonb_build_object('accion', h.accion, 'en', h.ocurrido_en, 'motivo', h.meta ->> 'motivo')
                                    order by h.ocurrido_en, h.id)
                   from (select x.id, x.accion, x.ocurrido_en, x.meta from public.auditoria x
                         where x.entidad = 'aviso' and x.entidad_id = a.id::text
                         order by x.ocurrido_en desc limit 20) h), '[]'::jsonb),
         v_total, v_antes
  from public.aviso a
  join public.seccion s on s.id = a.seccion_id
  join public.tipo_aviso t on t.id = a.tipo_aviso_id
  join public.anunciante an on an.id = a.anunciante_id
  left join public.localidad l on l.id = a.localidad_id
  left join public.provincia pr on pr.id = a.provincia_id
  where a.id = any (v_ids)
  order by a.id desc;
end;
$$;

-- Pausar, reactivar o eliminar (borrado lógico) un aviso, con motivo obligatorio. El cambio, el cierre de
-- sus reportes abiertos y la auditoría van en la misma transacción. `p_reporte_id`: el reporte desde
-- el que se decidió (opcional; queda en la auditoría).
-- Errores: moderacion_sin_permiso, moderacion_motivo, moderacion_motivo_datos, aviso_no_existe,
-- reporte_no_existe, moderacion_estado (el aviso ya no está en un estado que lo permita), y los del trigger.
create or replace function public.bo_moderar_aviso(
  p_aviso_id   bigint,
  p_accion     text,
  p_motivo     text,
  p_reporte_id bigint default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol      text;
  v_motivo   text := btrim(coalesce(p_motivo, ''));
  v_antes    public.aviso;
  v_nuevo    public.aviso;
  v_reporte  text;
  v_cerrados text[];
begin
  v_rol := privado.exigir_sesion_superadmin();
  if p_accion is null or p_accion not in ('pausar', 'reactivar', 'eliminar') then
    raise exception 'moderacion_accion_invalida' using errcode = '22023';
  end if;
  if char_length(v_motivo) not between 5 and 500 then
    raise exception 'moderacion_motivo' using errcode = '22023';
  end if;

  select * into v_antes from public.aviso a where a.id = p_aviso_id for update;
  if not found then
    raise exception 'aviso_no_existe' using errcode = 'P0002';
  end if;
  if p_reporte_id is not null then
    select r.codigo into v_reporte from public.reporte_aviso r where r.id = p_reporte_id and r.aviso_id = p_aviso_id;
    if not found then
      raise exception 'reporte_no_existe' using errcode = 'P0002';
    end if;
  end if;

  if not coalesce(case p_accion
    when 'pausar' then v_antes.estado = 'activa'
    -- Lo que pausó el propio anunciante lo reactiva él. Lo pausado acá se levanta aunque haya vencido.
    when 'reactivar' then (v_antes.estado = 'pausada' and v_antes.pausada_por in ('moderacion', 'reportes'))
                          or (v_antes.estado = 'vencida' and v_antes.pausada_por = 'moderacion')
    else v_antes.estado <> 'eliminada' end, false)
  then
    raise exception 'moderacion_estado' using errcode = 'P0001';
  end if;

  -- El anunciante lee el motivo: no puede incluir el correo de quien denunció.
  if exists (select 1 from public.reporte_aviso r
             where r.aviso_id = p_aviso_id and r.email is not null and strpos(lower(v_motivo), r.email) > 0) then
    raise exception 'moderacion_motivo_datos' using errcode = '22023';
  end if;

  perform set_config('vm.actor', 'moderacion', true);
  update public.aviso a
     set estado = (case p_accion when 'pausar' then 'pausada' when 'reactivar' then 'activa' else 'eliminada' end)::public.aviso_estado,
         moderacion_motivo = case when p_accion = 'reactivar' then null else v_motivo end
   where a.id = p_aviso_id
   returning * into v_nuevo;
  perform set_config('vm.actor', '', true);

  -- La decisión responde a todos los reportes abiertos del aviso.
  if p_accion <> 'reactivar' then
    with cerrados as (
      update public.reporte_aviso r
         set estado = case p_accion when 'pausar' then 'pausado' else 'resuelto' end,
             cerrado_en = now(), cerrado_por = auth.uid()
       where r.aviso_id = p_aviso_id and r.estado = 'abierto'
       returning r.codigo
    )
    select array_agg(c.codigo order by c.codigo) into v_cerrados from cerrados c;
  end if;

  -- Auditoría: quién, qué, cuándo, antes y después. Sin IP, user agent ni datos de quien denunció.
  insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues, meta)
  values (auth.uid(), v_rol, 'aviso_' || p_accion, 'aviso', p_aviso_id::text,
          jsonb_build_object('estado', v_antes.estado, 'pausada_por', v_antes.pausada_por, 'motivo', v_antes.moderacion_motivo),
          jsonb_build_object('estado', v_nuevo.estado, 'pausada_por', v_nuevo.pausada_por, 'motivo', v_nuevo.moderacion_motivo),
          jsonb_strip_nulls(jsonb_build_object('codigo', v_nuevo.codigo, 'motivo', v_motivo, 'reporte', v_reporte))
          || jsonb_build_object('reportes_cerrados', to_jsonb(coalesce(v_cerrados, '{}'))));

  return jsonb_build_object('id', v_nuevo.id, 'codigo', v_nuevo.codigo, 'titulo', v_nuevo.titulo, 'estado', v_nuevo.estado);
end;
$$;

-- Una página de la bandeja de reportes, del más nuevo al más viejo. Los repetidos no se listan; si se
-- busca su número, aparece el reporte original.
create or replace function public.bo_listar_reportes(
  p_estado    text default null,
  p_motivo    text default null,
  p_q         text default null,
  p_cursor_id bigint default null,
  p_sentido   text default 'despues',
  p_limite    integer default 20
)
returns table (
  id bigint, codigo text, motivo text, descripcion text, email text, estado text, creado_en timestamptz,
  aviso_id bigint, aviso_codigo text, aviso_titulo text, aviso_estado text,
  reportes_abiertos integer, total bigint, antes bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  c_filtro constant text :=
    'r.estado <> ''repetido''
     and ($1::text is null or r.estado = $1)
     and ($2::text is null or r.motivo = $2)
     and ($3::text is null or r.codigo = $4 or a.codigo = $5 or public.f_unaccent(lower(a.titulo)) like $3
          or r.id = (select x.repetido_de from public.reporte_aviso x where x.codigo = $4))';
  v_limite  integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_sentido text := coalesce(p_sentido, 'despues');
  v_patron  text := privado.patron_busqueda(p_q);
  v_reporte text := privado.codigo_buscado(p_q, 'R');
  v_aviso   text := privado.codigo_buscado(p_q, 'VM');
  v_ids     bigint[];
  v_total   bigint;
  v_antes   bigint;
begin
  perform privado.exigir_sesion_superadmin();
  if v_sentido not in ('despues', 'antes')
     or (p_estado is not null and p_estado not in ('abierto', 'pausado', 'resuelto', 'descartado')) then
    raise exception 'moderacion_filtro_invalido' using errcode = '22023';
  end if;

  execute format(
    'select array_agg(p.id order by p.id desc) from (
       select r.id from public.reporte_aviso r join public.aviso a on a.id = r.aviso_id
       where %s and ($6::bigint is null or r.id %s $6) order by r.id %s limit $7) p',
    c_filtro, case v_sentido when 'antes' then '>' else '<' end, case v_sentido when 'antes' then 'asc' else 'desc' end)
    into v_ids using p_estado, p_motivo, v_patron, v_reporte, v_aviso, p_cursor_id, v_limite;
  if v_ids is null then
    return;
  end if;
  execute format(
    'select count(*), count(*) filter (where r.id > $6)
     from public.reporte_aviso r join public.aviso a on a.id = r.aviso_id where %s', c_filtro)
    into v_total, v_antes using p_estado, p_motivo, v_patron, v_reporte, v_aviso, v_ids[1];

  return query
  select r.id, r.codigo, r.motivo, r.descripcion, r.email, r.estado, r.creado_en,
         a.id, a.codigo, a.titulo, a.estado::text,
         (select count(*)::integer from public.reporte_aviso x where x.aviso_id = a.id and x.estado = 'abierto'),
         v_total, v_antes
  from public.reporte_aviso r
  join public.aviso a on a.id = r.aviso_id
  where r.id = any (v_ids)
  order by r.id desc;
end;
$$;

-- Descarta un reporte abierto: el aviso no cambia.
create or replace function public.bo_descartar_reporte(p_reporte_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol    text;
  v_previo public.reporte_aviso;
  v_aviso  public.aviso;
begin
  v_rol := privado.exigir_sesion_superadmin();
  select * into v_previo from public.reporte_aviso r where r.id = p_reporte_id and r.estado <> 'repetido' for update;
  if not found then
    raise exception 'reporte_no_existe' using errcode = 'P0002';
  end if;
  if v_previo.estado <> 'abierto' then
    raise exception 'moderacion_estado' using errcode = 'P0001';
  end if;
  update public.reporte_aviso r set estado = 'descartado', cerrado_en = now(), cerrado_por = auth.uid()
  where r.id = p_reporte_id;
  select * into v_aviso from public.aviso a where a.id = v_previo.aviso_id;
  insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues, meta)
  values (auth.uid(), v_rol, 'reporte_descartar', 'reporte_aviso', p_reporte_id::text,
          jsonb_build_object('estado', 'abierto'), jsonb_build_object('estado', 'descartado'),
          jsonb_build_object('codigo', v_previo.codigo, 'aviso', v_aviso.codigo));
  return jsonb_build_object('id', v_previo.id, 'codigo', v_previo.codigo, 'aviso_estado', v_aviso.estado);
end;
$$;

-- Número del menú («Reportes»).
create or replace function public.bo_contar_reportes_abiertos()
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform privado.exigir_sesion_superadmin();
  return (select count(*)::integer from public.reporte_aviso r where r.estado = 'abierto');
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.bo_listar_avisos(text, text, bigint, text, integer)',
    'public.bo_moderar_aviso(bigint, text, text, bigint)',
    'public.bo_listar_reportes(text, text, text, bigint, text, integer)',
    'public.bo_descartar_reporte(bigint)',
    'public.bo_contar_reportes_abiertos()'
  ] loop
    -- `authenticated` las puede llamar, pero sin rol de SuperAdmin y aal2 responden 42501.
    execute format('revoke execute on function %s from public, anon, service_role', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end
$$;
