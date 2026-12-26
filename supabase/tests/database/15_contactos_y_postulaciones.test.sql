begin;
select plan(88);

-- T61 + T62: consultas y postulaciones. RLS (IDOR entre anunciantes), alta solo por contacto_crear(),
-- unicidad de la postulación, repetidos, aviso no activo, CV y respuestas, cola de emails sin datos
-- personales y bucket privado de CV. Todo se revierte al final.
--   A = anunciante dueño de los avisos · B = otro anunciante

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a5000000-0000-0000-0000-0000000000a1', 'anunciante-a-contactos@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Ana Anunciante","acepta_terminos":true}', now()),
  ('b5000000-0000-0000-0000-0000000000b1', 'anunciante-b-contactos@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto Otro","acepta_terminos":true}', now());

create function public._t_aviso(p_titulo text) returns bigint language sql as $$
  insert into public.aviso (seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                            nombre_anunciante, contacto_email, atributos)
  select s.id,
         (select c.id from public.categoria c where c.seccion_id = s.id and c.slug = 'petroleo-y-gas'),
         p_titulo,
         '<p>Buscamos una persona con experiencia para sumarse al equipo de ' || p_titulo || '.</p>',
         (select l.id from public.localidad l where l.slug = 'anelo' limit 1),
         'Petro Servicios SA', 'rrhh@petro.com.ar',
         '{"experiencia":"junior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia comprobable"]}'::jsonb
  from public.seccion s where s.slug = 'empleos'
  returning id
$$;
grant execute on function public._t_aviso(text) to authenticated;
-- Alta como la hace el servidor, con un tope de confirmaciones que no se alcanza en las pruebas comunes.
create function public._t_crear(p_aviso bigint, p_medio text, p_nombre text, p_email text, p_tel text, p_msj text,
                                p_huella text, p_resp jsonb, p_cv text, p_cvn text, p_cvb integer)
returns table (resultado text, contacto_id bigint, confirmacion boolean) language sql as $$
  select * from public.contacto_crear(p_aviso, p_medio, p_nombre, p_email, p_tel, p_msj, p_huella, p_resp, p_cv, p_cvn, p_cvb, 1000, 86400)
$$;
grant execute on function public._t_crear(bigint, text, text, text, text, text, text, jsonb, text, text, integer) to public;
create temp table ids (k text primary key, id bigint);
grant all on ids to public;
create temp table res (k text primary key, r text, id bigint);
grant all on res to public;
create temp table leidos (msg_id bigint, intentos integer, tipo text, datos jsonb);
grant all on leidos to public;

update public.configuracion set limite_avisos_diarios = null;

-- ---------------------------------------------------------------- avisos de prueba
set local role authenticated;
set local request.jwt.claims = '{"sub":"a5000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
do $$ begin
  insert into ids select 'e1', public._t_aviso('Soldador calificado');      -- sin CV ni preguntas
  insert into ids select 'e2', public._t_aviso('Operador de perforación');  -- con CV y 2 preguntas
  insert into ids select 'e3', public._t_aviso('Chofer de camión');         -- se pausa
  insert into ids select 'e4', public._t_aviso('Electricista industrial');  -- redirige a la web
  insert into ids select 'e5', public._t_aviso('Administrativo de obra');   -- vence
end $$;
update public.aviso set pedir_cv = true where id = (select id from ids where k = 'e2');
insert into public.aviso_pregunta (aviso_id, orden, texto) values
  ((select id from ids where k = 'e2'), 1, '¿Tenés carnet profesional?'),
  ((select id from ids where k = 'e2'), 2, '¿Podés trabajar en diagrama 14x14?');
update public.aviso set redireccion_url = 'https://empresa.example.com/trabajo', recibir_email = false
  where id = (select id from ids where k = 'e4');
