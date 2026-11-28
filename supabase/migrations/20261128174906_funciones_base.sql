-- Funciones base reutilizables.

-- unaccent() no es IMMUTABLE; este wrapper sí, y permite usarlo en índices únicos.
create or replace function public.f_unaccent(texto text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$ select extensions.unaccent('extensions.unaccent'::regdictionary, texto) $$;

-- "Añelo" -> "anelo", "Plaza Huincul" -> "plaza-huincul".
create or replace function public.f_slug(texto text)
returns text
language sql
immutable
parallel safe
strict
set search_path = ''
as $$
  select trim(both '-' from regexp_replace(lower(public.f_unaccent(texto)), '[^a-z0-9]+', '-', 'g'))
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke execute on function public.set_updated_at() from public, anon, authenticated;
