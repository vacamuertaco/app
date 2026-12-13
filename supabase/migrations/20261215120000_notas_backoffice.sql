-- T58: notas desde el BackOffice (apps/admin › Contenido › Notas).
--
-- Se aplica a mano, primero en staging y después en producción. Idempotente: se puede correr dos
-- veces (el bucket `notas` ya existe en staging con las imágenes de ejemplo y no se toca ninguna).
--
-- Quién escribe: solo el servidor del BackOffice, con la clave de servicio. `nota` sigue sin
-- políticas ni permisos de escritura para anon ni authenticated. Cada función `bo_*` exige,
-- además, que el actor (el usuario que ya verificó el servidor) tenga un rol activo con acceso
-- en `privado.rol_bo`: una segunda barrera dentro de la base.

-- ---------------------------------------------------------------------------------------------
-- 1. Estructura de `nota`
-- ---------------------------------------------------------------------------------------------
-- La primera publicación fija el slug: desde ahí la dirección de la nota no cambia.
alter table public.nota add column if not exists primera_publicacion_en timestamptz;

-- Datos de la imagen principal que el BackOffice muestra al editar (nombre original, ancho, alto y
-- peso en bytes). Solo informativos: el público no los lee (no están en los permisos de anon).
alter table public.nota add column if not exists imagen_meta jsonb;

-- «Actualizada» (visible en la ficha) cambia cuando cambia el contenido, no cuando la nota solo
-- se corre de lugar en la Home. Misma función que el resto de las tablas, salvo por eso.
create or replace function privado.nota_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (to_jsonb(new) - 'actualizado_en' - 'orden_home' - 'destacada')
     is distinct from (to_jsonb(old) - 'actualizado_en' - 'orden_home' - 'destacada') then
    new.actualizado_en := now();
  end if;
  return new;
end;
$$;
revoke execute on function privado.nota_actualizado_en() from public, anon, authenticated;

drop trigger if exists nota_actualizado_en on public.nota;
create trigger nota_actualizado_en before update on public.nota
  for each row execute function privado.nota_actualizado_en();

-- Las notas que ya estaban publicadas tienen su dirección fija. Sin tocar «Actualizada».
alter table public.nota disable trigger nota_actualizado_en;
update public.nota
set primera_publicacion_en = coalesce(publicada_en, creado_en)
where estado = 'publicada' and primera_publicacion_en is null;

-- Un lugar de la Home lo ocupa una sola nota: se limpian órdenes sueltas o repetidas antes de
-- exigirlo (queda la de menor id; las demás dejan de ser destacadas).
update public.nota set orden_home = null where not destacada and orden_home is not null;
with repetidas as (
  select id, row_number() over (partition by orden_home order by id) as n
  from public.nota
  where orden_home is not null
)
update public.nota n
set destacada = false, orden_home = null
from repetidas r
where r.id = n.id and r.n > 1;
alter table public.nota enable trigger nota_actualizado_en;

do $$
declare
  c record;
begin
  if not exists (select 1 from pg_constraint where conname = 'nota_imagen_meta_ok' and conrelid = 'public.nota'::regclass) then
    alter table public.nota
      add constraint nota_imagen_meta_ok check (
        imagen_meta is null or (jsonb_typeof(imagen_meta) = 'object' and pg_column_size(imagen_meta) <= 600));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'nota_orden_solo_destacada' and conrelid = 'public.nota'::regclass) then
    alter table public.nota
      add constraint nota_orden_solo_destacada check (destacada or orden_home is null);
  end if;
  -- La imagen es https, salvo con el Supabase local de desarrollo y de las pruebas (http en 127.0.0.1 o
  -- localhost), que es lo que arma el Storage público allá. Reemplaza la restricción anterior (solo https).
  if not exists (select 1 from pg_constraint where conname = 'nota_imagen_url_ok' and conrelid = 'public.nota'::regclass) then
    for c in
      select conname from pg_constraint
      where conrelid = 'public.nota'::regclass and contype = 'c'
        and pg_get_constraintdef(oid) like '%imagen_url%' and pg_get_constraintdef(oid) like '%https%'
    loop
      execute format('alter table public.nota drop constraint %I', c.conname);
    end loop;
    alter table public.nota
      add constraint nota_imagen_url_ok check (
        imagen_url is null or (char_length(imagen_url) <= 500
          and imagen_url ~* '^(https://|http://(127\.0\.0\.1|localhost)(:[0-9]+)?/)\S+$'));
  end if;
  -- Diferida: al correr las demás notas dentro de una transacción, el chequeo es al confirmar.
  if not exists (select 1 from pg_constraint where conname = 'nota_orden_home_uk' and conrelid = 'public.nota'::regclass) then
    alter table public.nota
      add constraint nota_orden_home_uk unique (orden_home) deferrable initially deferred;
  end if;
