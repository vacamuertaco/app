-- Taxonomía de DA-06 (decidida el 28/11/2026, docs/decisiones-complementarias §9).
-- Idempotente: cada fila se identifica por slug dentro de su sección (o lista) y solo se
-- inserta si falta. No edita migraciones ya aplicadas ni toca los rubros ya verificados de
-- Servicios (empresas y ambos). Sin subrubros.

-- 1) Empleos: rubros (sin atributo `publico`).
insert into public.categoria (seccion_id, slug, nombre, publico, orden)
select s.id, public.f_slug(v.nombre), v.nombre, null, v.orden
from (values
  ('Petróleo y gas',                       1),
  ('Construcción y obra civil',            2),
  ('Mantenimiento y servicios industriales', 3),
  ('Transporte y logística',               4),
  ('Gastronomía y hotelería',              5),
  ('Seguridad',                            6),
  ('Administración y oficina',             7),
  ('Salud',                                8),
  ('Comercio y ventas',                    9),
  ('Oficios',                             10),
  ('Educación',                           11)
) as v(nombre, orden)
cross join (select id from public.seccion where slug = 'empleos') s
on conflict (seccion_id, slug) do nothing;

-- 2) Vehículos: tipos (planos, sin subrubros).
insert into public.categoria (seccion_id, slug, nombre, publico, orden)
select s.id, public.f_slug(v.nombre), v.nombre, null, v.orden
from (values
  ('Camionetas y pick-ups', 1),
  ('Camiones',              2),
  ('Autos',                 3),
  ('SUV',                   4),
  ('Motos',                 5)
) as v(nombre, orden)
cross join (select id from public.seccion where slug = 'vehiculos') s
on conflict (seccion_id, slug) do nothing;

-- 3) Servicios: rubros del hogar (publico = hogar), a continuación de los 8 existentes.
insert into public.categoria (seccion_id, slug, nombre, publico, orden)
select s.id, public.f_slug(v.nombre), v.nombre, 'hogar'::public.publico_destino, v.orden
from (values
  ('Plomería',               9),
  ('Electricidad',          10),
  ('Gas',                   11),
  ('Albañilería',           12),
  ('Pintura',               13),
  ('Cuidado de personas',   14),
  ('Clases particulares',   15),
  ('Mudanzas y fletes',     16),
  ('Belleza y bienestar',   17)
) as v(nombre, orden)
cross join (select id from public.seccion where slug = 'servicios') s
on conflict (seccion_id, slug) do nothing;

-- 4) Empleos: listas de valores (en lista_item, la tabla genérica de listas).
insert into public.lista_item (lista, clave, etiqueta, orden) values
  ('empleo_experiencia', 'sin_experiencia', 'Sin experiencia', 1),
  ('empleo_experiencia', 'junior',          'Junior',          2),
  ('empleo_experiencia', 'semi_senior',     'Semi Senior',     3),
  ('empleo_experiencia', 'senior',          'Senior',          4),
  ('empleo_jornada',     'completa',        'Completa',        1),
  ('empleo_jornada',     'parcial',         'Parcial',         2),
  ('empleo_regimen',     'dias_fijos',      'Días fijos',      1),
  ('empleo_regimen',     'rotativo_14x14',  'Rotativo 14x14',  2),
  ('empleo_regimen',     'rotativo_7x7',    'Rotativo 7x7',    3),
  ('empleo_regimen',     'otro',            'Otro',            4)
on conflict (lista, clave) do nothing;
