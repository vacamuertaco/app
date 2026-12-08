-- «Qué buscamos» (atributo `requisitos` de Empleos) pasa a ser obligatorio al publicar
-- (decisión del fundador, Fase 3 PR C). Coincide con packages/validacion/src/empleos.ts.
-- Formato que lee packages/validacion/src/empleos.test.ts: una sentencia por atributo.
update public.seccion_campo
set obligatorio = true
where clave = 'requisitos'
  and seccion_id = (select id from public.seccion where slug = 'empleos');
