-- Fase 3: avisos (motor genérico por categoría; en este paso solo se habilita Empleos).
--
-- 1. public.configuracion: duraciones (F-05, F-08) y límite diario (DA-20). Una sola fila.
-- 2. public.seccion_campo: definición de los atributos de cada categoría (sección). Empleos sembrado.
--    Lista nueva `empleo_presencialidad` (PRD §6.3). Las listas de DA-06 no se tocan.
-- 3. public.aviso: campos comunes + `atributos` (jsonb validado contra seccion_campo) + columnas
--    filtrables indexadas + foto del tipo al publicar. Código VM-nnnn (DA-19) y slug {slug}-{id} (DA-37).
-- 4. Máquina de estados (PRD §9.1 + F-01: sin `pendiente` ni `rechazada`) aplicada por trigger:
--    ninguna transición fuera de la tabla pasa, ni por la API ni por SQL. Espejo de
--    packages/reglas/src/aviso.ts.
-- 5. public.aviso_pregunta (hasta 5 por aviso).
-- 6. RLS: cada anunciante ve y edita solo lo suyo; anon ve solo avisos activos y vigentes, y solo
--    columnas públicas (la empresa confidencial no expone al anunciante). Vista aviso_publico con
--    security_invoker. Sin SECURITY DEFINER.
-- 7. Vencimiento automático (pg_cron, si está).
--
-- No modifica migraciones aplicadas ni datos existentes (solo agrega una columna a tipo_aviso).

-- ---------------------------------------------------------------------------------------------
-- 1. Configuración
-- ---------------------------------------------------------------------------------------------
create table public.configuracion (
  id                      boolean primary key default true check (id),
  -- F-05: nulo = el Simple no vence.
  simple_duracion_dias    integer check (simple_duracion_dias is null or simple_duracion_dias between 1 and 3650),
  -- F-06 / F-08.
  destacado_duracion_dias integer not null default 30 check (destacado_duracion_dias between 1 and 3650),
  premium_duracion_dias   integer not null default 30 check (premium_duracion_dias between 1 and 3650),
  -- DA-20: avisos Simple por cuenta y por día (hora de Argentina). Nulo = sin límite.
  limite_avisos_diarios   integer check (limite_avisos_diarios is null or limite_avisos_diarios between 1 and 1000),
  actualizado_en          timestamptz not null default now()
);
comment on table public.configuracion is
  'Configuración del negocio (una fila). Se edita desde el BackOffice con la clave de servicio.';

insert into public.configuracion (id, simple_duracion_dias, destacado_duracion_dias, premium_duracion_dias, limite_avisos_diarios)
values (true, null, 30, 30, 5)
on conflict (id) do nothing;

create trigger configuracion_actualizado_en before update on public.configuracion
  for each row execute function privado.set_actualizado_en();

alter table public.configuracion enable row level security;
revoke all on public.configuracion from public, anon, authenticated;
grant select on public.configuracion to anon, authenticated;
create policy configuracion_lectura_publica on public.configuracion
  for select to anon, authenticated using (true);

-- Qué clave de configuración da la duración de cada tipo (el código no conoce nombres de plan).
-- `tipo_aviso.duracion_dias` (Simple = 15) queda sin uso: F-05 lo reemplaza.
alter table public.tipo_aviso
  add column duracion_config text
  check (duracion_config in ('simple_duracion_dias', 'destacado_duracion_dias', 'premium_duracion_dias'));
update public.tipo_aviso set duracion_config = codigo || '_duracion_dias'
where codigo in ('simple', 'destacado', 'premium') and duracion_config is null;

-- ---------------------------------------------------------------------------------------------
-- 2. Definición de atributos por categoría
-- ---------------------------------------------------------------------------------------------
create table public.seccion_campo (
  id               smallint generated always as identity primary key,
  seccion_id       smallint not null references public.seccion (id),
  clave            text not null check (clave ~ '^[a-z][a-z0-9_]{0,39}$'),
  tipo             text not null check (tipo in ('lista', 'texto_multiple', 'entero', 'booleano')),
  lista            text check (lista ~ '^[a-z0-9_]+$'),
  obligatorio      boolean not null default false,
  min_valor        integer,
  max_valor        integer,
  max_items        smallint check (max_items is null or max_items > 0),
  max_largo        smallint check (max_largo is null or max_largo > 0),
  -- Si el atributo toma este valor, la ubicación deja de ser obligatoria (Empleos: remoto).
  exime_ubicacion  text,
  orden            smallint not null default 0,
  activo           boolean not null default true,
  constraint seccion_campo_unico unique (seccion_id, clave),
  constraint seccion_campo_lista check ((tipo = 'lista') = (lista is not null)),
  constraint seccion_campo_rango check (min_valor is null or max_valor is null or min_valor <= max_valor)
);
comment on table public.seccion_campo is
  'Atributos propios de cada categoría (sección) que van en aviso.atributos. Espejo de packages/validacion.';

