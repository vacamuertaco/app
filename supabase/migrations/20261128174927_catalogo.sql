-- Catálogo: seccion > categoria (rubro) > subcategoria (subrubro), más listas genéricas.
-- Máximo dos niveles de rubro: son tablas distintas, sin autorreferencias.

create type public.publico_destino as enum ('hogar', 'empresas', 'ambos');

create table public.seccion (
  id         smallint generated always as identity primary key,
  slug       text not null unique,
  nombre     text not null,
  orden      smallint not null default 0,
  activo     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index seccion_nombre_unico on public.seccion (public.f_unaccent(lower(nombre)));
create trigger seccion_updated_at before update on public.seccion
  for each row execute function public.set_updated_at();

create table public.categoria (
  id         integer generated always as identity primary key,
  seccion_id smallint not null references public.seccion (id),
  slug       text not null,
  nombre     text not null,
  -- A quién apunta el rubro. Nullable: no todas las secciones lo usan.
  publico    public.publico_destino,
  orden      smallint not null default 0,
  activo     boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categoria_slug_por_seccion unique (seccion_id, slug)
);
create unique index categoria_nombre_unico on public.categoria (seccion_id, public.f_unaccent(lower(nombre)));
create index categoria_seccion_idx on public.categoria (seccion_id);
create trigger categoria_updated_at before update on public.categoria
  for each row execute function public.set_updated_at();

create table public.subcategoria (
  id           integer generated always as identity primary key,
  categoria_id integer not null references public.categoria (id),
  slug         text not null,
  nombre       text not null,
  orden        smallint not null default 0,
  activo       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  constraint subcategoria_slug_por_categoria unique (categoria_id, slug)
);
create unique index subcategoria_nombre_unico on public.subcategoria (categoria_id, public.f_unaccent(lower(nombre)));
create index subcategoria_categoria_idx on public.subcategoria (categoria_id);
create trigger subcategoria_updated_at before update on public.subcategoria
  for each row execute function public.set_updated_at();

create table public.lista_item (
  id         integer generated always as identity primary key,
  lista      text not null check (lista ~ '^[a-z0-9_]+$'),
  clave      text not null check (clave ~ '^[a-z0-9_]+$'),
  etiqueta   text not null,
  orden      smallint not null default 0,
  activo     boolean not null default true,
  metadata   jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint lista_item_unico unique (lista, clave)
);
create trigger lista_item_updated_at before update on public.lista_item
  for each row execute function public.set_updated_at();

alter table public.seccion enable row level security;
alter table public.categoria enable row level security;
alter table public.subcategoria enable row level security;
alter table public.lista_item enable row level security;

create policy seccion_lectura_publica on public.seccion
  for select to anon, authenticated using (activo);
create policy categoria_lectura_publica on public.categoria
  for select to anon, authenticated using (activo);
create policy subcategoria_lectura_publica on public.subcategoria
  for select to anon, authenticated using (activo);
create policy lista_item_lectura_publica on public.lista_item
  for select to anon, authenticated using (activo);

revoke insert, update, delete, truncate, references, trigger on public.seccion from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.categoria from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.subcategoria from anon, authenticated;
revoke insert, update, delete, truncate, references, trigger on public.lista_item from anon, authenticated;
