begin;
select plan(46);

-- Fase 2 · Mi empresa: tabla empresa, RLS, verificación, nombre en los avisos, logos públicos y
-- bucket. Todo se revierte al final.
--   A = empresa con razón social y CUIT · B = particular · C = empresa sin CUIT

-- ---------------------------------------------------------------- estructura y seguridad
select ok((select relrowsecurity from pg_class where oid = 'public.empresa'::regclass), 'RLS activado en empresa');
select ok(not has_table_privilege('anon', 'public.empresa', 'select')
          and not has_any_column_privilege('anon', 'public.empresa', 'select')
          and not has_any_column_privilege('anon', 'public.empresa', 'insert')
          and not has_any_column_privilege('anon', 'public.empresa', 'update'),
  'anon no lee ni escribe empresa');
select ok(not has_column_privilege('authenticated', 'public.empresa', 'verificacion_estado', 'update')
          and not has_column_privilege('authenticated', 'public.empresa', 'verificacion_estado', 'insert')
          and not has_column_privilege('authenticated', 'public.empresa', 'verificacion_solicitada_en', 'update')
          and not has_column_privilege('authenticated', 'public.empresa', 'anunciante_id', 'update')
          and not has_table_privilege('authenticated', 'public.empresa', 'delete'),
  'el cliente no decide la verificación, no cambia el dueño y no borra');
select is((select string_agg(attname, ',' order by attname) from pg_attribute
           where attrelid = 'public.anunciante'::regclass and attnum > 0 and not attisdropped
             and attname in ('presentacion', 'anios_en_la_zona', 'personal_rango', 'sitio_web', 'localidad_base_id', 'direccion')),
  null, 'el perfil público ya no vive en anunciante (una sola fuente)');
select ok(not has_function_privilege('anon', 'public.solicitar_verificacion_empresa()', 'execute')
          and has_function_privilege('authenticated', 'public.solicitar_verificacion_empresa()', 'execute'),
  'solo una sesión pide verificación');
select ok(has_function_privilege('anon', 'public.logos_de_avisos(bigint[])', 'execute'), 'anon pide logos de avisos');
select ok(not has_function_privilege('anon', 'privado.empresa_nombre_a_avisos()', 'execute')
          and not has_function_privilege('authenticated', 'privado.empresa_nombre_a_avisos()', 'execute'),
  'nadie ejecuta la función del trigger');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef
             and p.proname in ('solicitar_verificacion_empresa', 'logos_de_avisos')
             and 'search_path=""' = any(p.proconfig)),
  2, 'las dos funciones SECURITY DEFINER fijan search_path vacío');
select is((select public::text || '|' || file_size_limit || '|' || array_to_string(allowed_mime_types, ',')
           from storage.buckets where id = 'logos'),
  'true|2097152|image/png,image/jpeg,image/webp', 'bucket logos: público, 2 MB, PNG/JPG/WebP (sin SVG)');

-- ---------------------------------------------------------------- usuarios
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a1000000-0000-0000-0000-0000000000a1', 'a@example.com', '{"provider":"email"}',
   '{"tipo":"empresa","nombre_visible":"Ana Empresa","razon_social":"Logística del Sur SRL","cuit":"20-12345678-6","acepta_terminos":true}', now()),
  ('b1000000-0000-0000-0000-0000000000b1', 'b@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto Particular","acepta_terminos":true}', now()),
  ('c1000000-0000-0000-0000-0000000000c1', 'c@example.com', '{"provider":"email"}',
   '{"tipo":"empresa","nombre_visible":"Carla","razon_social":"Sin Cuit SA","acepta_terminos":true}', now());

-- Avisos de A (uno público y uno confidencial) creados por el sistema para no depender del límite.
create function public._t_aviso(p_titulo text, p_oculta boolean) returns bigint language plpgsql as $$
declare v_id bigint;
begin
  insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                            nombre_anunciante, ocultar_anunciante, contacto_email, atributos)
  select 'a1000000-0000-0000-0000-0000000000a1', s.id,
         (select c.id from public.categoria c where c.seccion_id = s.id and c.slug = 'oficios'),
         p_titulo, '<p>Sumate al equipo de ' || p_titulo || ' en la cuenca neuquina.</p>',
         (select l.id from public.localidad l where l.slug = 'anelo' limit 1),
         'Nombre viejo', p_oculta, 'rrhh@example.com',
         '{"experiencia":"junior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia"]}'
  from public.seccion s where s.slug = 'empleos'
  returning id into v_id;
  update public.aviso set estado = 'activa' where id = v_id;
  return v_id;
