-- Geografía: provincia y localidad.

create table public.provincia (
  id         smallint generated always as identity primary key,
  slug       text not null unique,
  nombre     text not null,
  created_at timestamptz not null default now()
);
create unique index provincia_nombre_unico on public.provincia (public.f_unaccent(lower(nombre)));

create table public.localidad (
  id           integer generated always as identity primary key,
  provincia_id smallint not null references public.provincia (id),
  slug         text not null,
  nombre       text not null,
  -- NULL hasta tener una fuente confiable (Georef). Ambas o ninguna.
  lat          numeric(9, 6),
  lng          numeric(9, 6),
  orden        smallint not null default 0,
  activo       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint localidad_slug_por_provincia unique (provincia_id, slug),
  constraint localidad_lat_rango check (lat is null or lat between -90 and 90),
  constraint localidad_lng_rango check (lng is null or lng between -180 and 180),
  constraint localidad_latlng_juntas check ((lat is null) = (lng is null))
);
create unique index localidad_nombre_unico on public.localidad (provincia_id, public.f_unaccent(lower(nombre)));
create index localidad_provincia_idx on public.localidad (provincia_id);
create trigger localidad_updated_at before update on public.localidad
  for each row execute function public.set_updated_at();

-- RLS: lectura pública de lo activo; escritura solo vía service_role (que saltea RLS).
alter table public.provincia enable row level security;
alter table public.localidad enable row level security;

create policy provincia_lectura_publica on public.provincia
  for select to anon, authenticated using (true);
create policy localidad_lectura_publica on public.localidad
  for select to anon, authenticated using (activo);

revoke insert, update, delete, truncate, references, trigger on public.provincia from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.localidad from anon, authenticated;