end
$$;

-- Listado del BackOffice: más recientemente cambiadas primero, con paginación por cursor.
create index if not exists nota_bo_idx on public.nota (actualizado_en desc, id desc);

-- ---------------------------------------------------------------------------------------------
-- 2. Antes de escribir: dirección fija y primera publicación
-- ---------------------------------------------------------------------------------------------
create or replace function privado.nota_antes_de_escribir()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    if old.primera_publicacion_en is not null then
      if new.slug is distinct from old.slug then
        raise exception 'nota_slug_fijo' using errcode = '23514';
      end if;
      new.primera_publicacion_en := old.primera_publicacion_en;
    end if;
  end if;
  if new.estado = 'publicada' and new.primera_publicacion_en is null then
    new.primera_publicacion_en := now();
  end if;
  return new;
end;
$$;
revoke execute on function privado.nota_antes_de_escribir() from public, anon, authenticated;

drop trigger if exists nota_slug_fijo on public.nota;
create trigger nota_slug_fijo before insert or update on public.nota
  for each row execute function privado.nota_antes_de_escribir();

-- ---------------------------------------------------------------------------------------------
-- 3. Piezas internas
-- ---------------------------------------------------------------------------------------------
-- Roles que pueden gestionar notas (el mismo criterio que ROLES_CON_ACCESO de apps/admin).
create or replace function privado.exigir_actor_bo(p_actor uuid)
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
    raise exception 'nota_sin_permiso' using errcode = '42501';
  end if;
  return v_rol;
end;
$$;
revoke execute on function privado.exigir_actor_bo(uuid) from public, anon, authenticated;

-- Lo que se guarda en la auditoría de una nota: sin el cuerpo (puede ser largo) y sin datos
-- personales. Los campos que cambiaron van en `meta.campos`, por nombre.
create or replace function privado.nota_resumen(p public.nota)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', p.slug, 'estado', p.estado, 'titulo', p.titulo, 'seccion_id', p.seccion_id,
    'destacada', p.destacada, 'orden_home', p.orden_home, 'publicada_en', p.publicada_en,
    'imagen_url', p.imagen_url, 'fuente_nombre', p.fuente_nombre);
$$;
revoke execute on function privado.nota_resumen(public.nota) from public, anon, authenticated;

-- Slug desde el título: sin tildes, en minúsculas y con guiones; si ya existe, se le suma -2, -3…
create or replace function privado.nota_slug_unico(p_titulo text, p_excluir bigint)
returns text
language plpgsql
set search_path = ''
as $$
declare
  v_base text;
  v_slug text;
  v_n integer := 1;
begin
  v_base := trim(both '-' from left(public.f_slug(coalesce(p_titulo, '')), 80));
  if v_base is null or v_base = '' then
    v_base := 'nota';
  end if;
  v_slug := v_base;
  while exists (select 1 from public.nota n where n.slug = v_slug and n.id is distinct from p_excluir) loop
    v_n := v_n + 1;
    v_slug := v_base || '-' || v_n;
  end loop;
  return v_slug;
end;
$$;
revoke execute on function privado.nota_slug_unico(text, bigint) from public, anon, authenticated;

-- Pone una nota en el lugar `p_orden` (1 a 5) de la Home. Si está ocupado, corre las demás: la que
-- estaba en ese lugar pasa al siguiente, y así hasta el primer lugar libre. Si los lugares de
-- `p_orden` al 5 están todos ocupados, la que estaba en el 5 deja de ser destacada. Devuelve qué se
-- movió, para la auditoría. Corre en la transacción de quien llama, con un bloqueo que serializa
-- cualquier cambio de órdenes: dos personas a la vez no pueden dejar dos notas en el mismo lugar
-- (y la restricción única `nota_orden_home_uk` lo vuelve imposible aunque falle esta lógica).
create or replace function privado.nota_colocar_en_home(p_id bigint, p_orden smallint)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_libre integer;
  v_movidas jsonb := '[]'::jsonb;
  v_quitadas jsonb := '[]'::jsonb;