end $$;
create temp table t_ids (clave text primary key, id bigint);
insert into t_ids values ('publico', public._t_aviso('Soldador calificado', false)),
                         ('confidencial', public._t_aviso('Soldador de mantenimiento', true));
grant select on t_ids to authenticated, anon;

-- ---------------------------------------------------------------- CHECK
select throws_ok($$insert into public.empresa (anunciante_id, nombre) values ('b1000000-0000-0000-0000-0000000000b1', ' ')$$,
  '23514', null, 'CHECK: nombre obligatorio');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, personal) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto', 'mil')$$,
  '23514', null, 'CHECK: personal dentro de las opciones');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, sitio_web) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto', 'javascript:alert(1)')$$,
  '23514', null, 'CHECK: sitio web http(s)');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, descripcion) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto', repeat('x', 601))$$,
  '23514', null, 'CHECK: presentación hasta 600 caracteres');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, logo_url) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto',
  'https://x.supabase.co/storage/v1/object/public/logos/a1000000-0000-0000-0000-0000000000a1/abcdefgh12.png')$$,
  '23514', null, 'CHECK: el logo solo puede estar en la carpeta propia');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, logo_url) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto',
  'https://x.supabase.co/storage/v1/object/public/notas/b1000000-0000-0000-0000-0000000000b1/abcdefgh12.png')$$,
  '23514', null, 'CHECK: el logo solo puede estar en el bucket logos');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, logo_url) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto',
  'https://x.supabase.co/storage/v1/object/public/logos/b1000000-0000-0000-0000-0000000000b1/abcdefgh12.svg')$$,
  '23514', null, 'CHECK: el logo no puede ser SVG');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, verificacion_estado) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto', 'verificada')$$,
  '23514', null, 'CHECK: verificada exige fecha de solicitud');

-- ---------------------------------------------------------------- RLS como A
set local role authenticated;
set local request.jwt.claims = '{"sub":"a1000000-0000-0000-0000-0000000000a1","role":"authenticated"}';

select throws_ok($$select public.solicitar_verificacion_empresa()$$, 'P0001', 'verificacion_sin_perfil',
  'sin perfil guardado no se pide verificación');
select lives_ok($$insert into public.empresa (anunciante_id, nombre, descripcion, anios_en_la_zona, personal, sitio_web, localidad_id, logo_url)
  values ('a1000000-0000-0000-0000-0000000000a1', 'Logística del Sur', 'Transporte de cargas.', 14, '51_200', 'https://logisticadelsur.com.ar',
          (select id from public.localidad where slug = 'anelo' limit 1),
          'https://x.supabase.co/storage/v1/object/public/logos/a1000000-0000-0000-0000-0000000000a1/abcdefgh12.webp')$$,
  'A crea su perfil');
select is((select verificacion_estado from public.empresa), 'sin_verificar', 'arranca sin verificar');
select throws_ok($$insert into public.empresa (anunciante_id, nombre) values ('b1000000-0000-0000-0000-0000000000b1', 'Ajena')$$,
  '42501', null, 'A no crea el perfil de otro');
select throws_ok($$insert into public.empresa (anunciante_id, nombre, verificacion_estado)
  values ('a1000000-0000-0000-0000-0000000000a1', 'Otra', 'verificada')$$,
  '42501', null, 'A no se crea verificada');
select throws_ok($$update public.empresa set verificacion_estado = 'verificada'$$, '42501', null, 'A no se verifica sola');
select throws_ok($$update public.empresa set anunciante_id = 'b1000000-0000-0000-0000-0000000000b1'$$, '42501', null,
  'A no cambia el dueño');
select throws_ok($$delete from public.empresa$$, '42501', null, 'A no borra su perfil');

