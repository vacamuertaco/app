-- SEMILLA DE NOTAS PARA STAGING. NUNCA EN PRODUCCIÓN.
--
-- Las 9 notas de ejemplo del diseño (Main, Notas y FichaNota.dc.html) para ver la Home, /notas/ y
-- la ficha con datos en staging hasta que exista el BackOffice de notas (Fase 7). Son textos de
-- ejemplo: la fuente «Medio de ejemplo» y sus enlaces a example.com no son reales.
--
-- No es una migración (no está en supabase/migrations: `supabase db push` no la aplica) y la base
-- local de desarrollo y CI no la carga (config.toml: db.seed desactivado).
--
-- Cómo aplicarla, solo en staging, en una misma sesión (SQL editor o psql):
--
--   set vm.entorno = 'staging';
--   \i supabase/semillas/staging_notas.sql      -- o pegar este archivo a continuación
--
-- Sin `vm.entorno = 'staging'` en la sesión, el bloque de abajo corta con un error y no se inserta
-- nada (todo va en una transacción). Es idempotente: las notas que ya existen (por slug) no se tocan.
-- La app las muestra en hasta 5 minutos (caché de notas) o al instante con un nuevo deploy.
--
-- Para sacarlas:
--   set vm.entorno = 'staging';
--   delete from public.nota where slug in ('cv-yacimiento', 'licencia-profesional', 'alquilar-anelo', 'pickup-usada', 'presupuesto-gasista', 'diagramas', 'entrevista-locacion', 'alquiler-cuadrillas', 'pickup-flota');

begin;

do $$
begin
  if coalesce(current_setting('vm.entorno', true), '') <> 'staging' then
    raise exception 'Semilla de notas solo para staging. Ejecutá antes, en la misma sesión: set vm.entorno = ''staging'';';
  end if;
end
$$;

insert into public.nota (
  slug, estado, titulo, bajada, cuerpo_html, seccion_id, localidad_id, fuente_nombre, fuente_url,
  destacada, orden_home, publicada_en, actualizado_en
)
select v.slug, 'publicada', v.titulo, v.bajada, v.cuerpo, s.id, l.id, v.fuente, v.url,
       v.destacada, v.orden, v.publicada, v.actualizada