alter table public.seccion_campo enable row level security;
revoke all on public.seccion_campo from public, anon, authenticated;
grant select on public.seccion_campo to anon, authenticated;
create policy seccion_campo_lectura_publica on public.seccion_campo
  for select to anon, authenticated using (activo);

insert into public.lista_item (lista, clave, etiqueta, orden) values
  ('empleo_presencialidad', 'presencial', 'Presencial', 1),
  ('empleo_presencialidad', 'hibrido',    'Híbrido',    2),
  ('empleo_presencialidad', 'remoto',     'Remoto',     3)
on conflict (lista, clave) do nothing;

-- Formato de cada fila (lo lee packages/validacion/src/empleos.test.ts):
-- (sección, clave, tipo, lista, obligatorio, min, max, max_items, max_largo, exime_ubicacion, orden)
insert into public.seccion_campo
  (seccion_id, clave, tipo, lista, obligatorio, min_valor, max_valor, max_items, max_largo, exime_ubicacion, orden)
select s.id, v.clave, v.tipo, v.lista, v.obligatorio, v.min_valor, v.max_valor, v.max_items, v.max_largo, v.exime, v.orden
from (values
  ('empleos', 'experiencia',    'lista',          'empleo_experiencia',    true,  null::int, null::int, null::smallint, null::smallint, null,     1),
  ('empleos', 'jornada',        'lista',          'empleo_jornada',        true,  null, null, null, null, null,     2),
  ('empleos', 'regimen',        'lista',          'empleo_regimen',        false, null, null, null, null, null,     3),
  ('empleos', 'presencialidad', 'lista',          'empleo_presencialidad', true,  null, null, null, null, 'remoto', 4),
  ('empleos', 'vacantes',       'entero',         null,                    false, 1,    99,   null, null, null,     5),
  ('empleos', 'tareas',         'texto_multiple', null,                    false, null, null, 20,   200,  null,     6),
  ('empleos', 'requisitos',     'texto_multiple', null,                    false, null, null, 20,   200,  null,     7),
  ('empleos', 'beneficios',     'texto_multiple', null,                    false, null, null, 20,   200,  null,     8)
) as v(seccion, clave, tipo, lista, obligatorio, min_valor, max_valor, max_items, max_largo, exime, orden)
join public.seccion s on s.slug = v.seccion
on conflict (seccion_id, clave) do nothing;

-- Valida `atributos` contra la definición. Devuelve null si está bien, o el motivo
-- ('atributo_desconocido:x', 'atributo_obligatorio:x', 'atributo_invalido:x'). Pura lectura del
-- catálogo: security invoker, ejecutable por todos.
create or replace function public.aviso_atributos_error(p_seccion smallint, p_atributos jsonb, p_publicar boolean)
returns text
language plpgsql
stable
set search_path = ''
as $$
declare
  c   record;
  v   jsonb;
  k   text;
  n   numeric;
  e   jsonb;
