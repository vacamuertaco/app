begin;
select plan(86);

-- Notas del BackOffice (T58): permisos, slug, fecha, orden en la Home, auditoría, listado y buckets.
-- Todo se revierte al final.
--   A = superadmin · B = anunciante común · C = moderador (sin acceso a notas) · D = superadmin inactivo

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a5000000-0000-0000-0000-0000000000a1', 'super-notas@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Ana Super","acepta_terminos":true}', now()),
  ('b5000000-0000-0000-0000-0000000000b1', 'comun-notas@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto Común","acepta_terminos":true}', now()),
  ('c5000000-0000-0000-0000-0000000000c1', 'mod-notas@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Carla Mod","acepta_terminos":true}', now()),
  ('d5000000-0000-0000-0000-0000000000d1', 'baja-notas@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Dani Baja","acepta_terminos":true}', now());
insert into privado.rol_bo (usuario_id, rol, activo) values
  ('a5000000-0000-0000-0000-0000000000a1', 'superadmin', true),
  ('c5000000-0000-0000-0000-0000000000c1', 'moderador', true),
  ('d5000000-0000-0000-0000-0000000000d1', 'superadmin', false);

create temp table ids (k text primary key, id bigint);
grant all on ids to public;

-- ---------------------------------------------------------------- estructura y permisos
select ok(not has_function_privilege('anon', 'public.bo_guardar_nota(uuid,bigint,jsonb)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_guardar_nota(uuid,bigint,jsonb)', 'execute')
          and not has_function_privilege('anon', 'public.bo_publicar_nota(uuid,bigint)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_publicar_nota(uuid,bigint)', 'execute')
          and not has_function_privilege('anon', 'public.bo_despublicar_nota(uuid,bigint)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_despublicar_nota(uuid,bigint)', 'execute')
          and not has_function_privilege('anon', 'public.bo_eliminar_nota(uuid,bigint)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_eliminar_nota(uuid,bigint)', 'execute')
          and not has_function_privilege('anon', 'public.bo_listar_notas(uuid,text,smallint,text,timestamptz,bigint,text,integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_listar_notas(uuid,text,smallint,text,timestamptz,bigint,text,integer)', 'execute'),
  'las funciones del BackOffice no las ejecuta ni anon ni authenticated');
select ok(has_function_privilege('service_role', 'public.bo_guardar_nota(uuid,bigint,jsonb)', 'execute')
          and has_function_privilege('service_role', 'public.bo_publicar_nota(uuid,bigint)', 'execute')
          and has_function_privilege('service_role', 'public.bo_despublicar_nota(uuid,bigint)', 'execute')
          and has_function_privilege('service_role', 'public.bo_eliminar_nota(uuid,bigint)', 'execute')
          and has_function_privilege('service_role', 'public.bo_listar_notas(uuid,text,smallint,text,timestamptz,bigint,text,integer)', 'execute'),
  'service_role ejecuta las cinco');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname like 'bo\_%nota%' and p.prosecdef
             and 'search_path=""' = any(p.proconfig)),
  5, 'las cinco son SECURITY DEFINER con search_path vacío');
select ok(not has_table_privilege('anon', 'public.nota', 'insert') and not has_table_privilege('anon', 'public.nota', 'update')
          and not has_table_privilege('anon', 'public.nota', 'delete')
          and not has_table_privilege('authenticated', 'public.nota', 'insert')
          and not has_table_privilege('authenticated', 'public.nota', 'update')
          and not has_table_privilege('authenticated', 'public.nota', 'delete'),
  'anon y authenticated siguen sin permisos de escritura en nota');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'nota' and cmd <> 'SELECT'),
  0, 'nota no tiene políticas de escritura');
select ok(exists (select 1 from pg_constraint where conname = 'nota_orden_home_uk' and conrelid = 'public.nota'::regclass and condeferrable and condeferred)
          and exists (select 1 from pg_constraint where conname = 'nota_orden_solo_destacada' and conrelid = 'public.nota'::regclass),
  'el orden de la Home es único (diferido) y solo lo tiene una destacada');
