begin;
select plan(11);

-- DA-06 (decidida el 28/11/2026): `publico` de los rubros de Servicios, por slug.
-- Si un seed futuro se desvía de esta lista, esta prueba falla.
create temp function pg_temp.publico_de(p_slug text) returns text
language sql stable as $$
  select c.publico::text from public.categoria c
  join public.seccion s on s.id = c.seccion_id
  where s.slug = 'servicios' and c.slug = p_slug
$$;

select is(pg_temp.publico_de('mantenimiento-industrial'), 'empresas', 'Mantenimiento industrial: empresas');
select is(pg_temp.publico_de('transporte-de-personal'),   'empresas', 'Transporte de personal: empresas');
select is(pg_temp.publico_de('transporte-de-cargas'),     'empresas', 'Transporte de cargas: empresas');
select is(pg_temp.publico_de('alquiler-de-equipos'),      'empresas', 'Alquiler de equipos: empresas');
select is(pg_temp.publico_de('gastronomia-y-catering'),   'ambos',    'Gastronomía y catering: ambos');
select is(pg_temp.publico_de('seguridad'),                'ambos',    'Seguridad: ambos');
select is(pg_temp.publico_de('limpieza'),                 'ambos',    'Limpieza: ambos');
select is(pg_temp.publico_de('talleres'),                 'ambos',    'Talleres: ambos');

-- Los rubros de DA-06 existen todos.
select is(
  (select count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id
   where s.slug = 'servicios' and c.slug in (
     'mantenimiento-industrial','transporte-de-personal','transporte-de-cargas','alquiler-de-equipos',
     'gastronomia-y-catering','seguridad','limpieza','talleres')),
  8, 'están los 8 rubros del PRD');

-- Ningún rubro de Servicios queda sin `publico`.
select is(
  (select count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id
   where s.slug = 'servicios' and c.publico is null),
  0, 'ningún rubro de Servicios queda sin publico');

-- Rubros del hogar de DA-06: hoy no están sembrados; si se cargan, deben ser `hogar`.
select is(
  (select count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id
   where s.slug = 'servicios'
     and c.slug in ('plomeria','electricidad','gas','albanileria','pintura','cuidado-de-personas',
                    'clases-particulares','mudanzas-y-fletes','belleza-y-bienestar')
     and c.publico is distinct from 'hogar'),
  0, 'los rubros del hogar, si existen, tienen publico=hogar');

select * from finish();
rollback;
