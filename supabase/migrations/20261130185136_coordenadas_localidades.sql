-- Coordenadas de las 27 localidades (VM1-T25).
--
-- Fuente: Georef, datos abiertos de Argentina (https://apis.datos.gob.ar/georef/api).
-- Fecha de consulta: 2026-11-30. Recurso `localidades`, salvo `campo-grande`.
--
-- NOTA: `campo-grande` (Río Negro) es el CENTROIDE DEL MUNICIPIO (recurso `municipios`, id 620098):
-- no existe como localidad en Georef. Las demás son coordenadas de la localidad.
--
-- Ambigüedades de Georef ya resueltas por el fundador (no cambiar):
--   San Rafael, Cinco Saltos y General Roca: "Localidad simple" (no "Entidad").
--   Cipolletti: "Componente de localidad compuesta" (62042400).
--   Neuquén Capital = Georef "Neuquén" (58035070). Cutral Co = Georef "Cutral Có" (58035040).
--
-- Valores ya resueltos y redondeados a 6 decimales (columnas numeric(9,6)): sin llamadas externas
-- al ejecutarse. Idempotente: identifica cada localidad por (provincia, slug) y solo actualiza las
-- filas cuyas coordenadas difieren, así que reaplicarla no cambia nada. No toca otras columnas ni
-- otras filas (salvo `updated_at`, que mantiene el trigger set_updated_at en las filas actualizadas).
update public.localidad l
set lat = v.lat,
    lng = v.lng
from (values
  ('la-pampa', '25-de-mayo', -37.774908, -67.713540),  -- georef 42112020
  ('la-pampa', 'puelen', -37.344174, -67.619557),  -- georef 42112010
  ('mendoza', 'malargue', -35.468374, -69.584708),  -- georef 50077040
  ('mendoza', 'san-rafael', -34.612861, -68.330417),  -- georef 50105210
  ('neuquen', 'aguada-san-roque', -37.998675, -68.922909),  -- georef 58014005
  ('neuquen', 'anelo', -38.354256, -68.787543),  -- georef 58014010
  ('neuquen', 'barrancas', -36.821284, -69.915284),  -- georef 58091010
  ('neuquen', 'buta-ranquil', -37.051608, -69.877795),  -- georef 58091020
  ('neuquen', 'centenario', -38.830157, -68.121477),  -- georef 58035030
  ('neuquen', 'chos-malal', -37.374828, -70.276331),  -- georef 58042010
  ('neuquen', 'cutral-co', -38.937911, -69.229366),  -- georef 58035040
  ('neuquen', 'neuquen-capital', -38.951829, -68.059181),  -- georef 58035070
  ('neuquen', 'octavio-pico', -37.589626, -68.258276),  -- georef 58091030
  ('neuquen', 'plaza-huincul', -38.930124, -69.207778),  -- georef 58035090
  ('neuquen', 'plottier', -38.952355, -68.227147),  -- georef 58035100
  ('neuquen', 'rincon-de-los-sauces', -37.390179, -68.925188),  -- georef 58091040
  ('neuquen', 'san-patricio-del-chanar', -38.625876, -68.299895),  -- georef 58014020
  ('neuquen', 'senillosa', -39.010093, -68.425976),  -- georef 58035110
  ('neuquen', 'zapala', -38.902934, -70.064211),  -- georef 58112040
  ('rio-negro', 'allen', -38.979511, -67.828021),  -- georef 62042010
  ('rio-negro', 'barda-del-medio', -38.725635, -68.155895),  -- georef 62042030
  ('rio-negro', 'campo-grande', -38.687938, -68.179645),  -- georef 620098 (municipio, centroide)
  ('rio-negro', 'catriel', -37.875521, -67.794511),  -- georef 62042360
  ('rio-negro', 'cinco-saltos', -38.827561, -68.066168),  -- georef 62042390
  ('rio-negro', 'cipolletti', -38.938785, -67.995503),  -- georef 62042400
  ('rio-negro', 'contralmirante-cordero', -38.757742, -68.099668),  -- georef 62042410
  ('rio-negro', 'general-roca', -39.026820, -67.574836)  -- georef 62042450
) as v(provincia, slug, lat, lng)
join public.provincia p on p.slug = v.provincia
where l.provincia_id = p.id
  and l.slug = v.slug
  and (l.lat is distinct from v.lat::numeric(9, 6) or l.lng is distinct from v.lng::numeric(9, 6));
