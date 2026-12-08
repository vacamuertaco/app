-- Fase 4 (Empleos): listados públicos, facetas, búsqueda, conteos, notas y vistas de la ficha.
--
-- 0. Corrige `aviso.codigo`: lpad(id, 4) trunca, y el aviso 10000 daba 'VM-1000' (choca con el
--    1000 y no se puede publicar). Ahora rellena hasta 4 dígitos sin cortar (DA-19).
-- 1. Búsqueda: `aviso.busqueda` suma el nombre de la empresa (solo si no es confidencial) y la
--    vista aviso_publico expone la columna (anon la puede leer: se deriva de columnas públicas).
-- 2. Listado: avisos_candidatos (filtros y banderas por faceta), listar_avisos (paginación por
--    keyset: nunca OFFSET) y facetas_avisos (conteos que ignoran el filtro de su propia faceta).
--    Todo corre como quien consulta (security invoker) sobre aviso_publico: RLS y los permisos por
--    columna de anon siguen mandando (solo avisos activos y vigentes, solo columnas públicas).
-- 3. Conteo de avisos públicos por sección (Home).
-- 4. Índices que acompañan el orden y los filtros del listado.
-- 5. Notas (lectura pública de las publicadas; se cargan desde el BackOffice en la Fase 7).
-- 6. Vistas de la ficha: anónimas, sin datos personales (solo aviso y fecha). anon solo inserta.
--
-- Sin SECURITY DEFINER. No modifica datos existentes.

-- ---------------------------------------------------------------------------------------------
-- 0 y 1. Código y búsqueda (columnas generadas: se recrean; la vista depende de ellas)
-- ---------------------------------------------------------------------------------------------
drop view public.aviso_publico;

alter table public.aviso drop column codigo;
alter table public.aviso add column codigo text
  generated always as ('VM-' || lpad(id::text, greatest(4, char_length(id::text)), '0')) stored;
alter table public.aviso add constraint aviso_codigo_key unique (codigo);
grant select (codigo) on public.aviso to anon;

drop index if exists public.aviso_busqueda_idx;
alter table public.aviso drop column busqueda;
-- Título (A), empresa si no es confidencial (B) y descripción (C). Sin acentos, en español.
alter table public.aviso add column busqueda tsvector generated always as (
  setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(coalesce(titulo, ''))), 'A') ||
  setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(
    case when ocultar_anunciante then '' else coalesce(nombre_anunciante, '') end)), 'B') ||
  setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(coalesce(descripcion_texto, ''))), 'C')
) stored;
create index aviso_busqueda_idx on public.aviso using gin (busqueda);

grant select (busqueda) on public.aviso to anon;

create view public.aviso_publico
with (security_invoker = true) as
select
  a.id, a.codigo, a.slug, a.seccion_id, a.categoria_id, a.localidad_id, a.provincia_id,
  a.titulo, a.descripcion_html, a.descripcion_texto,
  a.precio_moneda, a.precio_desde_publico as precio_desde, a.precio_hasta_publico as precio_hasta, a.precio_oculto,
  a.nombre_publico, a.ocultar_anunciante, a.redireccion_url, a.pedir_cv,
  a.atributos, a.tipo_aviso_id, a.destaque_vence_en, a.publicado_en, a.vence_en, a.actualizado_en,
  a.busqueda
from public.aviso a
where a.estado = 'activa' and (a.vence_en is null or a.vence_en > now());

revoke all on public.aviso_publico from public, anon, authenticated;
grant select on public.aviso_publico to anon;

-- Texto libre -> tsquery por prefijos ('perfor' encuentra 'perforación'). Hasta 8 palabras.
-- Nulo si no queda ninguna palabra útil (vacío o solo palabras vacías como «de»).
create or replace function public.consulta_busqueda(p_q text)
returns tsquery
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case when x.palabras is null then null
              when numnode(to_tsquery('spanish'::regconfig, x.palabras)) = 0 then null
              else to_tsquery('spanish'::regconfig, x.palabras) end
  from (
    select string_agg(t.palabra || ':*', ' & ') as palabras
    from (
      select m[1] as palabra
      from regexp_matches(lower(public.f_unaccent(left(coalesce(p_q, ''), 200))), '([a-z0-9]+)', 'g') as m
      limit 8
    ) t
  ) x