begin
  if p_orden is null or p_orden not between 1 and 5 then
    raise exception 'nota_orden_invalido' using errcode = '23514';
  end if;
  perform pg_advisory_xact_lock(hashtext('vm.nota'));

  -- Libera el lugar que tuviera antes.
  update public.nota set destacada = false, orden_home = null
  where id = p_id and (destacada or orden_home is not null);

  select min(s) into v_libre
  from generate_series(p_orden, 5) as s
  where not exists (select 1 from public.nota n where n.orden_home = s);

  if v_libre is null then
    with q as (
      update public.nota set destacada = false, orden_home = null where orden_home = 5 returning id
    )
    select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'de', 5, 'a', null)), '[]'::jsonb)
    into v_quitadas from q;
    v_libre := 5;
  end if;

  with m as (
    update public.nota set orden_home = orden_home + 1
    where orden_home >= p_orden and orden_home < v_libre
    returning id, orden_home
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'de', m.orden_home - 1, 'a', m.orden_home)), '[]'::jsonb)
  into v_movidas from m;

  update public.nota set destacada = true, orden_home = p_orden where id = p_id;
  return v_movidas || v_quitadas;
end;
$$;
revoke execute on function privado.nota_colocar_en_home(bigint, smallint) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. Funciones del BackOffice (solo service_role)
-- ---------------------------------------------------------------------------------------------
-- Una página del listado, con paginación por cursor sobre (actualizado_en, id). `p_sentido`:
-- 'despues' (hacia las más viejas) o 'antes' (hacia las más nuevas). Devuelve, en cada fila, el
-- total con los filtros y cuántas notas hay antes de la página (para «Mostrando 21–40 de 55»).
create or replace function public.bo_listar_notas(
  p_actor uuid,
  p_estado text,
  p_seccion_id smallint,
  p_q text,
  p_cursor_actualizado timestamptz,
  p_cursor_id bigint,
  p_sentido text,
  p_limite integer
)
returns table (
  id bigint, slug text, titulo text, estado text, seccion_id smallint, destacada boolean,
  orden_home smallint, publicada_en timestamptz, creado_en timestamptz, actualizado_en timestamptz,
  fuente_nombre text, total bigint, antes bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  v_limite integer := least(greatest(coalesce(p_limite, 20), 1), 50);
  v_q text := nullif(btrim(coalesce(p_q, '')), '');
  v_sentido text := coalesce(p_sentido, 'despues');
begin
  perform privado.exigir_actor_bo(p_actor);
  if p_estado is not null and p_estado not in ('borrador', 'publicada') then
    raise exception 'nota_filtro_invalido' using errcode = '22023';
  end if;
  if v_sentido not in ('despues', 'antes') then
    raise exception 'nota_filtro_invalido' using errcode = '22023';
  end if;
  if v_q is not null then
    v_q := replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_');
    v_q := public.f_unaccent(lower(left(v_q, 120)));
  end if;

  return query
  with filtradas as (
    select n.id, n.slug, n.titulo, n.estado, n.seccion_id, n.destacada, n.orden_home,
           n.publicada_en, n.creado_en, n.actualizado_en, n.fuente_nombre
    from public.nota n
    where (p_estado is null or n.estado = p_estado)
      and (p_seccion_id is null or n.seccion_id = p_seccion_id)
      and (v_q is null or public.f_unaccent(lower(n.titulo)) like '%' || v_q || '%' escape '\')
  ),
  candidatas as (
    select f.*,
           row_number() over (
             order by case when v_sentido = 'antes' then f.actualizado_en end asc,
                      case when v_sentido = 'antes' then f.id end asc,
                      case when v_sentido = 'despues' then f.actualizado_en end desc,
                      case when v_sentido = 'despues' then f.id end desc) as rn
    from filtradas f
    where p_cursor_id is null
       or (v_sentido = 'antes' and (f.actualizado_en, f.id) > (p_cursor_actualizado, p_cursor_id))
       or (v_sentido = 'despues' and (f.actualizado_en, f.id) < (p_cursor_actualizado, p_cursor_id))
  ),
  pagina as (
    select c.* from candidatas c where c.rn <= v_limite
  ),
  primera as (
    select p.actualizado_en as a, p.id as i from pagina p order by p.actualizado_en desc, p.id desc limit 1
  )
  select p.id, p.slug, p.titulo, p.estado, p.seccion_id, p.destacada, p.orden_home, p.publicada_en,
         p.creado_en, p.actualizado_en, p.fuente_nombre,
         (select count(*) from filtradas) as total,
         coalesce((select count(*) from filtradas f2, primera pr where (f2.actualizado_en, f2.id) > (pr.a, pr.i)), 0) as antes
  from pagina p
  order by p.actualizado_en desc, p.id desc;
end;
$$;

-- Crea o actualiza una nota (p_id null = crear). `p_datos`: titulo, bajada, cuerpo_html, seccion_id,
-- imagen_url, imagen_alt, imagen_credito, imagen_meta, fuente_nombre, fuente_url, estado ('borrador' |
-- 'publicada'), destacada, orden_home y fecha (día en hora de Argentina; futura = se publica sola).
-- Las reglas de qué hace falta para publicar son las de la tabla (`nota_publicable` y demás
-- controles). Todo en una transacción: la nota, el orden de la Home y la auditoría.
create or replace function public.bo_guardar_nota(p_actor uuid, p_id bigint, p_datos jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  c_zona constant text := 'America/Argentina/Buenos_Aires';
  v_rol text;
  v_antes public.nota;
  v_nueva public.nota;
  v_id bigint;
  v_titulo text := nullif(btrim(coalesce(p_datos ->> 'titulo', '')), '');
  v_estado text := coalesce(nullif(p_datos ->> 'estado', ''), 'borrador');
  v_destacada boolean := coalesce((p_datos ->> 'destacada')::boolean, false);
  v_orden smallint := nullif(p_datos ->> 'orden_home', '')::smallint;
  v_fecha date := nullif(p_datos ->> 'fecha', '')::date;
  v_imagen text := nullif(btrim(coalesce(p_datos ->> 'imagen_url', '')), '');
  v_publicada timestamptz;
  v_slug text;
  v_movidas jsonb := '[]'::jsonb;
  v_campos jsonb;
begin
  v_rol := privado.exigir_actor_bo(p_actor);
  if v_titulo is null then
    raise exception 'nota_datos_invalidos' using errcode = '22023';
  end if;
  if v_estado not in ('borrador', 'publicada') then
    raise exception 'nota_datos_invalidos' using errcode = '22023';
  end if;
  if v_destacada and v_orden is null then
    raise exception 'nota_orden_requerido' using errcode = '23514';
  end if;
  perform pg_advisory_xact_lock(hashtext('vm.nota'));

  if p_id is not null then
    select * into v_antes from public.nota where id = p_id for update;
    if not found then
      raise exception 'nota_no_existe' using errcode = 'P0002';
    end if;
  end if;

  -- La fecha es un día de Argentina. Si no cambió, se conserva la hora con la que se publicó.
  if v_fecha is not null then
    if v_antes.id is not null and v_antes.publicada_en is not null
       and (v_antes.publicada_en at time zone c_zona)::date = v_fecha then
      v_publicada := v_antes.publicada_en;
    else
      v_publicada := v_fecha::timestamp at time zone c_zona;
    end if;
  else
    v_publicada := coalesce(v_antes.publicada_en, case when v_estado = 'publicada' then now() end);
  end if;

  if v_antes.id is null then
    v_slug := privado.nota_slug_unico(v_titulo, null);
    insert into public.nota (
      slug, estado, titulo, bajada, cuerpo_html, seccion_id, imagen_url, imagen_alt, imagen_credito,
      imagen_meta, fuente_nombre, fuente_url, publicada_en)
    values (
      v_slug, v_estado, v_titulo,
      nullif(btrim(coalesce(p_datos ->> 'bajada', '')), ''),
      nullif(btrim(coalesce(p_datos ->> 'cuerpo_html', '')), ''),
      nullif(p_datos ->> 'seccion_id', '')::smallint,
      v_imagen,
      case when v_imagen is not null then nullif(btrim(coalesce(p_datos ->> 'imagen_alt', '')), '') end,
      case when v_imagen is not null then nullif(btrim(coalesce(p_datos ->> 'imagen_credito', '')), '') end,
      case when v_imagen is not null and jsonb_typeof(p_datos -> 'imagen_meta') = 'object' then p_datos -> 'imagen_meta' end,
      nullif(btrim(coalesce(p_datos ->> 'fuente_nombre', '')), ''),
      nullif(btrim(coalesce(p_datos ->> 'fuente_url', '')), ''),
      v_publicada)
    returning id into v_id;
  else
    v_id := v_antes.id;
    -- La dirección se arma del título hasta la primera publicación; después queda fija.
    v_slug := case when v_antes.primera_publicacion_en is null
                   then privado.nota_slug_unico(v_titulo, v_id) else v_antes.slug end;
    update public.nota set
      slug = v_slug,
      estado = v_estado,
      titulo = v_titulo,
      bajada = nullif(btrim(coalesce(p_datos ->> 'bajada', '')), ''),
      cuerpo_html = nullif(btrim(coalesce(p_datos ->> 'cuerpo_html', '')), ''),
      seccion_id = nullif(p_datos ->> 'seccion_id', '')::smallint,
      imagen_url = v_imagen,
      imagen_alt = case when v_imagen is not null then nullif(btrim(coalesce(p_datos ->> 'imagen_alt', '')), '') end,
      imagen_credito = case when v_imagen is not null then nullif(btrim(coalesce(p_datos ->> 'imagen_credito', '')), '') end,
      imagen_meta = case when v_imagen is not null and jsonb_typeof(p_datos -> 'imagen_meta') = 'object' then p_datos -> 'imagen_meta' end,
      fuente_nombre = nullif(btrim(coalesce(p_datos ->> 'fuente_nombre', '')), ''),
      fuente_url = nullif(btrim(coalesce(p_datos ->> 'fuente_url', '')), ''),
      publicada_en = v_publicada,
      destacada = case when v_destacada then destacada else false end,
      orden_home = case when v_destacada then orden_home else null end
    where id = v_id;
  end if;

  if v_destacada then
    v_movidas := privado.nota_colocar_en_home(v_id, v_orden);
  end if;

  select * into v_nueva from public.nota where id = v_id;

  -- Auditoría (sin IP ni user agent: solo quién, qué y cuándo).
  if v_antes.id is null then
    insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, despues, meta)
    values (p_actor, v_rol, 'nota_crear', 'nota', v_id::text, privado.nota_resumen(v_nueva),
            jsonb_build_object('desplazadas', v_movidas));
  else
    select coalesce(jsonb_agg(e.key order by e.key), '[]'::jsonb) into v_campos
    from jsonb_each(to_jsonb(v_nueva)) e
    where e.key not in ('actualizado_en', 'primera_publicacion_en', 'estado')
      and to_jsonb(v_antes) -> e.key is distinct from e.value;
    if v_campos <> '[]'::jsonb or v_movidas <> '[]'::jsonb then
      insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues, meta)
      values (p_actor, v_rol, 'nota_editar', 'nota', v_id::text, privado.nota_resumen(v_antes),
              privado.nota_resumen(v_nueva), jsonb_build_object('campos', v_campos, 'desplazadas', v_movidas));
    end if;
  end if;
  if v_nueva.estado = 'publicada' and v_antes.estado is distinct from 'publicada' then
    insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues)
    values (p_actor, v_rol, 'nota_publicar', 'nota', v_id::text,
            case when v_antes.id is not null then privado.nota_resumen(v_antes) end,
            privado.nota_resumen(v_nueva));
  elsif v_nueva.estado = 'borrador' and v_antes.estado = 'publicada' then
    insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues)
    values (p_actor, v_rol, 'nota_despublicar', 'nota', v_id::text, privado.nota_resumen(v_antes),
            privado.nota_resumen(v_nueva));
  end if;

  return jsonb_build_object(
    'id', v_id, 'slug', v_nueva.slug, 'estado', v_nueva.estado,
    'imagen_anterior', case when v_antes.id is not null and v_antes.imagen_url is distinct from v_nueva.imagen_url
                            then v_antes.imagen_url end);