select is((select array_agg(public || '/' || file_size_limit::text || '/' || array_to_string(allowed_mime_types, ',') order by id)
           from storage.buckets where id in ('notas', 'notas-originales')),
  array['true/5242880/image/webp', 'false/5242880/image/jpeg,image/png'],
  'buckets: notas (público, WebP) y notas-originales (privado, JPG/PNG), hasta 5 MB');
select is((select count(*)::int from information_schema.columns
           where table_schema = 'public' and table_name = 'auditoria' and column_name ~ '(^|_)(ip|user_agent|agente)(_|$)'),
  0, 'la auditoría no tiene columnas de IP ni de agente');

select throws_ok($$ insert into public.nota (slug, titulo, imagen_meta) values ('meta-invalida', 'Meta inválida', '[1]'::jsonb) $$,
  '23514', null, 'imagen_meta tiene que ser un objeto');
select ok(not has_column_privilege('anon', 'public.nota', 'imagen_meta', 'select')
          and not has_column_privilege('anon', 'public.nota', 'primera_publicacion_en', 'select'),
  'anon no lee los datos internos de la imagen ni la primera publicación');

-- ---------------------------------------------------------------- quién puede escribir
select throws_ok($$ select public.bo_guardar_nota('b5000000-0000-0000-0000-0000000000b1', null, '{"titulo":"Hola nota larga"}') $$,
  '42501', 'nota_sin_permiso', 'un anunciante común no guarda notas');
select throws_ok($$ select public.bo_guardar_nota('c5000000-0000-0000-0000-0000000000c1', null, '{"titulo":"Hola nota larga"}') $$,
  '42501', 'nota_sin_permiso', 'un rol sin acceso a notas (moderador) no guarda');
select throws_ok($$ select public.bo_guardar_nota('d5000000-0000-0000-0000-0000000000d1', null, '{"titulo":"Hola nota larga"}') $$,
  '42501', 'nota_sin_permiso', 'un superadmin inactivo no guarda');
select throws_ok($$ select public.bo_guardar_nota(null, null, '{"titulo":"Hola nota larga"}') $$,
  '42501', 'nota_sin_permiso', 'sin actor no se guarda');
select throws_ok($$ select public.bo_eliminar_nota('b5000000-0000-0000-0000-0000000000b1', 1) $$,
  '42501', 'nota_sin_permiso', 'tampoco elimina');
select throws_ok($$ select * from public.bo_listar_notas('b5000000-0000-0000-0000-0000000000b1', null, null, null, null, null, 'despues', 20) $$,
  '42501', 'nota_sin_permiso', 'tampoco lista');
set local role authenticated;
select throws_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null, '{"titulo":"Hola nota larga"}') $$,
  '42501', null, 'ni el superadmin puede llamarla desde la API pública: hace falta la clave de servicio');
reset role;

-- ---------------------------------------------------------------- crear y slug
insert into ids select 'cuanto', (public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null,
  '{"titulo":"¿Cuánto cobra un operario petrolero en 2026?"}'::jsonb) ->> 'id')::bigint;
select is((select slug from public.nota where id = (select id from ids where k = 'cuanto')),
  'cuanto-cobra-un-operario-petrolero-en-2026', 'slug desde el título, sin tildes ni signos');
select is((select estado from public.nota where id = (select id from ids where k = 'cuanto')),
  'borrador', 'con solo el título se guarda como borrador');
insert into ids select 'cuanto2', (public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null,
  '{"titulo":"Cuánto cobra un operario petrolero en 2026"}'::jsonb) ->> 'id')::bigint;
select is((select slug from public.nota where id = (select id from ids where k = 'cuanto2')),
  'cuanto-cobra-un-operario-petrolero-en-2026-2', 'un título repetido suma -2');
