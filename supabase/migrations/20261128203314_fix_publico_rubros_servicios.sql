-- DA-06 (decidida el 28/11/2026): atributo `publico` de los rubros de Servicios.
-- El seed original dejó "Alquiler de equipos" en `ambos`; debe ser `empresas`.
-- No edita la migración ya aplicada (seed_rubros_servicios): corrige con un UPDATE.
-- Idempotente: solo toca las filas cuyo valor difiere. Identifica por slug dentro de la sección.
update public.categoria c
set publico = v.publico::public.publico_destino
from (values
  ('mantenimiento-industrial', 'empresas'),
  ('transporte-de-personal',   'empresas'),
  ('transporte-de-cargas',     'empresas'),
  ('alquiler-de-equipos',      'empresas'),
  ('gastronomia-y-catering',   'ambos'),
  ('seguridad',                'ambos'),
  ('limpieza',                 'ambos'),
  ('talleres',                 'ambos')
) as v(slug, publico)
join public.seccion s on s.slug = 'servicios'
where c.seccion_id = s.id
  and c.slug = v.slug
  and c.publico is distinct from v.publico::public.publico_destino;