end;
$$;

-- Publica una nota en borrador (desde el listado). Sin fecha propia: usa la que ya tiene (o ahora).
-- Si falta algo para publicar, falla con `nota_publicable` y no cambia nada.
create or replace function public.bo_publicar_nota(p_actor uuid, p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol text;
  v_antes public.nota;
  v_nueva public.nota;
begin
  v_rol := privado.exigir_actor_bo(p_actor);
  perform pg_advisory_xact_lock(hashtext('vm.nota'));
  select * into v_antes from public.nota where id = p_id for update;
  if not found then
    raise exception 'nota_no_existe' using errcode = 'P0002';
  end if;
  if v_antes.estado = 'publicada' then
    return jsonb_build_object('id', v_antes.id, 'slug', v_antes.slug, 'estado', v_antes.estado, 'cambio', false);
  end if;
  update public.nota set estado = 'publicada', publicada_en = coalesce(publicada_en, now())
  where id = p_id returning * into v_nueva;
  insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues)
  values (p_actor, v_rol, 'nota_publicar', 'nota', p_id::text, privado.nota_resumen(v_antes),
          privado.nota_resumen(v_nueva));
  return jsonb_build_object('id', v_nueva.id, 'slug', v_nueva.slug, 'estado', v_nueva.estado, 'cambio', true);