begin
  if p_atributos is null or jsonb_typeof(p_atributos) <> 'object' then
    return 'atributos_no_objeto';
  end if;

  select x into k
  from jsonb_object_keys(p_atributos) as x
  where not exists (
    select 1 from public.seccion_campo sc where sc.seccion_id = p_seccion and sc.clave = x and sc.activo
  )
  limit 1;
  if k is not null then
    return 'atributo_desconocido:' || left(k, 40);
  end if;

  for c in
    select * from public.seccion_campo sc where sc.seccion_id = p_seccion and sc.activo order by sc.orden
  loop
    v := p_atributos -> c.clave;
    if v is null or jsonb_typeof(v) = 'null'
       or (c.tipo = 'texto_multiple' and jsonb_typeof(v) = 'array' and jsonb_array_length(v) = 0) then
      if p_publicar and c.obligatorio then
        return 'atributo_obligatorio:' || c.clave;
      end if;
      continue;
    end if;

    if c.tipo = 'lista' then
      if jsonb_typeof(v) <> 'string' or not exists (
        select 1 from public.lista_item li where li.lista = c.lista and li.clave = (v #>> '{}') and li.activo
      ) then
        return 'atributo_invalido:' || c.clave;
      end if;
    elsif c.tipo = 'entero' then
      if jsonb_typeof(v) <> 'number' then
        return 'atributo_invalido:' || c.clave;
      end if;
      n := (v #>> '{}')::numeric;
      if n <> trunc(n) or (c.min_valor is not null and n < c.min_valor) or (c.max_valor is not null and n > c.max_valor) then
        return 'atributo_invalido:' || c.clave;
      end if;
    elsif c.tipo = 'texto_multiple' then
      if jsonb_typeof(v) <> 'array' or (c.max_items is not null and jsonb_array_length(v) > c.max_items) then
        return 'atributo_invalido:' || c.clave;
      end if;
      for e in select * from jsonb_array_elements(v) loop
        if jsonb_typeof(e) <> 'string' or char_length(btrim(e #>> '{}')) = 0
           or (c.max_largo is not null and char_length(e #>> '{}') > c.max_largo) then
          return 'atributo_invalido:' || c.clave;
        end if;
      end loop;
    elsif c.tipo = 'booleano' then
      if jsonb_typeof(v) <> 'boolean' then
        return 'atributo_invalido:' || c.clave;
      end if;
    end if;
  end loop;

  return null;
end;
$$;

-- ---------------------------------------------------------------------------------------------
-- 3. Aviso
-- ---------------------------------------------------------------------------------------------
-- F-04: el tipo con el que nace todo aviso es el gratuito (dato, no nombre).
create or replace function public.aviso_tipo_inicial()
returns smallint
language sql
stable
set search_path = ''
as $$
  select t.id from public.tipo_aviso t where t.precio_ars = 0 and t.activo order by t.orden limit 1
$$;

create type public.aviso_estado as enum ('borrador', 'activa', 'pausada', 'vencida', 'eliminada');

create table public.aviso (
  id                  bigint generated always as identity primary key,
  -- DA-19: VM-nnnn (mínimo 4 dígitos), derivado del id (secuencia de la identidad). No se edita.
  codigo              text generated always as ('VM-' || lpad(id::text, 4, '0')) stored unique,
  anunciante_id       uuid not null default auth.uid() references public.anunciante (id) on delete cascade,
  seccion_id          smallint not null references public.seccion (id),
  estado              public.aviso_estado not null default 'borrador',

  -- Comunes
  titulo              text check (titulo is null or char_length(titulo) <= 120),
  -- HTML saneado en el servidor (packages/validacion/src/html.ts). La base vuelve a exigir la lista
  -- blanca: todo `<` abre o cierra p, h3, b, i, u, s, ul, ol, li o es un br, SIN atributos.
  descripcion_html    text check (descripcion_html is null or (
                        char_length(descripcion_html) <= 30000
                        and descripcion_html ~ '^([^<]|</?(p|h3|b|i|u|s|ul|ol|li)>|<br>)*$')),
  -- Texto plano (búsqueda, SEO, largo). Lo calcula el trigger desde descripcion_html.
  descripcion_texto   text check (descripcion_texto is null or char_length(descripcion_texto) <= 5000),
  categoria_id        integer references public.categoria (id),
  localidad_id        integer references public.localidad (id),
  -- Derivada de la localidad (trigger).
  provincia_id        smallint references public.provincia (id),

  -- Precio / salario (opcional)
  precio_moneda       text not null default 'ARS' check (precio_moneda in ('ARS', 'USD')),
  precio_desde        bigint check (precio_desde is null or precio_desde between 1 and 999999999999),
  precio_hasta        bigint check (precio_hasta is null or precio_hasta between 1 and 999999999999),
  precio_oculto       boolean not null default false,

  -- Anunciante que se muestra (empresa) y confidencialidad
  nombre_anunciante   text check (nombre_anunciante is null or char_length(btrim(nombre_anunciante)) between 1 and 120),
  ocultar_anunciante  boolean not null default false,

  -- Contacto y postulación
  contacto_email      text check (contacto_email is null or (char_length(contacto_email) <= 254
                        and contacto_email ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$')),
  contacto_telefono   text check (contacto_telefono is null or (char_length(contacto_telefono) <= 30
                        and char_length(regexp_replace(contacto_telefono, '[^0-9]', '', 'g')) >= 8)),
  redireccion_url     text check (redireccion_url is null or (char_length(redireccion_url) <= 500
                        and redireccion_url ~* '^https?://\S+\.\S+$')),
  recibir_email       boolean not null default true,
  recibir_whatsapp    boolean not null default false,
  pedir_cv            boolean not null default false,

  -- Propio de la categoría, validado contra seccion_campo (trigger).
  atributos           jsonb not null default '{}'::jsonb check (jsonb_typeof(atributos) = 'object'),

  -- Tipo vigente (F-04: nace en el gratuito), tipo elegido en el asistente (el pago es Fase 6) y
  -- foto del tipo al publicar (precio y días de ese momento).
  tipo_aviso_id       smallint not null default public.aviso_tipo_inicial() references public.tipo_aviso (id),
  tipo_elegido_id     smallint references public.tipo_aviso (id),
  tipo_snapshot       jsonb,
  destaque_vence_en   timestamptz,

  -- DA-37: {slug}-{id}, se fija al publicar por primera vez y no cambia.
  slug                text unique check (slug is null or slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  pausada_por         text check (pausada_por in ('anunciante', 'moderacion', 'reportes')),

  creado_en           timestamptz not null default now(),
  actualizado_en      timestamptz not null default now(),
  publicado_en        timestamptz,
  vence_en            timestamptz,
  pausado_en          timestamptz,
  eliminado_en        timestamptz,

  -- Columnas públicas derivadas: anon no lee las originales.
  nombre_publico        text generated always as (case when ocultar_anunciante then null else nombre_anunciante end) stored,
  precio_desde_publico  bigint generated always as (case when precio_oculto then null else precio_desde end) stored,
  precio_hasta_publico  bigint generated always as (case when precio_oculto then null else precio_hasta end) stored,

  -- DA-20: huella del contenido para detectar duplicados del mismo anunciante.
  huella              text generated always as (md5(
                        lower(public.f_unaccent(regexp_replace(coalesce(titulo, ''), '\s+', ' ', 'g'))) || '|' ||
                        coalesce(categoria_id::text, '') || '|' || coalesce(localidad_id::text, '') || '|' ||
                        lower(public.f_unaccent(regexp_replace(coalesce(descripcion_texto, ''), '\s+', ' ', 'g')))
                      )) stored,
  busqueda            tsvector generated always as (
                        setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(coalesce(titulo, ''))), 'A') ||
                        setweight(to_tsvector('spanish'::regconfig, public.f_unaccent(coalesce(descripcion_texto, ''))), 'B')
                      ) stored,

  constraint aviso_precio_rango check (precio_desde is null or precio_hasta is null or precio_hasta >= precio_desde),
  constraint aviso_redireccion_sin_canales check (
    redireccion_url is null or (not recibir_email and not recibir_whatsapp and not pedir_cv)),
  constraint aviso_fechas_estado check (
    (estado = 'borrador' or publicado_en is not null)
    and (estado <> 'pausada' or pausada_por is not null)
    and (estado <> 'eliminada' or eliminado_en is not null))
);
comment on table public.aviso is
  'Aviso. Campos comunes + atributos por categoría (seccion_campo). Estados según packages/reglas/src/aviso.ts.';

create index aviso_listado_idx on public.aviso (seccion_id, estado, publicado_en desc);
create index aviso_categoria_idx on public.aviso (categoria_id) where estado = 'activa';
create index aviso_localidad_idx on public.aviso (localidad_id) where estado = 'activa';
create index aviso_provincia_idx on public.aviso (provincia_id) where estado = 'activa';
create index aviso_anunciante_idx on public.aviso (anunciante_id, estado, actualizado_en desc);
create index aviso_vencimiento_idx on public.aviso (vence_en) where estado in ('activa', 'pausada') and vence_en is not null;
create index aviso_publicados_dia_idx on public.aviso (anunciante_id, publicado_en) where publicado_en is not null;
create index aviso_busqueda_idx on public.aviso using gin (busqueda);
create index aviso_atributos_idx on public.aviso using gin (atributos jsonb_path_ops);
-- DA-20: el mismo anunciante no puede tener dos avisos visibles (o pausados) con el mismo contenido.
create unique index aviso_huella_unica on public.aviso (anunciante_id, huella) where estado in ('activa', 'pausada');

-- ---------------------------------------------------------------------------------------------
-- 4. Máquina de estados
-- ---------------------------------------------------------------------------------------------
-- La tabla (estado de origen, destino y actores). Espejo de ACTORES_POR_TRANSICION en
-- packages/reglas/src/aviso.ts.
create or replace function public.aviso_transicion_permitida(p_de public.aviso_estado, p_a public.aviso_estado, p_actor text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select exists (
    select 1 from (values
      ('borrador', 'activa',    'anunciante'), ('borrador', 'activa',    'sistema'),
      ('borrador', 'eliminada', 'anunciante'), ('borrador', 'eliminada', 'moderacion'),
      ('activa',   'pausada',   'anunciante'), ('activa',   'pausada',   'moderacion'), ('activa', 'pausada', 'sistema'),
      ('activa',   'vencida',   'sistema'),
      ('activa',   'eliminada', 'anunciante'), ('activa',   'eliminada', 'moderacion'),
      ('pausada',  'activa',    'anunciante'), ('pausada',  'activa',    'moderacion'),
      ('pausada',  'vencida',   'sistema'),
      ('pausada',  'eliminada', 'anunciante'), ('pausada',  'eliminada', 'moderacion'),
      ('vencida',  'activa',    'anunciante'), ('vencida',  'activa',    'moderacion'),
      ('vencida',  'eliminada', 'anunciante'), ('vencida',  'eliminada', 'moderacion')
    ) as t(de, a, actor)
    where t.de = p_de::text and t.a = p_a::text and t.actor = p_actor
  )
$$;

-- Quién está escribiendo, según el rol de la conexión (no según datos que mande el cliente):
-- authenticated = anunciante; service_role = moderación (BackOffice), o sistema si el servidor lo
-- declara (p.ej. el webhook de pago, Fase 6); postgres y demás roles internos (pg_cron) = sistema.
-- anon no escribe.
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
    else 'sistema'
  end
$$;

-- Slug de DA-37: título + localidad, sin tildes ni palabras de relleno, ~60 caracteres, + '-' + id.
-- Si el título es largo se recortan palabras del título (nunca la localidad).
create or replace function public.aviso_slug(p_titulo text, p_localidad text, p_id bigint)
returns text
language sql
immutable
set search_path = ''
as $$
  with relleno(w) as (
    select unnest(array['a', 'al', 'con', 'de', 'del', 'el', 'en', 'la', 'las', 'lo', 'los', 'para', 'por',
                        'se', 'un', 'una', 'y', 'o', 'e', 'u', 'busca', 'buscamos', 'urgente'])
  ),
  titulo as (
    select w, ord
    from regexp_split_to_table(public.f_slug(coalesce(p_titulo, '')), '-') with ordinality as t(w, ord)
    where w <> '' and w not in (select w from relleno)
  ),
  localidad as (
    select coalesce(string_agg(w, '-' order by ord), '') as s
    from regexp_split_to_table(public.f_slug(coalesce(p_localidad, '')), '-') with ordinality as t(w, ord)
    where w <> '' and w not in (select w from relleno)
  ),
  recorte as (
    select t.w, t.ord
    from (select w, ord, sum(char_length(w) + 1) over (order by ord) as largo from titulo) t, localidad l
    where t.largo <= 61 - case when l.s = '' then 0 else char_length(l.s) + 1 end
       or t.ord = (select min(ord) from titulo)
  )
  select coalesce(
           nullif(concat_ws('-', nullif((select string_agg(w, '-' order by ord) from recorte), ''),
                                 nullif((select s from localidad), '')), ''),
           'aviso') || '-' || p_id::text
$$;

-- Texto plano de la descripción saneada (mismo criterio que textoPlano en packages/validacion).
create or replace function public.aviso_texto_plano(p_html text)
returns text
language sql
immutable
set search_path = ''
as $$
  select nullif(btrim(
    regexp_replace(
      regexp_replace(
        replace(replace(replace(replace(replace(replace(
          regexp_replace(regexp_replace(p_html, '<br>|</(p|h3|li|ul|ol)>', E'\n', 'g'), '<[^>]*>', '', 'g'),
          '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&nbsp;', ' '), '&amp;', '&'),
        E'[ \t ]+', ' ', 'g'),
      E' ?\n[ \n]*', E'\n', 'g'),
    E' \n'), '')
$$;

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
begin
  if v_actor is null then
    raise exception 'aviso_sin_permiso' using errcode = '42501';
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
    new.vence_en := old.vence_en;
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
-- 5. Preguntas (hasta 5: orden 1..5 y único por aviso)
-- ---------------------------------------------------------------------------------------------
create table public.aviso_pregunta (
  id        bigint generated always as identity primary key,
  aviso_id  bigint not null references public.aviso (id) on delete cascade,
  orden     smallint not null check (orden between 1 and 5),
  texto     text not null check (char_length(btrim(texto)) between 1 and 200),
  creado_en timestamptz not null default now(),
  constraint aviso_pregunta_orden_unico unique (aviso_id, orden)
);
comment on table public.aviso_pregunta is 'Preguntas para quienes se postulan (PRD §6.3). Hasta 5 por aviso.';

create trigger aviso_antes_de_escribir before insert or update on public.aviso
  for each row execute function privado.aviso_antes_de_escribir();

create or replace function privado.aviso_pregunta_antes_de_escribir()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  v_aviso public.aviso;
begin
  select * into v_aviso from public.aviso a where a.id = new.aviso_id;
  if v_aviso.estado = 'eliminada' then
    raise exception 'aviso_eliminado' using errcode = 'P0001';
  end if;
  if v_aviso.redireccion_url is not null then
    raise exception 'aviso_redireccion_con_preguntas' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke execute on function privado.aviso_pregunta_antes_de_escribir() from public, anon, authenticated;

create trigger aviso_pregunta_antes_de_escribir before insert or update on public.aviso_pregunta
  for each row execute function privado.aviso_pregunta_antes_de_escribir();

-- ---------------------------------------------------------------------------------------------
-- 6. RLS y permisos
-- ---------------------------------------------------------------------------------------------
alter table public.aviso enable row level security;
alter table public.aviso_pregunta enable row level security;

revoke all on public.aviso from public, anon, authenticated;
revoke all on public.aviso_pregunta from public, anon, authenticated;

-- Anunciante: lee todo lo suyo; escribe solo las columnas editables (código, dueño, estado
-- derivado, fechas, tipo vigente, slug y foto del tipo los pone la base). Sin DELETE: se elimina
-- pasando a `eliminada`.
grant select on public.aviso to authenticated;
grant insert (
  seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
  precio_moneda, precio_desde, precio_hasta, precio_oculto,
  nombre_anunciante, ocultar_anunciante,
  contacto_email, contacto_telefono, redireccion_url, recibir_email, recibir_whatsapp, pedir_cv,
  atributos, tipo_elegido_id
) on public.aviso to authenticated;
grant update (
  estado, categoria_id, titulo, descripcion_html, localidad_id,
  precio_moneda, precio_desde, precio_hasta, precio_oculto,
  nombre_anunciante, ocultar_anunciante,
  contacto_email, contacto_telefono, redireccion_url, recibir_email, recibir_whatsapp, pedir_cv,
  atributos, tipo_elegido_id
) on public.aviso to authenticated;

-- Público (anon): solo columnas públicas. Ni el nombre real del anunciante, ni su id, ni el
-- contacto, ni el salario oculto.
grant select (
  id, codigo, slug, seccion_id, estado, categoria_id, localidad_id, provincia_id,
  titulo, descripcion_html, descripcion_texto,
  precio_moneda, precio_desde_publico, precio_hasta_publico, precio_oculto,
  nombre_publico, ocultar_anunciante, redireccion_url, pedir_cv,
  atributos, tipo_aviso_id, destaque_vence_en, publicado_en, vence_en, actualizado_en
) on public.aviso to anon;

create policy aviso_select_propio on public.aviso
  for select to authenticated
  using ((select auth.uid()) = anunciante_id);

create policy aviso_insert_propio on public.aviso
  for insert to authenticated
  with check ((select auth.uid()) = anunciante_id and estado = 'borrador');

create policy aviso_update_propio on public.aviso
  for update to authenticated
  using ((select auth.uid()) = anunciante_id and estado <> 'eliminada')
  with check ((select auth.uid()) = anunciante_id);

create policy aviso_lectura_publica on public.aviso
  for select to anon
  using (estado = 'activa' and (vence_en is null or vence_en > now()));

-- Preguntas: el dueño del aviso las administra; anon las ve en avisos públicos.
grant select on public.aviso_pregunta to authenticated;
grant insert (aviso_id, orden, texto) on public.aviso_pregunta to authenticated;
grant update (orden, texto) on public.aviso_pregunta to authenticated;
grant delete on public.aviso_pregunta to authenticated;
grant select (id, aviso_id, orden, texto) on public.aviso_pregunta to anon;

create policy aviso_pregunta_select_propia on public.aviso_pregunta
  for select to authenticated
  using (exists (select 1 from public.aviso a where a.id = aviso_id and a.anunciante_id = (select auth.uid())));

create policy aviso_pregunta_insert_propia on public.aviso_pregunta
  for insert to authenticated
  with check (exists (
    select 1 from public.aviso a
    where a.id = aviso_id and a.anunciante_id = (select auth.uid()) and a.estado <> 'eliminada'));

create policy aviso_pregunta_update_propia on public.aviso_pregunta
  for update to authenticated
  using (exists (
    select 1 from public.aviso a
    where a.id = aviso_id and a.anunciante_id = (select auth.uid()) and a.estado <> 'eliminada'))
  with check (exists (
    select 1 from public.aviso a
    where a.id = aviso_id and a.anunciante_id = (select auth.uid()) and a.estado <> 'eliminada'));

create policy aviso_pregunta_delete_propia on public.aviso_pregunta
  for delete to authenticated
  using (exists (
    select 1 from public.aviso a
    where a.id = aviso_id and a.anunciante_id = (select auth.uid()) and a.estado <> 'eliminada'));

create policy aviso_pregunta_lectura_publica on public.aviso_pregunta
  for select to anon
  using (exists (select 1 from public.aviso a where a.id = aviso_id));  -- RLS de aviso: solo públicos

-- Vista pública (listados y fichas, Fase 4). security_invoker: corre con los permisos de quien
-- consulta (anon), así que RLS y los permisos por columna de arriba siguen mandando. El sitio
-- público consulta como anon (sin la sesión del usuario), aunque la persona tenga sesión.
create view public.aviso_publico
with (security_invoker = true) as
select
  a.id, a.codigo, a.slug, a.seccion_id, a.categoria_id, a.localidad_id, a.provincia_id,
  a.titulo, a.descripcion_html, a.descripcion_texto,
  a.precio_moneda, a.precio_desde_publico as precio_desde, a.precio_hasta_publico as precio_hasta, a.precio_oculto,
  a.nombre_publico, a.ocultar_anunciante, a.redireccion_url, a.pedir_cv,
  a.atributos, a.tipo_aviso_id, a.destaque_vence_en, a.publicado_en, a.vence_en, a.actualizado_en
from public.aviso a
where a.estado = 'activa' and (a.vence_en is null or a.vence_en > now());

revoke all on public.aviso_publico from public, anon, authenticated;
grant select on public.aviso_publico to anon;

-- ---------------------------------------------------------------------------------------------
-- 7. Vencimiento automático
-- ---------------------------------------------------------------------------------------------
-- Corre como el dueño del job (postgres) => actor `sistema`. Sin SECURITY DEFINER.
create or replace function privado.vencer_avisos()
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_vencidos integer;
begin
  with vencidos as (
    update public.aviso set estado = 'vencida'
    where estado in ('activa', 'pausada') and vence_en is not null and vence_en <= now()
    returning id
  )
  select count(*) into v_vencidos from vencidos;
  return v_vencidos;
end;
$$;
revoke execute on function privado.vencer_avisos() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('vencer-avisos', '7 * * * *', 'select privado.vencer_avisos()');
  end if;
end;
$$;