$$;

-- Lista de valores de un filtro (jsonb array de textos). Nulo = sin filtro. Hasta 30 valores.
create or replace function public.filtro_valores(p_valor jsonb)
returns text[]
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case when jsonb_typeof(p_valor) = 'array' and jsonb_array_length(p_valor) > 0 then
    (select array_agg(left(v.x, 80)) from (select jsonb_array_elements_text(p_valor) as x limit 30) v)
  end
$$;

-- ---------------------------------------------------------------------------------------------
-- 2. Listado y facetas
-- ---------------------------------------------------------------------------------------------
-- p_filtros: {"localidad":["anelo"], "rubro":["petroleo-y-gas"], "experiencia":["senior"],
--   "jornada":["completa"], "regimen":["rotativo_14x14"], "presencialidad":["presencial"],
--   "tipo":["simple"], "fecha":"hoy|ayer|7|15|30"}
-- Dentro de un filtro, O; entre filtros, Y. Localidad «no-informada» = aviso sin localidad.
-- Valores desconocidos o mal formados no amplían el resultado.

-- Paso 1: traduce los filtros de la URL (slugs) a ids y valores, una sola vez por consulta.
create or replace function public.filtros_resueltos(p_seccion text, p_filtros jsonb, p_q text)
returns table (
  seccion_id smallint, localidad_ids integer[], sin_localidad boolean, categoria_ids integer[],
  experiencia text[], jornada text[], regimen text[], presencialidad text[], tipo_ids smallint[],
  fecha text, hoy timestamptz, consulta tsquery, categoria_ids_consulta integer[]
)
language sql
stable
set search_path = ''
as $$
  select
    s.id,
    case when f.localidad is not null then
      array(select l.id from public.localidad l where l.slug = any (f.localidad)) end,
    coalesce('no-informada' = any (f.localidad), false),
    case when f.rubro is not null then
      array(select c.id from public.categoria c where c.seccion_id = s.id and c.slug = any (f.rubro)) end,
    public.filtro_valores(f.p -> 'experiencia'),
    public.filtro_valores(f.p -> 'jornada'),
    public.filtro_valores(f.p -> 'regimen'),
    public.filtro_valores(f.p -> 'presencialidad'),
    case when f.tipo is not null then
      array(select t.id from public.tipo_aviso t where t.codigo = any (f.tipo)) end,
    case when f.p ->> 'fecha' in ('hoy', 'ayer', '7', '15', '30') then f.p ->> 'fecha' end,
    -- «Hoy» y «Ayer» en hora de Argentina.
    pg_catalog.date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires')
      at time zone 'America/Argentina/Buenos_Aires',
    f.consulta,
    -- El rubro (sector) también se busca por nombre.
    case when f.consulta is not null then
      array(select c.id from public.categoria c
            where c.seccion_id = s.id
              and pg_catalog.to_tsvector('spanish'::regconfig, public.f_unaccent(c.nombre)) @@ f.consulta) end
  from (
    select x.p,
           public.filtro_valores(x.p -> 'localidad') as localidad,
           public.filtro_valores(x.p -> 'rubro') as rubro,
           public.filtro_valores(x.p -> 'tipo') as tipo,
           public.consulta_busqueda(p_q) as consulta
    from (select case when jsonb_typeof(p_filtros) = 'object' then p_filtros else '{}'::jsonb end as p) x
  ) f
  join public.seccion s on s.slug = p_seccion and s.activo
$$;

