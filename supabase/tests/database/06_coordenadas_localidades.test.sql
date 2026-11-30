begin;
select plan(8);

-- VM1-T25: coordenadas de las 27 localidades (Georef, consulta del 2026-11-30).
-- Rangos AMPLIOS por provincia (cajas lat/lng): detectan valores corridos de provincia, signos
-- invertidos o lat/lng intercambiadas, sin pretender validar la ubicación exacta.

select is(
  (select count(*)::int from public.localidad where lat is not null and lng is not null),
  27, '27 de 27 localidades con lat y lng no nulos');

select is(
  (select count(*)::int from public.localidad where (lat is null) <> (lng is null)),
  0, 'ninguna localidad tiene solo una de las dos coordenadas');

select is(
  (select count(distinct (lat, lng))::int from public.localidad),
  27, 'no hay dos localidades con las mismas coordenadas (copia de una fila a otra)');

-- Hemisferio sur y occidental (Argentina): detecta signos invertidos.
select is(
  (select count(*)::int from public.localidad where lat >= 0 or lng >= 0),
  0, 'todas en el hemisferio sur y occidental');

-- Neuquén: lat -41 a -36, lng -71.5 a -68.
select is(
  (select count(*)::int from public.localidad l join public.provincia p on p.id = l.provincia_id
   where p.slug = 'neuquen' and l.lat between -41 and -36 and l.lng between -71.5 and -68),
  15, 'Neuquén: las 15 localidades caen dentro de su provincia');

-- Río Negro: lat -42 a -37, lng -72 a -62.
select is(
  (select count(*)::int from public.localidad l join public.provincia p on p.id = l.provincia_id
   where p.slug = 'rio-negro' and l.lat between -42 and -37 and l.lng between -72 and -62),
  8, 'Río Negro: las 8 localidades caen dentro de su provincia');

-- Mendoza: lat -37.6 a -32, lng -70.7 a -66.5.
select is(
  (select count(*)::int from public.localidad l join public.provincia p on p.id = l.provincia_id
   where p.slug = 'mendoza' and l.lat between -37.6 and -32 and l.lng between -70.7 and -66.5),
  2, 'Mendoza: las 2 localidades caen dentro de su provincia');

-- La Pampa: lat -39.5 a -35, lng -68.5 a -63.
select is(
  (select count(*)::int from public.localidad l join public.provincia p on p.id = l.provincia_id
   where p.slug = 'la-pampa' and l.lat between -39.5 and -35 and l.lng between -68.5 and -63),
  2, 'La Pampa: las 2 localidades caen dentro de su provincia');

select * from finish();
rollback;
