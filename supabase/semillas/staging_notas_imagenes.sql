-- IMÁGENES DE EJEMPLO DE LAS NOTAS DE STAGING. NUNCA EN PRODUCCIÓN.
--
-- Asocia a cada una de las 9 notas de staging_notas.sql su ilustración de ejemplo (imagen_url,
-- imagen_alt e imagen_credito). Las imágenes las sube antes staging_notas_imagenes_subir.mjs al
-- bucket público `notas` (ejemplos/<slug>.webp); si falta alguna, esto corta con un error.
--
-- No es una migración y la base local de desarrollo y CI no la carga.
--
-- Orden, solo en staging:
--   1. node supabase/semillas/staging_notas_imagenes_subir.mjs   (ver su encabezado)
--   2. En una misma sesión (SQL editor o psql):
--        set vm.entorno = 'staging';
--        \i supabase/semillas/staging_notas_imagenes.sql      -- o pegar este archivo a continuación
--
-- Sin `vm.entorno = 'staging'` en la sesión corta con un error y no cambia nada (todo va en una
-- transacción). Es idempotente: volver a aplicarla deja los mismos valores.
-- La fecha «Actualizada» de cada nota no cambia: el trigger que la pone en now() se desactiva solo
-- para este update, dentro de la transacción. La app lo muestra en hasta 5 minutos (caché de notas).
--
-- Para sacar las imágenes (después se pueden borrar los archivos con el script y --borrar):
--   set vm.entorno = 'staging';
--   begin;
--   alter table public.nota disable trigger nota_actualizado_en;
--   update public.nota set imagen_url = null, imagen_alt = null, imagen_credito = null
--   where imagen_url like 'https://owbxcrdiqkikqzrarugs.supabase.co/storage/v1/object/public/notas/ejemplos/%';
--   alter table public.nota enable trigger nota_actualizado_en;
--   commit;

begin;

do $$
begin
  if coalesce(current_setting('vm.entorno', true), '') <> 'staging' then
    raise exception 'Imágenes de notas solo para staging. Ejecutá antes, en la misma sesión: set vm.entorno = ''staging'';';
  end if;
end
$$;

create temporary table semilla_notas_imagenes (slug text primary key, alt text not null) on commit drop;

insert into semilla_notas_imagenes (slug, alt) values
  ('cv-yacimiento', 'Un currículum con casillas marcadas junto a un casco de seguridad, con bardas de fondo'),
  ('licencia-profesional', 'Una licencia de conducir y un volante sobre el paisaje de la meseta'),
  ('alquilar-anelo', 'Una casa con dos ventanas encendidas y una llave, frente a las bardas'),
  ('pickup-usada', 'Una camioneta pick-up junto a una lista de control con tres puntos marcados'),
  ('presupuesto-gasista', 'Una llama de gas, una llave inglesa y una hoja de presupuesto'),
  ('diagramas', 'Un calendario con catorce días de trabajo en amarillo y catorce de descanso en verde'),
  ('entrevista-locacion', 'Dos globos de diálogo y un casco de seguridad, como en una entrevista'),
  ('alquiler-cuadrillas', 'Una casa amplia con cuatro ventanas encendidas y una camioneta estacionada'),
  ('pickup-flota', 'Una camioneta de flota con barra de luces, banderín y matafuego');

-- Tienen que estar las 9 notas y las 9 imágenes subidas.
do $$
declare
  v_falta text;
begin
  select string_agg(i.slug, ', ') into v_falta
  from semilla_notas_imagenes i
  where not exists (select 1 from public.nota n where n.slug = i.slug);
  if v_falta is not null then
    raise exception 'Faltan notas (aplicá antes staging_notas.sql): %', v_falta;
  end if;
  select string_agg(i.slug, ', ') into v_falta
  from semilla_notas_imagenes i
  where not exists (
    select 1 from storage.objects o where o.bucket_id = 'notas' and o.name = 'ejemplos/' || i.slug || '.webp');
  if v_falta is not null then
    raise exception 'Faltan imágenes en el bucket notas (corré antes staging_notas_imagenes_subir.mjs): %', v_falta;
  end if;
end
$$;

alter table public.nota disable trigger nota_actualizado_en;

update public.nota n
set imagen_url = 'https://owbxcrdiqkikqzrarugs.supabase.co/storage/v1/object/public/notas/ejemplos/' || i.slug || '.webp',
    imagen_alt = i.alt,
    imagen_credito = 'Ilustración de ejemplo'
from semilla_notas_imagenes i
where n.slug = i.slug;

alter table public.nota enable trigger nota_actualizado_en;

select n.slug, n.imagen_url is not null as con_imagen, n.actualizado_en::date as actualizada
from public.nota n
join semilla_notas_imagenes i on i.slug = n.slug
order by n.publicada_en desc;

commit;