end;
$$;

-- Despublica: vuelve a borrador y deja de ser destacada (libera su lugar en la Home).
create or replace function public.bo_despublicar_nota(p_actor uuid, p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol text;
  v_antes public.nota;
  v_nueva public.nota;
begin
  v_rol := privado.exigir_actor_bo(p_actor);
  perform pg_advisory_xact_lock(hashtext('vm.nota'));
  select * into v_antes from public.nota where id = p_id for update;
  if not found then
    raise exception 'nota_no_existe' using errcode = 'P0002';
  end if;
  if v_antes.estado = 'borrador' then
    return jsonb_build_object('id', v_antes.id, 'slug', v_antes.slug, 'estado', v_antes.estado, 'cambio', false);
  end if;
  update public.nota set estado = 'borrador', destacada = false, orden_home = null
  where id = p_id returning * into v_nueva;
  insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes, despues)
  values (p_actor, v_rol, 'nota_despublicar', 'nota', p_id::text, privado.nota_resumen(v_antes),
          privado.nota_resumen(v_nueva));
  return jsonb_build_object('id', v_nueva.id, 'slug', v_nueva.slug, 'estado', v_nueva.estado, 'cambio', true);
end;
$$;

-- Elimina una nota (no se puede deshacer). Devuelve la imagen para que el servidor la borre del
-- Storage. La auditoría conserva qué nota era.
create or replace function public.bo_eliminar_nota(p_actor uuid, p_id bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_rol text;
  v_antes public.nota;
begin
  v_rol := privado.exigir_actor_bo(p_actor);
  perform pg_advisory_xact_lock(hashtext('vm.nota'));
  delete from public.nota where id = p_id returning * into v_antes;
  if not found then
    raise exception 'nota_no_existe' using errcode = 'P0002';
  end if;
  insert into public.auditoria (actor_id, actor_rol, accion, entidad, entidad_id, antes)
  values (p_actor, v_rol, 'nota_eliminar', 'nota', p_id::text, privado.nota_resumen(v_antes));
  return jsonb_build_object('id', v_antes.id, 'titulo', v_antes.titulo, 'imagen_url', v_antes.imagen_url);
end;
$$;

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.bo_listar_notas(uuid, text, smallint, text, timestamptz, bigint, text, integer)',
    'public.bo_guardar_nota(uuid, bigint, jsonb)',
    'public.bo_publicar_nota(uuid, bigint)',
    'public.bo_despublicar_nota(uuid, bigint)',
    'public.bo_eliminar_nota(uuid, bigint)'
  ] loop
    execute format('revoke execute on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end
$$;

-- ---------------------------------------------------------------------------------------------
-- 5. Buckets de imágenes
-- ---------------------------------------------------------------------------------------------
-- `notas`: público, donde viven las imágenes finales (WebP, sin metadatos). Puede existir en
-- staging con las imágenes de ejemplo; no se borra nada, solo se fijan los límites.
-- `notas-originales`: privado y temporal. El navegador sube ahí con una URL firmada de un solo
-- uso; el servidor verifica, recodifica, guarda en `notas` y borra el original.
-- Sin políticas en storage.objects para anon ni authenticated: nadie lee ni escribe con la clave
-- pública. Firma y borra solo el servidor, con la clave de servicio.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('notas', 'notas', true, 5242880, array['image/webp']),
  ('notas-originales', 'notas-originales', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