select lives_ok($$update public.empresa set nombre = 'Logística del Sur Neuquén'$$, 'A cambia su nombre comercial');
select is((select string_agg(nombre_anunciante, ',' order by id) from public.aviso
           where id in (select id from t_ids)),
  'Logística del Sur Neuquén,Logística del Sur Neuquén', 'el nombre llega a todos sus avisos');
select is((select string_agg(estado::text, ',' order by id) from public.aviso where id in (select id from t_ids)),
  'activa,activa', 'sin cambiar su estado');

select is(public.solicitar_verificacion_empresa(), 'en_revision', 'A pide la verificación: queda en revisión');
select isnt((select verificacion_solicitada_en from public.empresa), null, 'con la fecha de la solicitud');
select is(public.solicitar_verificacion_empresa(), 'en_revision', 'pedirla de nuevo no cambia nada');

-- ---------------------------------------------------------------- RLS como B (particular)
set local request.jwt.claims = '{"sub":"b1000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select is((select count(*)::int from public.empresa), 0, 'B no ve el perfil de A');
select lives_ok($$update public.empresa set nombre = 'Hackeado' where anunciante_id = 'a1000000-0000-0000-0000-0000000000a1'$$,
  'el UPDATE de B sobre A no falla, pero no afecta filas');
select lives_ok($$insert into public.empresa (anunciante_id, nombre) values ('b1000000-0000-0000-0000-0000000000b1', 'Beto Particular')$$,
  'un particular también tiene perfil (foto y nombre)');
select throws_ok($$select public.solicitar_verificacion_empresa()$$, 'P0001', 'verificacion_solo_empresas',
  'un particular no pide verificación (DA-13)');
select is((select count(*)::int from public.aviso where id in (select id from t_ids)), 0,
  'B no ve (ni puede tocar) los avisos de A');

-- ---------------------------------------------------------------- C: empresa sin CUIT
set local request.jwt.claims = '{"sub":"c1000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select lives_ok($$insert into public.empresa (anunciante_id, nombre) values ('c1000000-0000-0000-0000-0000000000c1', 'Sin Cuit')$$,
  'C crea su perfil');
select throws_ok($$select public.solicitar_verificacion_empresa()$$, 'P0001', 'verificacion_faltan_datos',
  'sin CUIT no se pide verificación');
select is((select verificacion_estado from public.empresa), 'sin_verificar', 'y sigue sin verificar');

-- ---------------------------------------------------------------- anon: logos de avisos
reset role;
select is((select nombre from public.empresa where anunciante_id = 'a1000000-0000-0000-0000-0000000000a1'),
  'Logística del Sur Neuquén', 'B no modificó el perfil de A');
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.empresa$$, '42501', null, 'anon no lee empresa');
select throws_ok($$select public.solicitar_verificacion_empresa()$$, '42501', null, 'anon no pide verificación');
select is((select count(*)::int from public.logos_de_avisos(array[(select id from t_ids where clave = 'publico')])), 1,
  'anon ve el logo de un aviso público');
select is((select logo_url from public.logos_de_avisos(array[(select id from t_ids where clave = 'publico')])),
  'https://x.supabase.co/storage/v1/object/public/logos/a1000000-0000-0000-0000-0000000000a1/abcdefgh12.webp',
  'la URL del logo');
select is((select count(*)::int from public.logos_de_avisos(array[(select id from t_ids where clave = 'confidencial')])), 0,
  'nunca el logo de un aviso confidencial');
select is((select count(*)::int from public.logos_de_avisos(null)), 0, 'sin ids, nada');
reset role;

update public.aviso set ocultar_anunciante = true where id = (select id from t_ids where clave = 'publico');
set local role anon;
select is((select count(*)::int from public.logos_de_avisos(array[(select id from t_ids where clave = 'publico')])), 0,
  'si el aviso pasa a confidencial, el logo deja de salir');
reset role;
update public.aviso set ocultar_anunciante = false, estado = 'pausada' where id = (select id from t_ids where clave = 'publico');
set local role anon;
select is((select count(*)::int from public.logos_de_avisos(array[(select id from t_ids where clave = 'publico')])), 0,
  'ni el de un aviso que no está activo');
reset role;
select is((select count(*)::int from public.logos_de_avisos(array(select generate_series(1, 100)::bigint))), 0,
  'acepta listas largas sin fallar (corta en 60)');

select * from finish();
rollback;