select throws_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null, '{"titulo":"   "}') $$,
  '22023', 'nota_datos_invalidos', 'sin título no se guarda');
select throws_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', 999999, '{"titulo":"Existe esta nota?"}') $$,
  'P0002', 'nota_no_existe', 'editar una nota que no existe');
select throws_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null, '{"titulo":"Con orden sin lugar","destacada":true}') $$,
  '23514', 'nota_orden_requerido', 'destacada sin orden no se guarda');
select throws_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null, '{"titulo":"Con orden fuera de rango","destacada":true,"orden_home":6}') $$,
  '23514', 'nota_orden_invalido', 'el orden va de 1 a 5');
select throws_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null, '{"titulo":"Publicada sin lo necesario","estado":"publicada"}') $$,
  '23514', null, 'publicar sin bajada, cuerpo, tema ni fuente lo frena la base');

-- Cambiar el título de un borrador cambia el slug…
select lives_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'cuanto2'),
  '{"titulo":"Cuánto gana un técnico de perforación"}') $$, 'editar un borrador');
select is((select slug from public.nota where id = (select id from ids where k = 'cuanto2')),
  'cuanto-gana-un-tecnico-de-perforacion', '…mientras nunca se publicó');

-- ---------------------------------------------------------------- publicar, fecha y slug fijo
select lives_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'cuanto'),
  jsonb_build_object('titulo', 'Cuánto cobra un operario petrolero en 2026', 'estado', 'publicada',
    'bajada', 'Repasamos los salarios de convenio, adicionales y viandas para los puestos más pedidos.',
    'cuerpo_html', '<p>Los salarios del sector se rigen por el convenio colectivo.</p>',
    'seccion_id', (select id from public.seccion where slug = 'empleos'),
    'fuente_nombre', 'Sindicato de Petroleros Privados', 'fuente_url', 'https://example.com/convenio',
    'fecha', ((now() at time zone 'America/Argentina/Buenos_Aires')::date)::text)) $$, 'publicar con todo completo');
select is((select estado || '/' || (primera_publicacion_en is not null)::text from public.nota where id = (select id from ids where k = 'cuanto')),
  'publicada/true', 'queda publicada y se marca su primera publicación');
select is((select (publicada_en at time zone 'America/Argentina/Buenos_Aires')::time::text from public.nota where id = (select id from ids where k = 'cuanto')),
  '00:00:00', 'la fecha es un día de Argentina (medianoche en America/Argentina/Buenos_Aires)');
set local role anon;
select is((select count(*)::int from public.nota where id = (select id from ids where k = 'cuanto')), 1, 'con fecha de hoy se ve en el sitio');
reset role;

select lives_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'cuanto'),
  jsonb_build_object('titulo', 'Un título completamente distinto', 'estado', 'publicada',
    'bajada', 'Repasamos los salarios de convenio, adicionales y viandas para los puestos más pedidos.',
    'cuerpo_html', '<p>Los salarios del sector se rigen por el convenio colectivo.</p>',
    'seccion_id', (select id from public.seccion where slug = 'empleos'),
    'fuente_nombre', 'Sindicato de Petroleros Privados',
    'fecha', ((now() at time zone 'America/Argentina/Buenos_Aires')::date)::text)) $$, 'cambiar el título de una nota publicada');
select is((select slug from public.nota where id = (select id from ids where k = 'cuanto')),
  'cuanto-cobra-un-operario-petrolero-en-2026', 'el slug queda fijo desde la primera publicación');
select throws_ok($$ update public.nota set slug = 'otro-slug' where id = (select id from ids where k = 'cuanto') $$,
  '23514', 'nota_slug_fijo', 'ni por SQL directo se cambia el slug de una nota publicada');
-- Despublicar y volver a publicar no suelta el slug.
select lives_ok($$ select public.bo_despublicar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'cuanto')) $$, 'despublicar');
select lives_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'cuanto'),
  jsonb_build_object('titulo', 'Título nuevo después de despublicar', 'estado', 'borrador')) $$, 'editar el borrador que ya se publicó');
