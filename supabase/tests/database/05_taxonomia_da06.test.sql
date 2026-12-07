begin;
select plan(9);

-- Taxonomía de DA-06 (decidida el 28/11/2026): existen EXACTAMENTE estos rubros por sección,
-- en este orden. Si un seed futuro agrega, quita o renombra uno, esta prueba falla.

select results_eq(
  $$select c.nombre from public.categoria c join public.seccion s on s.id = c.seccion_id
    where s.slug = 'empleos' order by c.orden$$,
  $$values ('Petróleo y gas'), ('Construcción y obra civil'), ('Mantenimiento y servicios industriales'),
           ('Transporte y logística'), ('Gastronomía y hotelería'), ('Seguridad'),
           ('Administración y oficina'), ('Salud'), ('Comercio y ventas'), ('Oficios'), ('Educación')$$,
  'Empleos: los 11 rubros de DA-06, en orden');

select results_eq(
  $$select c.nombre from public.categoria c join public.seccion s on s.id = c.seccion_id
    where s.slug = 'vehiculos' order by c.orden$$,
  $$values ('Camionetas y pick-ups'), ('Camiones'), ('Autos'), ('SUV'), ('Motos')$$,
  'Vehículos: los 5 tipos de DA-06, en orden');

select results_eq(
  $$select c.nombre from public.categoria c join public.seccion s on s.id = c.seccion_id
    where s.slug = 'servicios' and c.publico = 'hogar' order by c.orden$$,
  $$values ('Plomería'), ('Electricidad'), ('Gas'), ('Albañilería'), ('Pintura'),
           ('Cuidado de personas'), ('Clases particulares'), ('Mudanzas y fletes'), ('Belleza y bienestar')$$,
  'Servicios: los 9 rubros del hogar de DA-06 (publico=hogar), en orden');

select results_eq(
  $$select s.slug, count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id
    group by s.slug order by s.slug$$,
  $$values ('empleos', 11), ('servicios', 17), ('vehiculos', 5)$$,
  'rubros por sección: Empleos 11, Servicios 17, Vehículos 5 e Inmuebles 0');

-- Atributo publico: solo Servicios lo usa; Empleos y Vehículos lo dejan vacío.
select is(
  (select count(*)::int from public.categoria c join public.seccion s on s.id = c.seccion_id
   where s.slug in ('empleos', 'vehiculos') and c.publico is not null),
  0, 'Empleos y Vehículos no usan el atributo publico');

-- Listas de valores de Empleos (en lista_item).
select results_eq(
  $$select clave, etiqueta from public.lista_item where lista = 'empleo_experiencia' order by orden$$,
  $$values ('sin_experiencia', 'Sin experiencia'), ('junior', 'Junior'), ('semi_senior', 'Semi Senior'), ('senior', 'Senior')$$,
  'Empleos, experiencia: Sin experiencia, Junior, Semi Senior, Senior');

select results_eq(
  $$select clave, etiqueta from public.lista_item where lista = 'empleo_jornada' order by orden$$,
  $$values ('completa', 'Completa'), ('parcial', 'Parcial')$$,
  'Empleos, jornada: completa, parcial');

select results_eq(
  $$select clave, etiqueta from public.lista_item where lista = 'empleo_regimen' order by orden$$,
  $$values ('dias_fijos', 'Días fijos'), ('rotativo_14x14', 'Rotativo 14x14'), ('rotativo_7x7', 'Rotativo 7x7'), ('otro', 'Otro')$$,
  'Empleos, régimen: días fijos, rotativo 14x14, rotativo 7x7, otro');

-- Fase 3 agrega `empleo_presencialidad` (08_avisos); las 3 listas de DA-06 siguen con sus 10 valores.
select is((select count(*)::int from public.lista_item where lista <> 'empleo_presencialidad'), 10,
  'solo hay las 3 listas de Empleos de DA-06 (10 valores)');

select * from finish();
rollback;