update public.aviso set estado = 'activa' where id in (select id from ids);
update public.aviso set estado = 'pausada' where id = (select id from ids where k = 'e3');
reset role;
set local request.jwt.claims = '{"sub":"b5000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
set local role authenticated;
do $$ begin insert into ids select 'eb', public._t_aviso('Técnico en seguridad'); end $$;
update public.aviso set estado = 'activa' where id = (select id from ids where k = 'eb');
reset role;
insert into public.aviso_pregunta (aviso_id, orden, texto) values ((select id from ids where k = 'eb'), 1, '¿Otra pregunta de otro aviso?');

-- Un aviso de otra sección (consulta) y uno vencido: se arman sin triggers, solo para la prueba.
set local session_replication_role = replica;
insert into public.aviso (anunciante_id, seccion_id, estado, titulo, publicado_en, contacto_email, nombre_anunciante)
select 'a5000000-0000-0000-0000-0000000000a1', s.id, 'activa', 'Plomero matriculado', now(), 'plomero@example.com', 'Plomería Añelo'
from public.seccion s where s.slug = 'servicios';
update public.aviso set publicado_en = now() - interval '200 days', vence_en = now() - interval '1 day'
  where id = (select id from ids where k = 'e5');
set local session_replication_role = origin;
insert into ids select 'sv', id from public.aviso where titulo = 'Plomero matriculado';

-- ---------------------------------------------------------------- estructura y permisos
select ok((select relrowsecurity from pg_class where oid = 'public.contacto'::regclass)
          and (select relrowsecurity from pg_class where oid = 'public.contacto_respuesta'::regclass),
  'RLS activa en contacto y contacto_respuesta');
select ok(not has_table_privilege('anon', 'public.contacto', 'select')
          and not has_table_privilege('anon', 'public.contacto', 'insert')
          and not has_table_privilege('anon', 'public.contacto_respuesta', 'select')
          and not has_table_privilege('anon', 'public.contacto_respuesta', 'insert'),
  'anon no lee ni escribe contactos ni respuestas');
select ok(not has_table_privilege('authenticated', 'public.contacto', 'insert')
          and not has_table_privilege('authenticated', 'public.contacto', 'update')
          and not has_table_privilege('authenticated', 'public.contacto', 'delete')
          and not has_table_privilege('authenticated', 'public.contacto_respuesta', 'insert')
          and not has_table_privilege('authenticated', 'public.contacto_respuesta', 'update')
          and not has_table_privilege('authenticated', 'public.contacto_respuesta', 'delete'),
  'authenticated no escribe contactos ni respuestas: el alta es solo por contacto_crear()');
select ok(not has_column_privilege('authenticated', 'public.contacto', 'cv_ruta', 'select')
          and not has_column_privilege('authenticated', 'public.contacto', 'huella_mensaje', 'select')
          and has_column_privilege('authenticated', 'public.contacto', 'nombre', 'select'),
  'el anunciante no puede leer la ruta del CV ni la huella: el CV se baja solo con URL firmada');
select ok(not has_function_privilege('anon', 'public.contacto_crear(bigint,text,text,text,text,text,text,jsonb,text,text,integer,integer,integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.contacto_crear(bigint,text,text,text,text,text,text,jsonb,text,text,integer,integer,integer)', 'execute')
          and has_function_privilege('service_role', 'public.contacto_crear(bigint,text,text,text,text,text,text,jsonb,text,text,integer,integer,integer)', 'execute'),
  'contacto_crear la ejecuta solo service_role (el servidor)');
select ok(not has_function_privilege('anon', 'public.contacto_cv_ruta(bigint)', 'execute')
          and has_function_privilege('authenticated', 'public.contacto_cv_ruta(bigint)', 'execute'),
  'contacto_cv_ruta: anon no, el anunciante sí (y solo devuelve lo suyo)');
select ok((select prosecdef and 'search_path=""' = any(proconfig) from pg_proc
           where oid = 'public.contacto_crear(bigint,text,text,text,text,text,text,jsonb,text,text,integer,integer,integer)'::regprocedure),
  'contacto_crear es SECURITY DEFINER con search_path vacío');
