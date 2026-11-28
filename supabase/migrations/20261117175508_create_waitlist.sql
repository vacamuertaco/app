-- BASELINE de la tabla `waitlist`, que ya existe en staging y producción (la creó la landing;
-- migración remota `create_waitlist`). Este archivo existe SOLO para que Supabase local y CI
-- tengan el mismo esquema. NO se aplica en remoto y este repo no la altera.
-- Reproduce el DDL remoto tal como está (columnas, constraints, índice único y policy de insert).
create table if not exists public.waitlist (
  id         uuid primary key default gen_random_uuid(),
  email      text not null,
  lang       text not null default 'es',
  created_at timestamptz not null default now(),
  constraint waitlist_email_len  check (char_length(email) >= 3 and char_length(email) <= 254),
  constraint waitlist_lang_check check (lang = any (array['es'::text, 'en'::text]))
);

create unique index if not exists waitlist_email_key on public.waitlist (lower(email));

alter table public.waitlist enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public' and tablename = 'waitlist' and policyname = 'anon can insert'
  ) then
    create policy "anon can insert" on public.waitlist for insert to anon with check (true);
  end if;
end $$;
