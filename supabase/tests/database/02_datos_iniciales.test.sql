begin;
select plan(17);

select results_eq($$select slug from public.seccion order by orden$$,
  $$values ('empleos'), ('inmuebles'), ('vehiculos'), ('servicios')$$, 'cuatro secciones, en orden');

select is((select count(*)::int from public.provincia), 4, 'cuatro provincias');
select is((select count(*)::int from public.localidad), 27, '27 localidades en total');
select results_eq($$
  select p.slug, count(*)::int from public.localidad l join public.provincia p on p.id = l.provincia_id
  group by p.slug order by p.slug$$,
  $$values ('la-pampa', 2), ('mendoza', 2), ('neuquen', 15), ('rio-negro', 8)$$,
  '15 Neuquén, 8 Río Negro, 2 Mendoza, 2 La Pampa');
select is((select count(*)::int from public.localidad where lat is null or lng is null), 0,
  'las 27 localidades tienen lat y lng (Georef, VM1-T25)');

select results_eq($$select codigo, precio_ars, duracion_dias from public.tipo_aviso order by orden$$,
  $$values ('simple', 0, 15::smallint), ('destacado', 18000, 30::smallint), ('premium', 45000, 30::smallint)$$,
  'tipos de aviso: Simple $0/15d, Destacado $18.000/30d, Premium $45.000/30d');

select is((select count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id where s.slug = 'servicios'), 17,
  'diecisiete rubros de Servicios: 8 del PRD + 9 del hogar (DA-06)');
select is((select count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id where s.slug = 'inmuebles'), 0,
  'sin rubros en Inmuebles (usa los tipos de Tokko)');
select is((select count(*)::int from public.subcategoria), 0, 'sin subrubros por ahora');
select results_eq($$select c.nombre from public.categoria c join public.seccion s on s.id = c.seccion_id
  where s.slug = 'servicios' and c.orden <= 8 order by c.orden$$,
  $$values ('Mantenimiento industrial'), ('Transporte de personal'), ('Transporte de cargas'),
           ('Gastronomía y catering'), ('Seguridad'), ('Limpieza'), ('Talleres'), ('Alquiler de equipos')$$,
  'los ocho rubros de Servicios del PRD');
select results_eq($$select nombre from public.categoria where publico = 'empresas' order by orden$$,
  $$values ('Mantenimiento industrial'), ('Transporte de personal'), ('Transporte de cargas'), ('Alquiler de equipos')$$,
  'publico=empresas (DA-06)');
select is((select count(*)::int from public.categoria where publico = 'ambos'), 4, 'publico=ambos para los otros cuatro (DA-06)');
select is((select count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id
  where s.slug = 'servicios' and c.publico is null), 0, 'todos los rubros de Servicios tienen publico');

select is((select count(*)::int from public.localidad where slug = 'anelo'), 1, 'slug de Añelo sin tilde ni eñe');
select is((select count(*)::int from public.localidad where slug = '25-de-mayo'), 1, 'slug de 25 de Mayo');
select is((select count(*)::int from public.localidad where slug = 'malargue'), 1, 'slug de Malargüe');
select is((select count(*)::int from pg_extension where extname in ('unaccent','pg_trgm','pg_jsonschema','pg_cron','pgmq')), 5, 'las cinco extensiones están instaladas');

select * from finish();
rollback;