select ok(exists (select 1 from pg_indexes where tablename = 'contacto' and indexname = 'contacto_dueno_idx')
          and exists (select 1 from pg_indexes where tablename = 'contacto' and indexname = 'contacto_creado_idx')
          and exists (select 1 from pg_indexes where tablename = 'contacto' and indexname = 'contacto_postulacion_unica'),
  'índices: por dueño y fecha, por fecha (retención) y unicidad de la postulación');
select is((select column_default from information_schema.columns
           where table_schema = 'public' and table_name = 'contacto' and column_name = 'creado_en'),
  'now()', 'creado_en (campo de retención de T65) se pone solo');

-- ---------------------------------------------------------------- bucket privado de CV
select ok((select not public and file_size_limit = 5242880 from storage.buckets where id = 'cv'),
  'el bucket cv es privado y de 5 MiB');
select is((select array_agg(m order by m) from storage.buckets b, unnest(b.allowed_mime_types) m where b.id = 'cv'),
  array['application/msword', 'application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  'el bucket cv admite solo PDF, DOC y DOCX');
select is((select count(*)::int from pg_policies
           where schemaname = 'storage' and tablename = 'objects'
             and (coalesce(qual, '') like '%''cv''%' or coalesce(with_check, '') like '%''cv''%')),
  0, 'storage.objects no tiene ninguna política para el bucket cv');
insert into storage.objects (bucket_id, name) values ('cv', 'pendientes/prueba.pdf'), ('cv', '1/prueba.pdf');
set local role anon;
select is((select count(*)::int from storage.objects where bucket_id = 'cv'), 0, 'anon no ve ningún CV');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('cv', 'pendientes/anon.pdf')$$,
  '42501', null, 'anon no sube al bucket cv');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a5000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from storage.objects where bucket_id = 'cv'), 0, 'ni el dueño de un aviso ve los CV con su sesión');
select throws_ok($$insert into storage.objects (bucket_id, name) values ('cv', 'pendientes/yo.pdf')$$,
  '42501', null, 'ni un anunciante sube al bucket cv con su sesión');
reset role;

-- ---------------------------------------------------------------- altas (service_role = el servidor)
set local role service_role;
-- Consulta (Servicios)
insert into res select 'q1', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'sv'), 'formulario', 'Lucas Ferreyra', 'Lucas@Example.com', null, 'Necesito un presupuesto.', 'h1', '[]'::jsonb, null, null, null);
insert into res select 'q1b', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'sv'), 'formulario', 'Lucas Ferreyra', 'lucas@example.com', '2995550101', 'Necesito un presupuesto.', 'h1', '[]'::jsonb, null, null, null);
insert into res select 'q2', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'sv'), 'formulario', 'Lucas Ferreyra', 'lucas@example.com', null, 'Otra consulta distinta.', 'h2', '[]'::jsonb, null, null, null);
insert into res select 'q3', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'sv'), 'formulario', 'Lucas', 'lucas@example.com', null, 'x', 'h3',
  '[{"pregunta_id":1,"respuesta":true}]'::jsonb, null, null, null);
insert into res select 'q4', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e1'), 'formulario', 'Lucas', 'lucas@example.com', null, 'x', 'h4', '[]'::jsonb, null, null, null);
insert into res select 'q5', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'sv'), 'formulario', 'Lucas', 'lucas@example.com', '12', 'x', 'h5', '[]'::jsonb, null, null, null);
-- Postulación sin CV ni preguntas
insert into res select 'p1', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Mara Gómez', 'Mara@Example.com', '2995550102', 'Hola.', 'm1', '[]'::jsonb, null, null, null);
insert into res select 'p1b', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Mara Gómez', 'mara@example.com', '2995550102', 'Otro texto.', 'm2', '[]'::jsonb, null, null, null);
insert into res select 'p1c', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Mara Gómez', 'otra@example.com', null, null, 'm3', '[]'::jsonb, null, null, null);
insert into res select 'p1d', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Mara Gómez', 'cv@example.com', '2995550102', null, 'm4', '[]'::jsonb,
  (select id::text from ids where k = 'e1') || '/' || repeat('a', 32) || '.pdf', 'cv.pdf', 1000);