select is((select slug from public.nota where id = (select id from ids where k = 'cuanto')),
  'cuanto-cobra-un-operario-petrolero-en-2026', 'sigue fija aunque haya vuelto a borrador');

-- Fecha futura: queda publicada pero no se ve hasta ese día.
insert into ids select 'futura', (public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null,
  jsonb_build_object('titulo', 'Una nota programada para más adelante', 'estado', 'publicada',
    'bajada', 'Se publica sola el día elegido, en hora de Argentina.',
    'cuerpo_html', '<p>Texto de la nota programada.</p>',
    'seccion_id', (select id from public.seccion where slug = 'servicios'),
    'fuente_nombre', 'Redacción',
    'fecha', ((now() at time zone 'America/Argentina/Buenos_Aires')::date + 10)::text)) ->> 'id')::bigint;
set local role anon;
select is((select count(*)::int from public.nota where id = (select id from ids where k = 'futura')), 0, 'una fecha futura no se ve todavía');
reset role;
update public.nota set publicada_en = now() - interval '1 minute' where id = (select id from ids where k = 'futura');
set local role anon;
select is((select count(*)::int from public.nota where id = (select id from ids where k = 'futura')), 1, 'al cumplirse la fecha se ve sola, sin ningún otro paso');
reset role;

-- Misma fecha al editar: se conserva la hora con la que se publicó.
update public.nota set publicada_en = ((now() at time zone 'America/Argentina/Buenos_Aires')::date)::timestamp at time zone 'America/Argentina/Buenos_Aires' + interval '9 hours 30 minutes'
  where id = (select id from ids where k = 'futura');
select lives_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'futura'),
  jsonb_build_object('titulo', 'Una nota programada para más adelante', 'estado', 'publicada',
    'bajada', 'Se publica sola el día elegido, en hora de Argentina.',
    'cuerpo_html', '<p>Texto de la nota programada.</p>',
    'seccion_id', (select id from public.seccion where slug = 'servicios'),
    'fuente_nombre', 'Redacción',
    'fecha', ((now() at time zone 'America/Argentina/Buenos_Aires')::date)::text)) $$, 'guardar sin cambiar el día');
select is((select (publicada_en at time zone 'America/Argentina/Buenos_Aires')::time::text from public.nota where id = (select id from ids where k = 'futura')),
  '09:30:00', 'si el día no cambió, no se pisa la hora');

-- ---------------------------------------------------------------- publicar y despublicar desde el listado
insert into ids select 'borr', (public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null,
  jsonb_build_object('titulo', 'Guía para proveedores nuevos', 'bajada', 'Una guía corta para proveedores que recién empiezan.',
    'cuerpo_html', '<p>Cuerpo</p>', 'seccion_id', (select id from public.seccion where slug = 'servicios'))) ->> 'id')::bigint;
select throws_ok($$ select public.bo_publicar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'borr')) $$,
  '23514', null, 'publicar desde el listado sin fuente falla y no cambia nada');
select is((select estado from public.nota where id = (select id from ids where k = 'borr')), 'borrador', 'sigue en borrador');
update public.nota set fuente_nombre = 'Cámara de empresas' where id = (select id from ids where k = 'borr');
select is((public.bo_publicar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'borr')) ->> 'cambio')::boolean, true,
  'con la fuente se publica');
select is((public.bo_publicar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'borr')) ->> 'cambio')::boolean, false,
  'publicar dos veces no hace nada la segunda');

-- ---------------------------------------------------------------- orden en la Home
-- Armo cinco notas destacadas del 1 al 5 y muevo piezas.
create function pg_temp.destacada(p_k text, p_orden int) returns void language plpgsql as $f$
begin
  insert into ids select p_k, (public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', null,
    jsonb_build_object('titulo', 'Destacada ' || p_k, 'estado', 'publicada', 'bajada', 'Bajada de la nota destacada de prueba.',
      'cuerpo_html', '<p>Cuerpo</p>', 'seccion_id', (select id from public.seccion where slug = 'empleos'),
      'fuente_nombre', 'Redacción', 'destacada', true, 'orden_home', p_orden,
      'fecha', ((now() at time zone 'America/Argentina/Buenos_Aires')::date)::text)) ->> 'id')::bigint;