from (values
  ('cv-yacimiento', 'Cómo armar tu CV para trabajar en yacimiento', 'Qué datos poner primero, cómo contar tus diagramas de trabajo y qué cursos conviene sumar.', '<p>Un CV para trabajar en yacimiento tiene que responder rápido tres preguntas: qué sabés hacer, dónde lo hiciste y si podés cumplir el diagrama. Poné eso en la primera mitad de la hoja.</p><h2>Lo primero que se lee</h2><p>Arriba de todo, tu puesto o tu oficio, la localidad donde vivís y si tenés disponibilidad para viajar o mudarte. Sumá un teléfono y un email que revises seguido.</p><h2>Experiencia y diagramas</h2><p>Para cada trabajo, contá qué hacías, con qué equipos y en qué diagrama. Si trabajaste en locación, aclaralo.</p><h2>Cursos y licencias</h2><p>Listá los cursos con el año en que los hiciste y si siguen vigentes. Si tenés licencia de conducir profesional, poné la categoría.</p>', 'empleos', 'Neuquén Capital', 'Redacción vacamuerta.co', null, true, 1, timestamptz '2026-11-18 09:00-03', timestamptz '2026-11-19 09:00-03'),
  ('licencia-profesional', 'Licencia de conducir profesional: qué revisar antes de postularte', 'Cómo saber qué categoría pide cada puesto de manejo y dónde consultar los requisitos oficiales.', '<p>Muchos avisos de chofer piden licencia profesional. Antes de postularte, revisá que la categoría que tenés sea la que pide el puesto.</p><h2>Dónde está el dato</h2><p>La categoría figura en tu licencia y el aviso la indica en Requisitos. Si no la indica, preguntalo desde el formulario de contacto.</p><h2>Requisitos oficiales</h2><p>Los requisitos para obtener o renovar cada categoría los define el organismo de tránsito de tu jurisdicción. Consultalos siempre en la fuente oficial.</p>', 'empleos', 'Neuquén Capital', 'Medio de ejemplo', 'https://www.example.com/nota-licencias', true, 2, timestamptz '2026-11-12 09:00-03', timestamptz '2026-11-16 09:00-03'),
  ('alquilar-anelo', 'Qué revisar antes de alquilar en Añelo', 'Contrato, depósito, servicios y distancias: una lista para no llevarte sorpresas al mudarte.', '<p>Antes de firmar, visitá el inmueble y pedí todo por escrito: precio, actualización, depósito y qué servicios están incluidos.</p><h2>El contrato</h2><p>Leé la duración, cómo se actualiza el precio y qué pasa si te tenés que ir antes. Si algo no está claro, consultalo antes de firmar.</p><h2>Servicios y distancias</h2><p>Preguntá si hay gas natural, cómo llega el agua y cuánto tardás hasta tu lugar de trabajo.</p><h2>Señas y depósitos</h2><p>No transfieras dinero antes de ver el inmueble y firmar. Si te lo piden, reportá el aviso.</p>', 'inmuebles', 'Añelo', 'Redacción vacamuerta.co', null, true, 3, timestamptz '2026-11-15 09:00-03', timestamptz '2026-11-15 09:00-03'),
  ('pickup-usada', 'Checklist para comprar una pick-up usada', 'Papeles, motor, tren delantero y equipamiento: qué mirar antes de señar.', '<p>Una pick-up usada para trabajo suele tener más kilómetros de ripio que de asfalto. Revisala con tiempo y, si podés, con un mecánico de confianza.</p><h2>Papeles</h2><p>Pedí el informe de dominio y comprobá que el número de motor y de chasis coincidan con la documentación.</p><h2>Mecánica</h2><p>Mirá el tren delantero, los amortiguadores y la caja. Probala en frío.</p>', 'vehiculos', 'Cipolletti', 'Redacción vacamuerta.co', null, false, null, timestamptz '2026-11-10 09:00-03', timestamptz '2026-11-10 09:00-03'),
  ('presupuesto-gasista', 'Cómo pedir presupuesto a un gasista matriculado', 'Qué contarle para que te pase un precio claro y qué tiene que figurar por escrito.', '<p>Cuanto más claro describas el trabajo, más preciso va a ser el presupuesto. Contá qué artefacto es, dónde está y si es urgente.</p><h2>Por escrito</h2><p>Pedí que el presupuesto diga qué incluye, cuánto tarda y si el material está incluido.</p><h2>Matrícula</h2><p>Para trabajos de gas, pedí la matrícula del gasista y verificala en el organismo que corresponda.</p>', 'servicios', 'Neuquén Capital', 'Redacción vacamuerta.co', null, false, null, timestamptz '2026-11-06 09:00-03', timestamptz '2026-11-08 09:00-03'),
  ('diagramas', 'Diagramas 14x14 y 7x7: cómo se organizan los turnos', 'Qué significa cada diagrama y qué preguntar antes de aceptar un puesto.', '<p>El diagrama indica cuántos días trabajás seguidos y cuántos descansás. Un 14x14 son catorce días de trabajo y catorce de descanso.</p><h2>Qué preguntar</h2><p>Preguntá si el traslado está incluido, dónde se duerme durante el turno y cómo se cuentan los días de viaje.</p>', 'empleos', 'Añelo', 'Medio de ejemplo', 'https://www.example.com/nota-diagramas', false, null, timestamptz '2026-11-03 09:00-03', timestamptz '2026-11-05 09:00-03'),
  ('entrevista-locacion', 'Cómo preparar una entrevista para un puesto en locación', 'Qué preguntas suelen hacer y qué conviene llevar resuelto.', '<p>Qué preguntas suelen hacer y qué conviene llevar resuelto.</p>', 'empleos', 'Neuquén Capital', 'Redacción vacamuerta.co', null, false, null, timestamptz '2026-10-30 09:00-03', timestamptz '2026-10-30 09:00-03'),
  ('alquiler-cuadrillas', 'Alquiler temporario para cuadrillas: qué pedir por escrito', 'Capacidad, ropa de cama, limpieza y cocheras.', '<p>Capacidad, ropa de cama, limpieza y cocheras.</p>', 'inmuebles', 'Rincón de los Sauces', 'Redacción vacamuerta.co', null, false, null, timestamptz '2026-10-27 09:00-03', timestamptz '2026-10-27 09:00-03'),
  ('pickup-flota', 'Qué equipamiento piden las empresas en una pick-up de flota', 'Una guía para saber qué preguntar antes de alquilar.', '<p>Una guía para saber qué preguntar antes de alquilar.</p>', 'vehiculos', 'Añelo', 'Redacción vacamuerta.co', null, false, null, timestamptz '2026-10-22 09:00-03', timestamptz '2026-10-22 09:00-03')
) as v(slug, titulo, bajada, cuerpo, seccion, localidad, fuente, url, destacada, orden, publicada, actualizada)
join public.seccion s on s.slug = v.seccion
left join public.localidad l on l.nombre = v.localidad
on conflict (slug) do nothing;

commit;
