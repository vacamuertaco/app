-- Tipos de aviso (decisión aprobada): Simple $0/15 días; Destacado $18.000/30; Premium $45.000/30.
insert into public.tipo_aviso (codigo, nombre, precio_ars, duracion_dias, orden) values
  ('simple',    'Simple',        0, 15, 1),
  ('destacado', 'Destacado',  18000, 30, 2),
  ('premium',   'Premium',    45000, 30, 3)
on conflict (codigo) do nothing;
