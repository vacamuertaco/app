-- VM1-T63 · PR 5B: bandeja de Interesados (apps/web, /cuenta/interesados).
--
-- Qué agrega, sobre las tablas de T61/T62 (20261217120000):
--   1. `public.interesado`: vista de lectura de la bandeja. `security_invoker`: corre con los permisos y la
--      RLS de quien la consulta, así que cada anunciante ve solo sus contactos (contacto_select_dueno). Une el
--      contacto con su aviso (código, título, sección), oculta los de avisos eliminados («las eliminaciones de
--      aviso ocultan sus contactos», PRD §7.7) y NO expone la ruta del CV ni la huella ni el anunciante.
--   2. `public.interesados_buscar(...)` y `public.interesados_contar(...)`: filtros (categoría, aviso, estado,
--      búsqueda en nombre y mensaje) y paginación por cursor (creado_en, id) sobre esa vista. Corren como quien
--      llama (SECURITY INVOKER): no saltean la RLS.
--   3. `public.contacto_cambiar_estado(contacto, estado)`: la ÚNICA forma de cambiar el estado. SECURITY
--      DEFINER, valida que el contacto sea de un aviso de quien tiene la sesión; si no lo es (o no existe) no
--      cambia nada y devuelve null, sin distinguir los dos casos. `authenticated` sigue sin poder hacer UPDATE.
--   4. Un índice parcial para contar y listar los «nuevos» (contador del menú) sin recorrer toda la bandeja.
--
-- La descarga del CV no necesita nada nuevo: usa `contacto_cv_ruta()` (T62) y una URL firmada de 60 s.
--
-- No se aplica a ningún entorno desde acá: la aplica quien revisa el PR (staging, luego producción).

-- ---------------------------------------------------------------------------------------------
-- 1. Índice de los nuevos
-- ---------------------------------------------------------------------------------------------
create index contacto_nuevo_idx on public.contacto (anunciante_id, creado_en desc, id desc) where estado = 'nuevo';

-- ---------------------------------------------------------------------------------------------
-- 2. Vista de la bandeja
-- ---------------------------------------------------------------------------------------------
create view public.interesado
with (security_invoker = true) as
select c.id,
       c.aviso_id,
       c.medio,
       c.nombre,
       c.email,
       c.telefono,
       c.mensaje,
       c.estado,
       c.cv_nombre,
       c.cv_bytes,
       (c.cv_nombre is not null) as tiene_cv,
       c.creado_en,
       a.codigo as aviso_codigo,
       a.titulo as aviso_titulo,
       a.seccion_id
from public.contacto c
join public.aviso a on a.id = c.aviso_id
where a.estado <> 'eliminada';
comment on view public.interesado is
  'Bandeja de Interesados (T63). security_invoker: cada anunciante ve solo lo suyo. Sin ruta del CV, huella ni anunciante.';

revoke all on public.interesado from public, anon, authenticated;
grant select on public.interesado to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. Filtros y cursor
-- ---------------------------------------------------------------------------------------------
-- Búsqueda: sin distinguir mayúsculas ni acentos, en nombre y mensaje. `p_q` se compara como texto
-- literal (strpos), así que % _ \ no son comodines. Cursor: (creado_en, id) del último de la página
-- anterior; el orden es el del índice contacto_dueno_idx (creado_en desc, id desc).
create or replace function public.interesados_buscar(
  p_seccion       integer     default null,
  p_aviso         bigint      default null,
  p_estado        text        default null,
  p_q             text        default null,
  p_cursor_creado timestamptz default null,
  p_cursor_id     bigint      default null,
  p_limite        integer     default 20
)
returns setof public.interesado
language sql
stable
security invoker
set search_path = ''
as $$
  select i.*
  from public.interesado i
  where (p_seccion is null or i.seccion_id = p_seccion)
    and (p_aviso is null or i.aviso_id = p_aviso)
    and (p_estado is null or i.estado = p_estado)
    and (p_q is null or btrim(p_q) = ''
         or strpos(public.f_unaccent(lower(i.nombre)), public.f_unaccent(lower(btrim(p_q)))) > 0
         or strpos(public.f_unaccent(lower(coalesce(i.mensaje, ''))), public.f_unaccent(lower(btrim(p_q)))) > 0)
    and (p_cursor_creado is null or p_cursor_id is null or (i.creado_en, i.id) < (p_cursor_creado, p_cursor_id))
  order by i.creado_en desc, i.id desc
  limit least(greatest(coalesce(p_limite, 20), 1), 51)
$$;

-- «Mostrando {k} de {n} interesados»: n es el total con los mismos filtros, sin cursor ni límite.
create or replace function public.interesados_contar(
  p_seccion integer default null,
  p_aviso   bigint  default null,
  p_estado  text    default null,
  p_q       text    default null
)
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)
  from public.interesado i
  where (p_seccion is null or i.seccion_id = p_seccion)
    and (p_aviso is null or i.aviso_id = p_aviso)
    and (p_estado is null or i.estado = p_estado)
    and (p_q is null or btrim(p_q) = ''
         or strpos(public.f_unaccent(lower(i.nombre)), public.f_unaccent(lower(btrim(p_q)))) > 0
         or strpos(public.f_unaccent(lower(coalesce(i.mensaje, ''))), public.f_unaccent(lower(btrim(p_q)))) > 0)
$$;

-- ---------------------------------------------------------------------------------------------
-- 4. Cambiar el estado (la única puerta)
-- ---------------------------------------------------------------------------------------------
-- Devuelve el estado nuevo, o null si no pasó nada: estado inválido, contacto inexistente, de un aviso
-- de otra persona o de un aviso eliminado. A propósito no distingue «no existe» de «no es tuyo».
create or replace function public.contacto_cambiar_estado(p_contacto_id bigint, p_estado text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_estado text;
begin
  if v_uid is null or p_contacto_id is null or p_estado is null or p_estado not in ('nuevo', 'respondido', 'archivado') then
    return null;
  end if;
  update public.contacto c
     set estado = p_estado
   where c.id = p_contacto_id
     and c.anunciante_id = v_uid
     and exists (select 1 from public.aviso a where a.id = c.aviso_id and a.estado <> 'eliminada')
  returning c.estado into v_estado;
  return v_estado;
end
$$;
comment on function public.contacto_cambiar_estado(bigint, text) is
  'Cambia el estado de un contacto (nuevo/respondido/archivado) solo si es de un aviso de quien tiene la sesión (T63). null = no cambió.';

do $$
declare
  f text;
begin
  foreach f in array array[
    'public.interesados_buscar(integer, bigint, text, text, timestamptz, bigint, integer)',
    'public.interesados_contar(integer, bigint, text, text)',
    'public.contacto_cambiar_estado(bigint, text)'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated, service_role', f);
  end loop;
end
$$;