-- Paso 2: avisos públicos de la sección que cumplen la búsqueda, con una bandera por filtro (m_*)
-- y las banderas de antigüedad (f_*). SQL simple, sin SET: Postgres la expande dentro de la
-- consulta que la llama, con los filtros como valores conocidos, y usa los índices (por ejemplo,
-- recorre (seccion_id, publicado_en desc, id desc) y corta en la página). Nombres calificados.
create or replace function public.avisos_candidatos(
  p_seccion_id smallint, p_localidad_ids integer[], p_sin_localidad boolean, p_categoria_ids integer[],
  p_experiencia text[], p_jornada text[], p_regimen text[], p_presencialidad text[], p_tipo_ids smallint[],
  p_fecha text, p_hoy timestamptz, p_consulta tsquery, p_categoria_ids_consulta integer[]
)
returns table (
  id bigint, codigo text, slug text, titulo text, categoria_id integer, localidad_id integer,
  provincia_id smallint, precio_moneda text, precio_desde bigint, precio_hasta bigint,
  precio_oculto boolean, nombre_publico text, ocultar_anunciante boolean, atributos jsonb,
  tipo_aviso_id smallint, publicado_en timestamptz, actualizado_en timestamptz,
  rango real, salario double precision,
  m_localidad boolean, m_rubro boolean, m_experiencia boolean, m_jornada boolean, m_regimen boolean,
  m_presencialidad boolean, m_tipo boolean, m_fecha boolean,
  f_hoy boolean, f_ayer boolean, f_7 boolean, f_15 boolean, f_30 boolean
)
language sql
stable
as $$
  select
    a.id, a.codigo, a.slug, a.titulo, a.categoria_id, a.localidad_id, a.provincia_id,
    a.precio_moneda, a.precio_desde, a.precio_hasta, a.precio_oculto, a.nombre_publico,
    a.ocultar_anunciante, a.atributos, a.tipo_aviso_id, a.publicado_en, a.actualizado_en,
    case when p_consulta is null then 0::real else pg_catalog.ts_rank(a.busqueda, p_consulta) end,
    -- «Mayor salario»: sin tasa de cambio, primero dólares y después pesos; sin salario, al final.
    case when coalesce(a.precio_hasta, a.precio_desde) is null then -1::double precision
         else ((case when a.precio_moneda = 'USD' then 10000000000000 else 0 end)
               + coalesce(a.precio_hasta, a.precio_desde))::double precision end,
    p_localidad_ids is null or a.localidad_id = any (p_localidad_ids) or (p_sin_localidad and a.localidad_id is null),
    p_categoria_ids is null or a.categoria_id = any (p_categoria_ids),
    p_experiencia is null or (a.atributos ->> 'experiencia') = any (p_experiencia),
    p_jornada is null or (a.atributos ->> 'jornada') = any (p_jornada),
    p_regimen is null or (a.atributos ->> 'regimen') = any (p_regimen),
    p_presencialidad is null or (a.atributos ->> 'presencialidad') = any (p_presencialidad),
    p_tipo_ids is null or a.tipo_aviso_id = any (p_tipo_ids),
    case p_fecha
      when 'hoy'  then a.publicado_en >= p_hoy
      when 'ayer' then a.publicado_en >= p_hoy - interval '1 day' and a.publicado_en < p_hoy
      when '7'    then a.publicado_en >= now() - interval '7 days'
      when '15'   then a.publicado_en >= now() - interval '15 days'
      when '30'   then a.publicado_en >= now() - interval '30 days'
      else true
    end,
    a.publicado_en >= p_hoy,
    a.publicado_en >= p_hoy - interval '1 day' and a.publicado_en < p_hoy,
    a.publicado_en >= now() - interval '7 days',
    a.publicado_en >= now() - interval '15 days',
    a.publicado_en >= now() - interval '30 days'
  from public.aviso_publico a
  where a.seccion_id = p_seccion_id
    and (p_consulta is null or a.busqueda @@ p_consulta or a.categoria_id = any (p_categoria_ids_consulta))
$$;

-- Una página del listado. Orden: 'recientes' (por defecto; publicado_en desc), 'relevancia'
-- (solo con búsqueda) o 'salario'. Paginación por keyset (nunca OFFSET): el `cursor` de la última
-- fila va en p_cursor para pedir la siguiente.
create or replace function public.listar_avisos(
  p_seccion text,
  p_filtros jsonb default '{}'::jsonb,
  p_q text default null,
  p_orden text default 'recientes',
  p_cursor text default null,
  p_limite integer default 10
)
returns table (
  id bigint, codigo text, slug text, titulo text, categoria_id integer, localidad_id integer,
  provincia_id smallint, precio_moneda text, precio_desde bigint, precio_hasta bigint,
  precio_oculto boolean, nombre_publico text, ocultar_anunciante boolean, atributos jsonb,
  tipo_aviso_id smallint, publicado_en timestamptz, actualizado_en timestamptz, cursor text
)
language plpgsql
stable
set search_path = ''
as $$
declare
  f record;
  v_limite integer := least(greatest(coalesce(p_limite, 10), 1), 50);
  v_orden text;
  c_k double precision;
  c_ts timestamptz;
  c_id bigint;