end $f$;
create function pg_temp.orden() returns text language sql as $f$
  select coalesce(string_agg(replace(titulo, 'Destacada ', '') || '=' || orden_home, ' ' order by orden_home), '')
  from public.nota where orden_home is not null
$f$;

select pg_temp.destacada('n1', 1);
select pg_temp.destacada('n2', 2);
select pg_temp.destacada('n3', 3);
select is(pg_temp.orden(), 'n1=1 n2=2 n3=3', 'tres destacadas en los lugares libres');
select pg_temp.destacada('n4', 1);
select is(pg_temp.orden(), 'n4=1 n1=2 n2=3 n3=4', 'si el lugar está ocupado, se corren las demás');
select pg_temp.destacada('n5', 5);
select is(pg_temp.orden(), 'n4=1 n1=2 n2=3 n3=4 n5=5', 'un lugar libre no mueve a nadie');
select pg_temp.destacada('n6', 2);
select is(pg_temp.orden(), 'n4=1 n6=2 n1=3 n2=4 n3=5', 'con los cinco ocupados, la que estaba en el 5 deja de ser destacada');
select is((select destacada || '/' || coalesce(orden_home::text, '-') from public.nota where id = (select id from ids where k = 'n5')),
  'false/-', 'la que salió de la Home queda sin orden');
select is((select e ->> 'id' from public.auditoria a, jsonb_array_elements(a.meta -> 'desplazadas') e
             where a.entidad = 'nota' and a.accion = 'nota_crear' and a.entidad_id = (select id::text from ids where k = 'n6')
               and e -> 'a' = 'null'::jsonb),
  (select id::text from ids where k = 'n5'), 'el desplazamiento queda en la auditoría de la nota que se colocó');

-- Mover una que ya estaba: libera su lugar y corre solo hasta el primer hueco.
select lives_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'n3'),
  jsonb_build_object('titulo', 'Destacada n3', 'estado', 'publicada', 'bajada', 'Bajada de la nota destacada de prueba.',
    'cuerpo_html', '<p>Cuerpo</p>', 'seccion_id', (select id from public.seccion where slug = 'empleos'),
    'fuente_nombre', 'Redacción', 'destacada', true, 'orden_home', 1,
    'fecha', ((now() at time zone 'America/Argentina/Buenos_Aires')::date)::text)) $$, 'mover n3 del 5 al 1');
select is(pg_temp.orden(), 'n3=1 n4=2 n6=3 n1=4 n2=5', 'se corren todas hasta el lugar que dejó libre');
-- Quedarse en el mismo lugar no cambia nada.
select lives_ok($$ select public.bo_guardar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'n3'),
  jsonb_build_object('titulo', 'Destacada n3', 'estado', 'publicada', 'bajada', 'Bajada de la nota destacada de prueba.',
    'cuerpo_html', '<p>Cuerpo</p>', 'seccion_id', (select id from public.seccion where slug = 'empleos'),
    'fuente_nombre', 'Redacción', 'destacada', true, 'orden_home', 1,
    'fecha', ((now() at time zone 'America/Argentina/Buenos_Aires')::date)::text)) $$, 'guardar n3 en el mismo lugar');
select is(pg_temp.orden(), 'n3=1 n4=2 n6=3 n1=4 n2=5', 'no hay cambios');

-- La base impide dos notas en el mismo lugar aunque se escriba a mano.
set constraints nota_orden_home_uk immediate;
select throws_ok($$ update public.nota set orden_home = 1 where id = (select id from ids where k = 'n4') $$,
  '23505', null, 'dos notas en el mismo lugar: la restricción única lo impide');
