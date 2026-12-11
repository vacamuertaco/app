begin;
select plan(24);

-- Acceso al BackOffice: public.mi_rol_bo() y public.email_con_rol_bo(). Todo se revierte al final.
-- Desde 20261214120000, mi_rol_bo() exige aal2: las sesiones «con rol» de este archivo lo traen
-- (el comportamiento con aal1 se prueba en 12_backoffice_mfa_e_intentos).
--   A = anunciante común (sin rol) · B = superadmin · C = superadmin con rol inactivo
--   D = moderador · E = anunciante con «rol: superadmin» en user_metadata (no vale)

-- ---------------------------------------------------------------- la migración no carga personas
select is((select count(*)::int from privado.rol_bo), 0, 'la migración no carga usuarios ni roles');

-- ---------------------------------------------------------------- permisos y estructura
select ok(not has_function_privilege('anon', 'public.mi_rol_bo()', 'execute')
          and has_function_privilege('authenticated', 'public.mi_rol_bo()', 'execute'),
  'mi_rol_bo: solo la ejecuta una sesión (authenticated), no anon');
select ok(not has_function_privilege('anon', 'public.email_con_rol_bo(text)', 'execute')
          and not has_function_privilege('authenticated', 'public.email_con_rol_bo(text)', 'execute')
          and has_function_privilege('service_role', 'public.email_con_rol_bo(text)', 'execute'),
  'email_con_rol_bo: solo service_role');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef
             and p.proname in ('mi_rol_bo', 'email_con_rol_bo')
             and 'search_path=""' = any(p.proconfig)),
  2, 'las dos funciones son SECURITY DEFINER con search_path vacío');
select is((select pronargs::int from pg_proc where oid = to_regprocedure('public.mi_rol_bo()')), 0,
  'mi_rol_bo no recibe parámetros: no se puede preguntar por otra persona');
select ok(not has_table_privilege('authenticated', 'privado.rol_bo', 'select')
          and not has_table_privilege('authenticated', 'privado.rol_bo', 'insert')
          and not has_table_privilege('authenticated', 'privado.rol_bo', 'update')
          and not has_table_privilege('authenticated', 'privado.rol_bo', 'delete')
          and not has_table_privilege('anon', 'privado.rol_bo', 'select'),
  'ni anon ni authenticated tocan privado.rol_bo');
select ok((select relrowsecurity from pg_class where oid = 'privado.rol_bo'::regclass), 'RLS activada en rol_bo');

-- ---------------------------------------------------------------- usuarios
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a2000000-0000-0000-0000-0000000000a1', 'comun@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Ana Común","acepta_terminos":true}', now()),
  ('b2000000-0000-0000-0000-0000000000b1', 'Super.Admin@Example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto Super","acepta_terminos":true}', now()),
  ('c2000000-0000-0000-0000-0000000000c1', 'inactivo@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Carla Baja","acepta_terminos":true}', now()),
  ('d2000000-0000-0000-0000-0000000000d1', 'mod@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Dani Mod","acepta_terminos":true}', now()),
  ('e2000000-0000-0000-0000-0000000000e1', 'metadata@example.com', '{"provider":"email","rol":"superadmin"}',
   '{"tipo":"particular","nombre_visible":"Eva Metadata","acepta_terminos":true,"rol":"superadmin","rol_bo":"superadmin"}', now());

insert into privado.rol_bo (usuario_id, rol, activo) values
  ('b2000000-0000-0000-0000-0000000000b1', 'superadmin', true),
  ('c2000000-0000-0000-0000-0000000000c1', 'superadmin', false),
  ('d2000000-0000-0000-0000-0000000000d1', 'moderador', true);

-- ---------------------------------------------------------------- mi_rol_bo con distintas sesiones
set local role authenticated;

set local request.jwt.claims = '{"sub":"a2000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is(public.mi_rol_bo(), null, 'un anunciante común no tiene rol de BackOffice');

set local request.jwt.claims = '{"sub":"b2000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2"}';
select is(public.mi_rol_bo(), 'superadmin', 'un superadmin activo recibe su rol');

set local request.jwt.claims = '{"sub":"c2000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select is(public.mi_rol_bo(), null, 'un rol inactivo no cuenta');

set local request.jwt.claims = '{"sub":"d2000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal2"}';
select is(public.mi_rol_bo(), 'moderador', 'cada persona recibe solo el suyo (moderador)');

set local request.jwt.claims = '{"sub":"e2000000-0000-0000-0000-0000000000e1","role":"authenticated","user_metadata":{"rol":"superadmin"},"app_metadata":{"rol":"superadmin"}}';
select is(public.mi_rol_bo(), null, 'user_metadata y app_metadata con «superadmin» no otorgan nada (ni en el JWT)');

set local request.jwt.claims = '{"sub":"99999999-0000-0000-0000-000000000099","role":"authenticated"}';
select is(public.mi_rol_bo(), null, 'un id que no existe no tiene rol');

set local request.jwt.claims = '{"role":"authenticated"}';
select is(public.mi_rol_bo(), null, 'sin sub en el JWT no hay rol');

-- Una sesión no puede leer, escribir ni consultar por email.
set local request.jwt.claims = '{"sub":"b2000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2"}';
select throws_ok($$ select * from privado.rol_bo $$, '42501', null, 'una sesión no lee privado.rol_bo');
select throws_ok($$ insert into privado.rol_bo (usuario_id, rol) values ('a2000000-0000-0000-0000-0000000000a1', 'superadmin') $$,
  '42501', null, 'una sesión no se da un rol');
select throws_ok($$ select public.email_con_rol_bo('mod@example.com') $$, '42501', null,
  'una sesión no pregunta qué emails tienen rol');
reset role;

-- ---------------------------------------------------------------- anon
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select public.mi_rol_bo() $$, '42501', null, 'anon no ejecuta mi_rol_bo');
select throws_ok($$ select public.email_con_rol_bo('mod@example.com') $$, '42501', null, 'anon no ejecuta email_con_rol_bo');
reset role;

-- ---------------------------------------------------------------- email_con_rol_bo (service_role)
set local role service_role;
select is(public.email_con_rol_bo('super.admin@example.com'), true, 'con rol activo: sin distinguir mayúsculas');
select is(public.email_con_rol_bo('  mod@example.com '), true, 'con rol activo: ignora espacios alrededor');
select is(public.email_con_rol_bo('inactivo@example.com'), false, 'con rol inactivo: no');
select is(public.email_con_rol_bo('comun@example.com') or public.email_con_rol_bo('metadata@example.com')
          or public.email_con_rol_bo('nadie@example.com') or coalesce(public.email_con_rol_bo(null), false),
  false, 'sin rol, con «rol» en user_metadata, inexistente o nulo: no');
reset role;

-- ---------------------------------------------------------------- baja de la cuenta
delete from auth.users where id = 'b2000000-0000-0000-0000-0000000000b1';
select is((select count(*)::int from privado.rol_bo where usuario_id = 'b2000000-0000-0000-0000-0000000000b1'), 0,
  'al borrar la cuenta se borra su rol (cascada)');

select * from finish();
rollback;