insert into res select 'p2', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'eb'), 'postulacion', 'Mara Gómez', 'mara@example.com', '2995550102', null, 'm5',
  jsonb_build_array(jsonb_build_object(
    'pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'eb') limit 1), 'respuesta', true)),
  null, null, null);
-- Postulación con CV y preguntas (e2)
insert into res select 'c0', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550103', 'Mensaje.', 'l0', '[]'::jsonb,
  (select id::text from ids where k = 'e2') || '/' || repeat('b', 32) || '.pdf', 'cv.pdf', 2000);
insert into res select 'c1', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550103', 'Mensaje.', 'l1',
  jsonb_build_array(
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 1), 'respuesta', true),
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 1), 'respuesta', false)),
  (select id::text from ids where k = 'e2') || '/' || repeat('b', 32) || '.pdf', 'cv.pdf', 2000);
insert into res select 'c2', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550103', 'Mensaje.', 'l2',
  jsonb_build_array(
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 1), 'respuesta', true),
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'eb') limit 1), 'respuesta', true)),
  (select id::text from ids where k = 'e2') || '/' || repeat('b', 32) || '.pdf', 'cv.pdf', 2000);
insert into res select 'c3', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550103', 'Mensaje.', 'l3',
  jsonb_build_array(
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 1), 'respuesta', 'sí'),
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 2), 'respuesta', true)),
  (select id::text from ids where k = 'e2') || '/' || repeat('b', 32) || '.pdf', 'cv.pdf', 2000);
insert into res select 'c4', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550103', 'Mensaje.', 'l4',
  jsonb_build_array(
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 1), 'respuesta', true)),
  (select id::text from ids where k = 'e2') || '/' || repeat('b', 32) || '.pdf', 'cv.pdf', 2000);
insert into res select 'c5', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550103', 'Mensaje.', 'l5',
  jsonb_build_array(
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 1), 'respuesta', true),
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 2), 'respuesta', false)),
  (select id from ids where k = 'eb')::text || '/' || repeat('b', 32) || '.pdf', 'cv.pdf', 2000);
insert into res select 'c6', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550103', 'Mensaje.', 'l6',
  jsonb_build_array(
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 1), 'respuesta', true),
    jsonb_build_object('pregunta_id', (select id from public.aviso_pregunta where aviso_id = (select id from ids where k = 'e2') and orden = 2), 'respuesta', false)),
  (select id::text from ids where k = 'e2') || '/' || repeat('b', 32) || '.pdf', 'cv.pdf', 2000);
-- No activos, redirección y sección equivocada
insert into res select 'n1', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e3'), 'postulacion', 'Mara', 'nueva@example.com', '2995550102', null, 'n1', '[]'::jsonb, null, null, null);
insert into res select 'n2', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e5'), 'postulacion', 'Mara', 'nueva@example.com', '2995550102', null, 'n2', '[]'::jsonb, null, null, null);
insert into res select 'n3', resultado, contacto_id from public._t_crear(
  999999999, 'postulacion', 'Mara', 'nueva@example.com', '2995550102', null, 'n3', '[]'::jsonb, null, null, null);
insert into res select 'n4', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e4'), 'postulacion', 'Mara', 'nueva@example.com', '2995550102', null, 'n4', '[]'::jsonb, null, null, null);
insert into res select 'n5', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'sv'), 'postulacion', 'Mara', 'nueva@example.com', '2995550102', null, 'n5', '[]'::jsonb, null, null, null);
insert into res select 'n6', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e1'), 'whatsapp', 'Mara', 'nueva@example.com', '2995550102', null, 'n6', '[]'::jsonb, null, null, null);
reset role;

