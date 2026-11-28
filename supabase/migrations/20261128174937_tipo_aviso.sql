-- Tipos de aviso (planes). El precio es el dato que decide si un aviso requiere pago:
-- packages/reglas no conoce nombres de plan.

create table public.tipo_aviso (
  id            smallint generated always as identity primary key,
  codigo        text not null unique check (codigo ~ '^[a-z0-9_]+$'),
  nombre        text not null,
  precio_ars    integer not null check (precio_ars >= 0),
  duracion_dias smallint not null check (duracion_dias > 0),
  orden         smallint not null default 0,
  activo        boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create trigger tipo_aviso_updated_at before update on public.tipo_aviso
  for each row execute function public.set_updated_at();

alter table public.tipo_aviso enable row level security;
create policy tipo_aviso_lectura_publica on public.tipo_aviso
  for select to anon, authenticated using (activo);
revoke insert, update, delete, truncate, references, trigger on public.tipo_aviso from anon, authenticated;