set constraints nota_orden_home_uk deferred;
select throws_ok($$ update public.nota set orden_home = 2, destacada = false where id = (select id from ids where k = 'cuanto2') $$,
  '23514', null, 'un orden sin ser destacada no es válido');

-- «Actualizada» no cambia cuando una nota solo se corre de lugar.
set constraints all immediate;
alter table public.nota disable trigger nota_actualizado_en;
update public.nota set actualizado_en = timestamptz '2026-01-01 12:00+00';
alter table public.nota enable trigger nota_actualizado_en;
set constraints all deferred;
select pg_temp.destacada('n7', 3);
select is((select count(*)::int from public.nota where actualizado_en = timestamptz '2026-01-01 12:00+00' and orden_home is not null),
  4, 'las notas que se corrieron conservan su fecha «Actualizada» (la que se guardó es la nueva)');
select is((select count(*)::int from public.nota where id = (select id from ids where k = 'n7') and actualizado_en > timestamptz '2026-01-01'),
  1, 'la nota que se guarda sí actualiza la suya');

-- Despublicar libera el lugar.
select is((public.bo_despublicar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'n7')) ->> 'estado'), 'borrador', 'despublicar vuelve a borrador');
select is((select destacada || '/' || coalesce(orden_home::text, '-') from public.nota where id = (select id from ids where k = 'n7')),
  'false/-', 'y deja de ser destacada');

-- ---------------------------------------------------------------- listado
update public.nota set actualizado_en = timestamptz '2026-01-01 12:00+00' where actualizado_en > timestamptz '2026-01-01 12:00+00';
-- Fechas distintas para tener un orden estable: n1 = más vieja … n6 = más nueva.
set constraints all immediate;
alter table public.nota disable trigger nota_actualizado_en;
update public.nota set actualizado_en = timestamptz '2026-02-01 00:00+00' + (id % 1000) * interval '1 hour';
alter table public.nota enable trigger nota_actualizado_en;
set constraints all deferred;

select is((select count(*)::int from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', null, null, null, null, null, 'despues', 100)),
  (select count(*)::int from public.nota), 'sin filtros lista todas, borradores incluidos');
select is((select count(*)::int from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', 'borrador', null, null, null, null, 'despues', 100)),
  (select count(*)::int from public.nota where estado = 'borrador'), 'filtra por estado');
select is((select count(*)::int from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', null,
  (select id from public.seccion where slug = 'servicios'), null, null, null, 'despues', 100)),
  (select count(*)::int from public.nota where seccion_id = (select id from public.seccion where slug = 'servicios')), 'filtra por tema');
select is((select string_agg(slug, ',') from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', null, null, 'TITULO NUEVO despues', null, null, 'despues', 100)),
  'cuanto-cobra-un-operario-petrolero-en-2026', 'la búsqueda por título ignora tildes y mayúsculas');
select is((select count(*)::int from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', null, null, '%', null, null, 'despues', 100)),
  0, 'los comodines de la búsqueda se toman literales');
select throws_ok($$ select * from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', 'eliminada', null, null, null, null, 'despues', 10) $$,
  '22023', 'nota_filtro_invalido', 'un estado desconocido se rechaza');

create temp table pag1 as select * from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', null, null, null, null, null, 'despues', 3);
select is((select count(*)::int || '/' || max(antes) from pag1), '3/0', 'primera página: 3 filas, ninguna antes');
select is((select max(total) from pag1), (select count(*) from public.nota), 'trae el total con los filtros');
create temp table pag2 as select * from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', null, null, null,
  (select actualizado_en from pag1 order by actualizado_en, id limit 1), (select id from pag1 order by actualizado_en, id limit 1), 'despues', 3);
select is((select count(*)::int || '/' || max(antes) from pag2), '3/3', 'segunda página: siguientes 3, con 3 antes');
select is((select count(*)::int from pag1 p join pag2 q using (id)), 0, 'las páginas no se repiten');
select ok((select min(actualizado_en) from pag1) >= (select max(actualizado_en) from pag2), 'la segunda es más vieja que la primera');
select is((select string_agg(id::text, ',' order by actualizado_en desc, id desc) from public.bo_listar_notas('a5000000-0000-0000-0000-0000000000a1', null, null, null,
  (select actualizado_en from pag2 order by actualizado_en desc, id desc limit 1), (select id from pag2 order by actualizado_en desc, id desc limit 1), 'antes', 3)),
  (select string_agg(id::text, ',' order by actualizado_en desc, id desc) from pag1), 'hacia atrás vuelve a la página anterior');

-- ---------------------------------------------------------------- eliminar y auditoría
update public.nota set imagen_url = 'https://x.supabase.co/storage/v1/object/public/notas/abc.webp', imagen_alt = 'Foto de prueba'
  where id = (select id from ids where k = 'borr');
select is((public.bo_eliminar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'borr')) ->> 'imagen_url'),
  'https://x.supabase.co/storage/v1/object/public/notas/abc.webp', 'eliminar devuelve la imagen para borrarla del Storage');