select is((select r from res where k = 'q1'), 'ok', 'consulta: se guarda');
select is((select email from public.contacto where id = (select id from res where k = 'q1')), 'lucas@example.com',
  'el correo se guarda en minúsculas');
select is((select r from res where k = 'q1b'), 'duplicado', 'el mismo envío repetido (aviso, correo y mensaje) no se guarda dos veces');
select is((select r from res where k = 'q2'), 'ok', 'otra consulta distinta de la misma persona sí se guarda');
select is((select r from res where k = 'q3'), 'respuestas', 'la consulta no lleva preguntas');
select is((select r from res where k = 'q4'), 'medio_invalido', 'una consulta a un empleo no corresponde (se postula)');
select is((select r from res where k = 'q5'), 'datos', 'un teléfono con menos de 8 dígitos no entra');
select is((select r from res where k = 'p1'), 'ok', 'postulación sin CV ni preguntas: se guarda');
select is((select r from res where k = 'p1b'), 'duplicado', 'una persona (correo, sin importar mayúsculas) se postula una sola vez por aviso');
select is((select r from res where k = 'p1c'), 'datos', 'la postulación exige teléfono');
select is((select r from res where k = 'p1d'), 'cv_no_pedido', 'el aviso no pide CV: no se acepta uno');
select is((select r from res where k = 'p2'), 'ok', 'la misma persona sí puede postularse a otro aviso');
select is((select r from res where k = 'c0'), 'respuestas', 'faltan las respuestas a las preguntas del aviso');
select is((select r from res where k = 'c1'), 'respuestas', 'una pregunta repetida y otra sin responder no pasa');
select is((select r from res where k = 'c2'), 'respuestas', 'una pregunta de otro aviso no pasa');
select is((select r from res where k = 'c3'), 'respuestas', 'la respuesta tiene que ser Sí o No (booleana)');
select is((select r from res where k = 'c4'), 'respuestas', 'responder solo una de las dos preguntas no pasa');
select is((select r from res where k = 'c5'), 'datos', 'el CV tiene que estar en la carpeta de este aviso');
select is((select r from res where k = 'c6'), 'ok', 'postulación completa con CV y respuestas: se guarda');
select is((select r from res where k = 'n1'), 'aviso_no_activo', 'un aviso pausado no recibe contactos');
select is((select r from res where k = 'n2'), 'aviso_no_activo', 'un aviso vencido no recibe contactos');
select is((select r from res where k = 'n3'), 'aviso_no_activo', 'un aviso que no existe no recibe contactos');
select is((select r from res where k = 'n4'), 'redireccion', 'un aviso que redirige a la web de la empresa no recibe postulaciones');
select is((select r from res where k = 'n5'), 'medio_invalido', 'no se postula a un aviso que no es de Empleos');
select is((select r from res where k = 'n6'), 'medio_invalido', 'un medio desconocido no pasa');
select is((select count(*)::int from public.contacto_respuesta where contacto_id = (select id from res where k = 'c6')), 2,
  'se guardan las dos respuestas');
select is((select string_agg(pregunta || '=' || respuesta::text, '|' order by orden) from public.contacto_respuesta
           where contacto_id = (select id from res where k = 'c6')),
  '¿Tenés carnet profesional?=true|¿Podés trabajar en diagrama 14x14?=false', 'con el texto de la pregunta y Sí/No');
select is((select medio || '|' || (cv_ruta is not null)::text || '|' || estado from public.contacto where id = (select id from res where k = 'c6')),
  'postulacion|true|nuevo', 'la postulación con CV nace «nueva» y con su CV');
select is((select count(*)::int from public.contacto), 5, 'quedan 5 contactos guardados (los rechazados y repetidos no dejan nada)');