begin
  if p_cursor is not null then
    if p_cursor !~ '^-?[0-9][0-9.e+-]{0,30}_[0-9]{1,18}_[0-9]{1,18}$' then
      raise exception 'cursor_invalido' using errcode = '22023';
    end if;
    c_k := split_part(p_cursor, '_', 1)::double precision;
    c_ts := timestamptz 'epoch' + (split_part(p_cursor, '_', 2) || ' microseconds')::interval;
    c_id := split_part(p_cursor, '_', 3)::bigint;
  end if;

  select * into f from public.filtros_resueltos(p_seccion, p_filtros, p_q);
  if f.seccion_id is null then
    return;
  end if;
  v_orden := case
    when p_orden = 'salario' then 'salario'
    when p_orden = 'relevancia' and f.consulta is not null then 'relevancia'
    else 'recientes' end;

  if v_orden = 'recientes' then
    return query
    select x.id, x.codigo, x.slug, x.titulo, x.categoria_id, x.localidad_id, x.provincia_id,
           x.precio_moneda, x.precio_desde, x.precio_hasta, x.precio_oculto, x.nombre_publico,
           x.ocultar_anunciante, x.atributos, x.tipo_aviso_id, x.publicado_en, x.actualizado_en,
           '0_' || (extract(epoch from x.publicado_en) * 1000000)::bigint || '_' || x.id
    from public.avisos_candidatos(f.seccion_id, f.localidad_ids, f.sin_localidad, f.categoria_ids,
           f.experiencia, f.jornada, f.regimen, f.presencialidad, f.tipo_ids, f.fecha, f.hoy,
           f.consulta, f.categoria_ids_consulta) x
    where x.m_localidad and x.m_rubro and x.m_experiencia and x.m_jornada and x.m_regimen
      and x.m_presencialidad and x.m_tipo and x.m_fecha
      and (p_cursor is null or (x.publicado_en, x.id) < (c_ts, c_id))
    order by x.publicado_en desc, x.id desc
    limit v_limite;
  else
    return query
    select y.id, y.codigo, y.slug, y.titulo, y.categoria_id, y.localidad_id, y.provincia_id,
           y.precio_moneda, y.precio_desde, y.precio_hasta, y.precio_oculto, y.nombre_publico,
           y.ocultar_anunciante, y.atributos, y.tipo_aviso_id, y.publicado_en, y.actualizado_en,
           y.k::text || '_' || (extract(epoch from y.publicado_en) * 1000000)::bigint || '_' || y.id
    from (
      select x.*, case when v_orden = 'relevancia' then x.rango::double precision else x.salario end as k
      from public.avisos_candidatos(f.seccion_id, f.localidad_ids, f.sin_localidad, f.categoria_ids,
             f.experiencia, f.jornada, f.regimen, f.presencialidad, f.tipo_ids, f.fecha, f.hoy,
             f.consulta, f.categoria_ids_consulta) x
      where x.m_localidad and x.m_rubro and x.m_experiencia and x.m_jornada and x.m_regimen
        and x.m_presencialidad and x.m_tipo and x.m_fecha
    ) y
    where p_cursor is null or (y.k, y.publicado_en, y.id) < (c_k, c_ts, c_id)
    order by y.k desc, y.publicado_en desc, y.id desc
    limit v_limite;
  end if;
end;
$$;

-- Conteos del listado: ('total', '', n) y una fila por (faceta, valor) con lo que devolvería
-- cada opción dado el resto de los filtros (se ignora el filtro de la propia faceta). Valores:
-- slug de localidad (o 'no-informada'), slug de rubro, clave de la lista, código de tipo; en
-- 'fecha', cualquiera («Cualquier fecha»), hoy, ayer, 7, 15 y 30.
create or replace function public.facetas_avisos(
  p_seccion text,
  p_filtros jsonb default '{}'::jsonb,
  p_q text default null
)
returns table (faceta text, valor text, cantidad bigint)
language plpgsql
stable
set search_path = ''
as $$
declare
  f record;