select is((select count(*)::int from public.nota where id = (select id from ids where k = 'borr')), 0, 'la nota ya no existe');
select throws_ok($$ select public.bo_eliminar_nota('a5000000-0000-0000-0000-0000000000a1', (select id from ids where k = 'borr')) $$,
  'P0002', 'nota_no_existe', 'eliminar dos veces falla');
select is((select string_agg(distinct accion, ',' order by accion) from public.auditoria where entidad = 'nota'),
  'nota_crear,nota_despublicar,nota_editar,nota_eliminar,nota_publicar', 'la auditoría registra crear, editar, publicar, despublicar y eliminar');
select is((select count(*)::int from public.auditoria where entidad = 'nota' and actor_id is distinct from 'a5000000-0000-0000-0000-0000000000a1'),
  0, 'cada registro lleva quién lo hizo');
select is((select count(*)::int from public.auditoria where entidad = 'nota' and actor_rol is distinct from 'superadmin'), 0, 'y con qué rol');
select is((select count(*)::int from public.auditoria where entidad = 'nota' and (meta ?| array['ip', 'user_agent', 'agente'])), 0,
  'sin IP ni user agent');
select is((select count(*)::int from public.auditoria where entidad = 'nota' and (antes ? 'cuerpo_html' or despues ? 'cuerpo_html')), 0,
  'la auditoría no copia el cuerpo de la nota');
select is((select meta -> 'campos' from public.auditoria where entidad = 'nota' and accion = 'nota_editar'
             and entidad_id = (select id::text from ids where k = 'cuanto2')),
  '["slug", "titulo"]'::jsonb, 'editar registra los nombres de los campos que cambiaron');
select is((select count(*)::int from public.auditoria where entidad = 'nota' and accion = 'nota_eliminar' and entidad_id = (select id::text from ids where k = 'borr')
             and antes ->> 'titulo' = 'Guía para proveedores nuevos'), 1, 'eliminar guarda cómo era la nota');

-- Imagen: https siempre; http solo con el Supabase local (127.0.0.1 o localhost).
select lives_ok($$update public.nota set imagen_url = 'http://127.0.0.1:54321/storage/v1/object/public/notas/abc.webp' where id = (select id from ids where k = 'cuanto2')$$,
  'la URL pública del Storage local (http en 127.0.0.1) es válida');
select throws_ok($$update public.nota set imagen_url = 'http://ejemplo.com/a.webp' where id = (select id from ids where k = 'cuanto2')$$,
  '23514', null, 'http en un host remoto se rechaza');
select throws_ok($$update public.nota set imagen_url = 'ftp://x/a.webp' where id = (select id from ids where k = 'cuanto2')$$,
  '23514', null, 'otro esquema se rechaza');

select * from finish();
rollback;