-- ---------------------------------------------------------------- cola de emails
select is((select count(*)::int from pgmq.q_emails where message ->> 'tipo' in ('contacto_nuevo', 'contacto_confirmacion')), 10,
  'cada contacto guardado encola dos emails (al anunciante y a quien contactó)');
select ok((select bool_and((select array_agg(k order by k) from jsonb_object_keys(message) k) = array['contacto_id', 'tipo'])
           from pgmq.q_emails where message ->> 'tipo' like 'contacto%'),
  'los mensajes llevan solo el tipo y el id: ni correo, ni teléfono, ni texto');
insert into ids select 'm_nuevo', msg_id from pgmq.q_emails
  where message = jsonb_build_object('tipo', 'contacto_nuevo', 'contacto_id', (select id from res where k = 'c6'));
insert into ids select 'm_conf', msg_id from pgmq.q_emails
  where message = jsonb_build_object('tipo', 'contacto_confirmacion', 'contacto_id', (select id from res where k = 'c6'));
set local role service_role;
insert into leidos select * from public.email_cola_leer(100, 60);
reset role;
select is((select count(*)::int from leidos where tipo in ('contacto_nuevo', 'contacto_confirmacion') and datos is not null), 10,
  'la app lee los diez mensajes con sus datos al momento de enviar');
select is((select datos ->> 'destinatario' || '|' || (datos ->> 'anunciante') || '|' || (datos ->> 'email') || '|' || (datos ->> 'con_cv')
                  || '|' || jsonb_array_length(datos -> 'respuestas')::text
           from leidos where msg_id = (select id from ids where k = 'm_nuevo')),
  'rrhh@petro.com.ar|Ana Anunciante|lucas@example.com|true|2',
  'al anunciante: a la casilla de contacto del aviso, con quién escribe, el CV y las respuestas');
select is((select datos ->> 'destinatario' || '|' || (datos ->> 'titulo')
           from leidos where msg_id = (select id from ids where k = 'm_conf')),
  'lucas@example.com|Operador de perforación', 'confirmación: a quien contactó');
select ok((select bool_and(not (datos ? 'nombre') and datos::text not like '%Lucas%')
           from leidos where tipo = 'contacto_confirmacion'),
  'la confirmación no lleva el nombre que escribió la persona: la base ni lo entrega');
select ok((select datos ? 'nombre' from leidos where msg_id = (select id from ids where k = 'm_nuevo')),
  'el email al anunciante no cambia: sigue llevando el nombre');
set local role service_role;
select ok(not exists (select 1 from public.email_cola_leer(100, 60)),
  'mientras se envían, los mensajes quedan ocultos (no se toman dos veces)');
reset role;

-- ---------------------------------------------------------------- RLS: cada anunciante ve lo suyo (IDOR)
set local role authenticated;
set local request.jwt.claims = '{"sub":"a5000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.contacto), 4, 'A ve los 4 contactos de sus avisos');
select is((select count(*)::int from public.contacto where id = (select id from res where k = 'p2')), 0,
  'A no ve el contacto del aviso de B');
select is((select count(*)::int from public.contacto_respuesta), 2, 'A ve las respuestas de sus contactos');
select throws_ok($$select cv_ruta from public.contacto$$, '42501', null, 'A no puede leer la ruta del CV con su sesión');
select is((select public.contacto_cv_ruta((select id from res where k = 'c6'))),
  (select id from ids where k = 'e2')::text || '/' || repeat('b', 32) || '.pdf', 'A obtiene la ruta del CV de su postulante (para firmar la descarga)');
select is((select public.contacto_cv_ruta((select id from res where k = 'q1'))), null, 'un contacto sin CV no tiene ruta');
select is((select public.contacto_cv_ruta((select id from res where k = 'p2'))), null, 'A no obtiene nada de un contacto ajeno');
select throws_ok($$insert into public.contacto (aviso_id, anunciante_id, medio, nombre, email)
  values (1, 'a5000000-0000-0000-0000-0000000000a1', 'formulario', 'x', 'x@example.com')$$, '42501', null,
  'A no crea contactos a mano');
