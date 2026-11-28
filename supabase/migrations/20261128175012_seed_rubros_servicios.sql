-- Rubros de Servicios (PRD §8.10). `publico` es PROVISORIO y se ajusta desde el ABM de rubros.
-- Sin subrubros por ahora. No se cargan rubros de Empleos ni de "Para hogar y personas" (pendientes).
insert into public.categoria (seccion_id, slug, nombre, publico, orden)
select s.id, public.f_slug(v.nombre), v.nombre, v.publico::public.publico_destino, v.orden
from (values
  ('Mantenimiento industrial', 'empresas', 1),
  ('Transporte de personal',   'empresas', 2),
  ('Transporte de cargas',     'empresas', 3),
  ('Gastronomía y catering',   'ambos',    4),
  ('Seguridad',                'ambos',    5),
  ('Limpieza',                 'ambos',    6),
  ('Talleres',                 'ambos',    7),
  ('Alquiler de equipos',      'ambos',    8)
) as v(nombre, publico, orden)
cross join (select id from public.seccion where slug = 'servicios') s
on conflict (seccion_id, slug) do nothing;