begin
  select * into f from public.filtros_resueltos(p_seccion, p_filtros, p_q);
  if f.seccion_id is null then
    return;
  end if;

  return query
  with c as materialized (
    select x.localidad_id, x.categoria_id, x.tipo_aviso_id,
           x.atributos ->> 'experiencia' as experiencia, x.atributos ->> 'jornada' as jornada,
           x.atributos ->> 'regimen' as regimen, x.atributos ->> 'presencialidad' as presencialidad,
           x.m_localidad, x.m_rubro, x.m_experiencia, x.m_jornada, x.m_regimen, x.m_presencialidad,
           x.m_tipo, x.m_fecha, x.f_hoy, x.f_ayer, x.f_7, x.f_15, x.f_30
    from public.avisos_candidatos(f.seccion_id, f.localidad_ids, f.sin_localidad, f.categoria_ids,
           f.experiencia, f.jornada, f.regimen, f.presencialidad, f.tipo_ids, f.fecha, f.hoy,
           f.consulta, f.categoria_ids_consulta) x
  ),
  g as (
    select 'total'::text as faceta, ''::text as valor, count(*) as cantidad from c
    where c.m_localidad and c.m_rubro and c.m_experiencia and c.m_jornada and c.m_regimen and c.m_presencialidad and c.m_tipo and c.m_fecha
    union all
    select 'localidad', coalesce(l.slug, 'no-informada'), count(*) from c
    left join public.localidad l on l.id = c.localidad_id
    where c.m_rubro and c.m_experiencia and c.m_jornada and c.m_regimen and c.m_presencialidad and c.m_tipo and c.m_fecha
    group by 2
    union all
    select 'rubro', k.slug, count(*) from c
    join public.categoria k on k.id = c.categoria_id
    where c.m_localidad and c.m_experiencia and c.m_jornada and c.m_regimen and c.m_presencialidad and c.m_tipo and c.m_fecha
    group by 2
    union all
    select 'experiencia', c.experiencia, count(*) from c
    where c.experiencia is not null
      and c.m_localidad and c.m_rubro and c.m_jornada and c.m_regimen and c.m_presencialidad and c.m_tipo and c.m_fecha
    group by 2
    union all
    select 'jornada', c.jornada, count(*) from c
    where c.jornada is not null
      and c.m_localidad and c.m_rubro and c.m_experiencia and c.m_regimen and c.m_presencialidad and c.m_tipo and c.m_fecha
    group by 2
    union all
    select 'regimen', c.regimen, count(*) from c
    where c.regimen is not null
      and c.m_localidad and c.m_rubro and c.m_experiencia and c.m_jornada and c.m_presencialidad and c.m_tipo and c.m_fecha
    group by 2
    union all
    select 'presencialidad', c.presencialidad, count(*) from c
    where c.presencialidad is not null
      and c.m_localidad and c.m_rubro and c.m_experiencia and c.m_jornada and c.m_regimen and c.m_tipo and c.m_fecha
    group by 2
    union all
    select 'tipo', t.codigo, count(*) from c
    join public.tipo_aviso t on t.id = c.tipo_aviso_id
    where c.m_localidad and c.m_rubro and c.m_experiencia and c.m_jornada and c.m_regimen and c.m_presencialidad and c.m_fecha
    group by 2
    union all
    select 'fecha', v.valor, count(*) filter (where v.cumple) from c
    cross join lateral (values ('cualquiera', true), ('hoy', c.f_hoy), ('ayer', c.f_ayer), ('7', c.f_7), ('15', c.f_15),
                               ('30', c.f_30)) as v(valor, cumple)
    where c.m_localidad and c.m_rubro and c.m_experiencia and c.m_jornada and c.m_regimen and c.m_presencialidad and c.m_tipo
    group by 2
  )
  select g.faceta, g.valor, g.cantidad from g;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Conteo por sección (Home)