select throws_ok($$update public.contacto set estado = 'archivado'$$, '42501', null, 'A no modifica contactos (eso es de T63)');
select throws_ok($$delete from public.contacto$$, '42501', null, 'A no borra contactos');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"b5000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select is((select count(*)::int from public.contacto), 1, 'B ve solo el contacto de su aviso');
select is((select count(*)::int from public.contacto where aviso_id = (select id from ids where k = 'e2')), 0,
  'B no ve los contactos de los avisos de A, ni sabiendo el id del aviso');
select is((select count(*)::int from public.contacto_respuesta), 1, 'B ve solo la respuesta de su propio contacto');
select is((select count(*)::int from public.contacto_respuesta where contacto_id in (select id from public.contacto where aviso_id = (select id from ids where k = 'e2'))), 0,
  'B no ve las respuestas de A');
select is((select public.contacto_cv_ruta((select id from res where k = 'c6'))), null, 'B no obtiene la ruta del CV de A (IDOR)');
reset role;
set local role anon;
select throws_ok($$select * from public.contacto$$, '42501', null, 'anon no lee contactos');
select throws_ok($$select * from public.contacto_respuesta$$, '42501', null, 'anon no lee respuestas');
select throws_ok($$select public.contacto_cv_ruta(1)$$, '42501', null, 'anon no puede pedir rutas de CV');
select throws_ok($$select * from public.contacto_crear(1, 'formulario', 'x', 'x@example.com', null, null, 'h', '[]'::jsonb, null, null, null)$$,
  '42501', null, 'anon no crea contactos');
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a5000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$select * from public.contacto_crear(1, 'formulario', 'x', 'x@example.com', null, null, 'h', '[]'::jsonb, null, null, null)$$,
  '42501', null, 'ni un anunciante crea contactos saltándose al servidor');
reset role;

-- ---------------------------------------------------------------- los contactos sobreviven al aviso pausado
set local role authenticated;
set local request.jwt.claims = '{"sub":"a5000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
update public.aviso set estado = 'pausada' where id = (select id from ids where k = 'e2');
select is((select count(*)::int from public.contacto where aviso_id = (select id from ids where k = 'e2')), 1,
  'pausado el aviso, A sigue viendo sus postulaciones');
reset role;
set local role service_role;
insert into res select 'z1', resultado, contacto_id from public._t_crear(
  (select id from ids where k = 'e2'), 'postulacion', 'Otra', 'otra-persona@example.com', '2995550104', null, 'z1', '[]'::jsonb, null, null, null);
reset role;
select is((select r from res where k = 'z1'), 'aviso_no_activo', 'recién pausado, ya no entran postulaciones nuevas');

-- ---------------------------------------------------------------- tope diario de confirmaciones
-- El contador es global (sin datos de nadie). Se parte de cero y con tope 2 en una ventana de 24 h.
delete from privado.limite_intento where accion = 'contacto_confirmacion_dia';
create temp table res2 (k text primary key, r text, id bigint, conf boolean);
grant all on res2 to public;
set local role service_role;
insert into res2 select 't1', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Tope Uno', 'tope1@example.com', '2995550201', null, 't1', '[]'::jsonb, null, null, null, 2, 86400);
insert into res2 select 't1b', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Tope Uno', 'TOPE1@example.com', '2995550201', null, 't1', '[]'::jsonb, null, null, null, 2, 86400);
insert into res2 select 't2', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Tope Dos', 'tope2@example.com', '2995550202', null, 't2', '[]'::jsonb, null, null, null, 2, 86400);
insert into res2 select 't3', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Tope Tres', 'tope3@example.com', '2995550203', null, 't3', '[]'::jsonb, null, null, null, 2, 86400);
insert into res2 select 't3b', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Tope Tres', 'tope3@example.com', '2995550203', null, 't3', '[]'::jsonb, null, null, null, 2, 86400);
reset role;
select is((select r || '|' || conf::text from res2 where k = 't1'), 'ok|true', 'primer contacto del día: se guarda y sale la confirmación');
select is((select r || '|' || conf::text from res2 where k = 't1b'), 'duplicado|true',
  'un repetido responde lo mismo que un alta (la confirmación habría salido) y no gasta lugar del tope');
