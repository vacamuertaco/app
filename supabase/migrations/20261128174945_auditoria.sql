-- Auditoria: solo estructura. Append-only: no se actualiza, borra ni trunca.
-- Sin policies y sin grants a anon/authenticated: solo service_role escribe y lee.

create table public.auditoria (
  id          bigint generated always as identity primary key,
  ocurrido_en timestamptz not null default now(),
  -- Sin FK a auth.users: el registro debe sobrevivir al usuario.
  actor_id    uuid,
  actor_rol   text,
  accion      text not null,
  entidad     text not null,
  entidad_id  text,
  antes       jsonb,
  despues     jsonb,
  meta        jsonb not null default '{}'::jsonb
);
create index auditoria_entidad_idx on public.auditoria (entidad, entidad_id, ocurrido_en desc);
create index auditoria_actor_idx on public.auditoria (actor_id, ocurrido_en desc);

alter table public.auditoria enable row level security;
revoke all on public.auditoria from anon, authenticated;

create or replace function public.auditoria_inmutable()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'auditoria es de solo agregado (% no permitido)', tg_op using errcode = 'insufficient_privilege';
end;
$$;
revoke execute on function public.auditoria_inmutable() from public, anon, authenticated;

create trigger auditoria_sin_update_delete before update or delete on public.auditoria
  for each row execute function public.auditoria_inmutable();
create trigger auditoria_sin_truncate before truncate on public.auditoria
  for each statement execute function public.auditoria_inmutable();