-- ---------------------------------------------------------------------------------------------
create or replace function public.contar_avisos_publicos()
returns table (seccion text, cantidad bigint)
language sql
stable
set search_path = ''
as $$
  select s.slug, count(a.id)
  from public.seccion s
  left join public.aviso_publico a on a.seccion_id = s.id
  where s.activo
  group by s.slug
$$;

-- Solo anon lee aviso_publico (el sitio público consulta sin sesión).
revoke execute on function public.consulta_busqueda(text) from public, anon, authenticated;
revoke execute on function public.filtro_valores(jsonb) from public, anon, authenticated;
revoke execute on function public.filtros_resueltos(text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.avisos_candidatos(smallint, integer[], boolean, integer[], text[], text[], text[], text[], smallint[], text, timestamptz, tsquery, integer[]) from public, anon, authenticated;
revoke execute on function public.listar_avisos(text, jsonb, text, text, text, integer) from public, anon, authenticated;
revoke execute on function public.facetas_avisos(text, jsonb, text) from public, anon, authenticated;
revoke execute on function public.contar_avisos_publicos() from public, anon, authenticated;
grant execute on function public.consulta_busqueda(text) to anon, authenticated;
grant execute on function public.filtro_valores(jsonb) to anon, authenticated;
grant execute on function public.filtros_resueltos(text, jsonb, text) to anon;
grant execute on function public.avisos_candidatos(smallint, integer[], boolean, integer[], text[], text[], text[], text[], smallint[], text, timestamptz, tsquery, integer[]) to anon;
grant execute on function public.listar_avisos(text, jsonb, text, text, text, integer) to anon;
grant execute on function public.facetas_avisos(text, jsonb, text) to anon;
grant execute on function public.contar_avisos_publicos() to anon;

-- ---------------------------------------------------------------------------------------------
-- 4. Índices del listado (parciales: solo avisos activos)
-- ---------------------------------------------------------------------------------------------
create index aviso_recientes_idx on public.aviso (seccion_id, publicado_en desc, id desc) where estado = 'activa';
create index aviso_experiencia_idx on public.aviso ((atributos ->> 'experiencia')) where estado = 'activa';
create index aviso_jornada_idx on public.aviso ((atributos ->> 'jornada')) where estado = 'activa';
create index aviso_regimen_idx on public.aviso ((atributos ->> 'regimen')) where estado = 'activa';
create index aviso_presencialidad_idx on public.aviso ((atributos ->> 'presencialidad')) where estado = 'activa';
create index aviso_tipo_idx on public.aviso (tipo_aviso_id) where estado = 'activa';

-- ---------------------------------------------------------------------------------------------
-- 5. Notas
-- ---------------------------------------------------------------------------------------------
-- Las carga el BackOffice (Fase 7) con la clave de servicio. El público lee solo las publicadas
-- con fecha cumplida (una fecha futura se publica sola ese día). Sin fuente no se publica.
create table public.nota (
  id              bigint generated always as identity primary key,
  slug            text not null unique check (char_length(slug) <= 120 and slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  estado          text not null default 'borrador' check (estado in ('borrador', 'publicada')),
  titulo          text not null check (char_length(btrim(titulo)) between 1 and 140),
  bajada          text check (bajada is null or char_length(btrim(bajada)) between 1 and 220),
  -- Misma lista blanca que el aviso, más h2 (intertítulos), sin atributos.
  cuerpo_html     text check (cuerpo_html is null or (
                    char_length(cuerpo_html) <= 60000
                    and cuerpo_html ~ '^([^<]|</?(p|h2|h3|b|i|u|s|ul|ol|li)>|<br>)*$')),
  -- Tema (Empleo, Vivienda, Vehículos, Servicios) y localidad de referencia.
  seccion_id      smallint references public.seccion (id),
  localidad_id    integer references public.localidad (id),
  imagen_url      text check (imagen_url is null or (char_length(imagen_url) <= 500 and imagen_url ~* '^https://\S+$')),
  imagen_alt      text check (imagen_alt is null or char_length(btrim(imagen_alt)) between 1 and 200),
  imagen_credito  text check (imagen_credito is null or char_length(imagen_credito) <= 120),
  fuente_nombre   text check (fuente_nombre is null or char_length(btrim(fuente_nombre)) between 1 and 120),
  fuente_url      text check (fuente_url is null or (char_length(fuente_url) <= 500 and fuente_url ~* '^https://\S+\.\S+$')),
  destacada       boolean not null default false,
  orden_home      smallint check (orden_home is null or orden_home between 1 and 5),
  publicada_en    timestamptz,
  autor           text check (autor is null or char_length(autor) <= 120),
  creado_en       timestamptz not null default now(),
  actualizado_en  timestamptz not null default now(),
  constraint nota_publicable check (
    estado <> 'publicada' or (
      bajada is not null and cuerpo_html is not null and seccion_id is not null
      and fuente_nombre is not null and publicada_en is not null
      and (imagen_url is null or imagen_alt is not null))),
  constraint nota_destacada_orden check (not destacada or orden_home is not null)
);
comment on table public.nota is
  'Notas editoriales. Las escribe el BackOffice (clave de servicio); el público lee las publicadas.';

create index nota_publicadas_idx on public.nota (publicada_en desc, id desc) where estado = 'publicada';
create index nota_destacadas_idx on public.nota (orden_home) where estado = 'publicada' and destacada;

create trigger nota_actualizado_en before update on public.nota
  for each row execute function privado.set_actualizado_en();

alter table public.nota enable row level security;
revoke all on public.nota from public, anon, authenticated;
grant select (
  id, slug, titulo, bajada, cuerpo_html, seccion_id, localidad_id, imagen_url, imagen_alt,
  imagen_credito, fuente_nombre, fuente_url, destacada, orden_home, publicada_en, actualizado_en
) on public.nota to anon, authenticated;
create policy nota_lectura_publica on public.nota
  for select to anon, authenticated
  using (estado = 'publicada' and publicada_en <= now());

-- ---------------------------------------------------------------------------------------------
-- 6. Vistas de la ficha
-- ---------------------------------------------------------------------------------------------
-- Una fila por visita deduplicada en el sitio. Sin IP, sin usuario, sin agente: solo el aviso y la
-- hora. Nadie inserta con la clave pública (anon/authenticated): la clave anon es pública y se
-- podría inundar la tabla directo contra la API. Registra solo el servidor, con la clave de
-- servicio, después de deduplicar por cookie, filtrar bots y limitar por IP, y a través de
-- `registrar_vista_aviso`, que vuelve a verificar que el aviso sea público. El anunciante lee las
-- de sus avisos.
create table public.aviso_vista (
  id         bigint generated always as identity primary key,
  aviso_id   bigint not null references public.aviso (id) on delete cascade,
  creado_en  timestamptz not null default now()
);
comment on table public.aviso_vista is
  'Vistas anónimas de la ficha (sin datos personales). Solo las registra el servidor (service_role).';
create index aviso_vista_aviso_idx on public.aviso_vista (aviso_id, creado_en);

alter table public.aviso_vista enable row level security;
revoke all on public.aviso_vista from public, anon, authenticated, service_role;
grant select on public.aviso_vista to authenticated, service_role;
grant insert (aviso_id) on public.aviso_vista to service_role;

-- service_role saltea RLS: la condición de aviso público (la misma que la política anon de aviso)
-- se verifica acá. Devuelve si registró la vista.
create function public.registrar_vista_aviso(p_aviso_id bigint)
returns boolean
language sql
volatile
set search_path = ''
as $$
  with nueva as (
    insert into public.aviso_vista (aviso_id)
    select a.id from public.aviso a
    where a.id = p_aviso_id and a.estado = 'activa' and (a.vence_en is null or a.vence_en > now())
    returning 1
  )
  select exists (select 1 from nueva);
$$;
revoke execute on function public.registrar_vista_aviso(bigint) from public, anon, authenticated;
grant execute on function public.registrar_vista_aviso(bigint) to service_role;

create policy aviso_vista_select_propia on public.aviso_vista
  for select to authenticated
  using (exists (select 1 from public.aviso a where a.id = aviso_id and a.anunciante_id = (select auth.uid())));