select is((select r || '|' || conf::text from res2 where k = 't2'), 'ok|true', 'segundo contacto: llega justo al tope y todavía sale la confirmación');
select is((select r || '|' || conf::text from res2 where k = 't3'), 'ok|false',
  'pasado el tope: el contacto se guarda igual, pero la confirmación no sale');
select is((select r || '|' || conf::text from res2 where k = 't3b'), 'duplicado|false',
  'un repetido, con el tope alcanzado, responde igual que un alta en esa misma situación');
select is((select count(*)::int from public.contacto where email like 'tope%@example.com'), 3,
  'los tres contactos están guardados y los repetidos no dejaron nada');
select is((select count(*)::int from pgmq.q_emails
           where message ->> 'tipo' = 'contacto_nuevo'
             and (message ->> 'contacto_id')::bigint in (select id from res2 where k in ('t1', 't2', 't3'))), 3,
  'el anunciante recibe su email en los tres casos, también con el tope alcanzado');
select is((select count(*)::int from pgmq.q_emails
           where message ->> 'tipo' = 'contacto_confirmacion'
             and (message ->> 'contacto_id')::bigint in (select id from res2 where k in ('t1', 't2', 't3'))), 2,
  'solo se encolan las dos confirmaciones que entran en el tope');
select is((select intentos from privado.limite_intento where accion = 'contacto_confirmacion_dia'), 3,
  'el contador de confirmaciones sumó tres altas y ningún repetido');
select ok((select count(*) = 1 and bool_and(clave not like '%@%' and clave !~ '[0-9]{1,3}\.[0-9]{1,3}')
           from privado.limite_intento where accion = 'contacto_confirmacion_dia'),
  'el contador global no guarda ningún correo ni IP');

-- Sin tope no hay confirmación (falla cerrado); la ventana vencida reabre el cupo.
set local role service_role;
insert into res2 select 'n_null', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Sin Tope', 'sintope@example.com', '2995550204', null, 'n_null', '[]'::jsonb, null, null, null);
insert into res2 select 'n_cero', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Cero Tope', 'ceroTope@example.com', '2995550205', null, 'n_cero', '[]'::jsonb, null, null, null, 0, 86400);
reset role;
select is((select string_agg(r || '|' || conf::text, ',' order by k) from res2 where k in ('n_null', 'n_cero')), 'ok|false,ok|false',
  'sin tope definido (o en cero) no sale ninguna confirmación, y el contacto se guarda');
select is((select count(*)::int from pgmq.q_emails
           where message ->> 'tipo' = 'contacto_confirmacion'
             and (message ->> 'contacto_id')::bigint in (select id from res2 where k in ('n_null', 'n_cero'))), 0,
  'tampoco se encola');
update privado.limite_intento set ventana_inicio = now() - interval '25 hours' where accion = 'contacto_confirmacion_dia';
set local role service_role;
insert into res2 select 't4', resultado, contacto_id, confirmacion from public.contacto_crear(
  (select id from ids where k = 'e1'), 'postulacion', 'Tope Cuatro', 'tope4@example.com', '2995550206', null, 't4', '[]'::jsonb, null, null, null, 2, 86400);
reset role;
select is((select r || '|' || conf::text from res2 where k = 't4'), 'ok|true', 'a las 24 horas el cupo de confirmaciones se renueva');

select * from finish();
rollback;
