-- Datos iniciales. Idempotente y sin pisar ediciones posteriores (on conflict do nothing).

insert into public.seccion (slug, nombre, orden) values
  ('empleos',    'Empleos',    1),
  ('inmuebles',  'Inmuebles',  2),
  ('vehiculos',  'Vehículos',  3),
  ('servicios',  'Servicios',  4)
on conflict (slug) do nothing;

insert into public.provincia (slug, nombre) values
  ('neuquen',   'Neuquén'),
  ('rio-negro', 'Río Negro'),
  ('mendoza',   'Mendoza'),
  ('la-pampa',  'La Pampa')
on conflict (slug) do nothing;

-- 27 localidades. lat/lng quedan en NULL hasta tener fuente (Georef).
insert into public.localidad (provincia_id, slug, nombre, orden)
select p.id, public.f_slug(v.nombre), v.nombre, v.orden
from (values
  ('neuquen',   'Añelo',                    1),
  ('neuquen',   'Rincón de los Sauces',     2),
  ('neuquen',   'San Patricio del Chañar',  3),
  ('neuquen',   'Neuquén Capital',          4),
  ('neuquen',   'Centenario',               5),
  ('neuquen',   'Plottier',                 6),
  ('neuquen',   'Senillosa',                7),
  ('neuquen',   'Cutral Co',                8),
  ('neuquen',   'Plaza Huincul',            9),
  ('neuquen',   'Aguada San Roque',        10),
  ('neuquen',   'Octavio Pico',            11),
  ('neuquen',   'Buta Ranquil',            12),
  ('neuquen',   'Barrancas',               13),
  ('neuquen',   'Chos Malal',              14),
  ('neuquen',   'Zapala',                  15),
  ('rio-negro', 'Catriel',                  1),
  ('rio-negro', 'Cinco Saltos',             2),
  ('rio-negro', 'Contralmirante Cordero',   3),
  ('rio-negro', 'Barda del Medio',          4),
  ('rio-negro', 'Cipolletti',               5),
  ('rio-negro', 'Allen',                    6),
  ('rio-negro', 'General Roca',             7),
  ('rio-negro', 'Campo Grande',             8),
  ('mendoza',   'Malargüe',                 1),
  ('mendoza',   'San Rafael',               2),
  ('la-pampa',  '25 de Mayo',               1),
  ('la-pampa',  'Puelén',                   2)
) as v(provincia, nombre, orden)
join public.provincia p on p.slug = v.provincia
on conflict (provincia_id, slug) do nothing;
