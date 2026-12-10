begin;
select plan(35);

-- BackOffice: verificación en dos pasos (aal2) e intentos restantes. Todo se revierte al final.
--   A = anunciante común · B = superadmin · C = superadmin inactivo · D = moderador
--   E = anunciante con «rol: superadmin» en user_metadata (no vale)

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a3000000-0000-0000-0000-0000000000a1', 'comun-mfa@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Ana Común","acepta_terminos":true}', now()),
  ('b3000000-0000-0000-0000-0000000000b1', 'super-mfa@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto Super","acepta_terminos":true}', now()),
  ('c3000000-0000-0000-0000-0000000000c1', 'inactivo-mfa@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Carla Baja","acepta_terminos":true}', now()),
  ('d3000000-0000-0000-0000-0000000000d1', 'mod-mfa@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Dani Mod","acepta_terminos":true}', now()),
  ('e3000000-0000-0000-0000-0000000000e1', 'metadata-mfa@example.com', '{"provider":"email","rol":"superadmin"}',
   '{"tipo":"particular","nombre_visible":"Eva Metadata","acepta_terminos":true,"rol":"superadmin"}', now());

insert into privado.rol_bo (usuario_id, rol, activo) values
  ('b3000000-0000-0000-0000-0000000000b1', 'superadmin', true),
  ('c3000000-0000-0000-0000-0000000000c1', 'superadmin', false),
  ('d3000000-0000-0000-0000-0000000000d1', 'moderador', true);

-- ---------------------------------------------------------------- permisos y estructura
select ok(not has_function_privilege('anon', 'public.mi_rol_bo_sin_mfa()', 'execute')
          and has_function_privilege('authenticated', 'public.mi_rol_bo_sin_mfa()', 'execute'),
  'mi_rol_bo_sin_mfa: solo la ejecuta una sesión (authenticated), no anon');
select ok(not has_function_privilege('anon', 'public.intentos_restantes(text,text,integer,integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.intentos_restantes(text,text,integer,integer)', 'execute')
          and has_function_privilege('service_role', 'public.intentos_restantes(text,text,integer,integer)', 'execute'),
  'intentos_restantes: solo service_role');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef
             and p.proname in ('mi_rol_bo', 'mi_rol_bo_sin_mfa', 'intentos_restantes')
             and 'search_path=""' = any(p.proconfig)),
  3, 'las tres funciones son SECURITY DEFINER con search_path vacío');
select is((select pronargs::int from pg_proc where oid = to_regprocedure('public.mi_rol_bo()')), 0,
  'mi_rol_bo sigue sin parámetros');
select is((select pronargs::int from pg_proc where oid = to_regprocedure('public.mi_rol_bo_sin_mfa()')), 0,
  'mi_rol_bo_sin_mfa no recibe parámetros: no se puede preguntar por otra persona');
select ok(not has_function_privilege('anon', 'public.mi_rol_bo()', 'execute')
          and has_function_privilege('authenticated', 'public.mi_rol_bo()', 'execute'),
  'mi_rol_bo mantiene sus permisos');

-- ---------------------------------------------------------------- mi_rol_bo exige aal2
set local role authenticated;

set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2"}';
select is(public.mi_rol_bo(), 'superadmin', 'aal2: el superadmin recibe su rol');

set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal1"}';
select is(public.mi_rol_bo(), null, 'aal1 (solo contraseña): sin rol, aunque lo tenga en la tabla');

set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select is(public.mi_rol_bo(), null, 'sin claim aal: sin rol');

set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"AAL2"}';
select is(public.mi_rol_bo(), null, 'el claim se compara exacto: «AAL2» no vale');

set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal3"}';
select is(public.mi_rol_bo(), null, 'un nivel desconocido no vale');

set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated","user_metadata":{"aal":"aal2"},"app_metadata":{"aal":"aal2"}}';
select is(public.mi_rol_bo(), null, 'un «aal» dentro de user_metadata o app_metadata no cuenta');

set local request.jwt.claims = '{"sub":"d3000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal2"}';
select is(public.mi_rol_bo(), 'moderador', 'aal2: cada persona recibe solo su rol (moderador)');

set local request.jwt.claims = '{"sub":"c3000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}';
select is(public.mi_rol_bo(), null, 'aal2 con rol inactivo: sin rol');

set local request.jwt.claims = '{"sub":"a3000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}';
select is(public.mi_rol_bo(), null, 'aal2 de un anunciante común: sin rol');

-- ---------------------------------------------------------------- mi_rol_bo_sin_mfa (cualquier nivel)
set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal1"}';
select is(public.mi_rol_bo_sin_mfa(), 'superadmin', 'sin_mfa: con aal1 responde el rol de la tabla');

set local request.jwt.claims = '{"sub":"b3000000-0000-0000-0000-0000000000b1","role":"authenticated","aal":"aal2"}';
select is(public.mi_rol_bo_sin_mfa(), 'superadmin', 'sin_mfa: con aal2 también');

set local request.jwt.claims = '{"sub":"d3000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal1"}';
select is(public.mi_rol_bo_sin_mfa(), 'moderador', 'sin_mfa: moderador');

set local request.jwt.claims = '{"sub":"c3000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal1"}';
select is(public.mi_rol_bo_sin_mfa(), null, 'sin_mfa: un rol inactivo no cuenta');

set local request.jwt.claims = '{"sub":"a3000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal1"}';
select is(public.mi_rol_bo_sin_mfa(), null, 'sin_mfa: un anunciante común no tiene rol');

set local request.jwt.claims = '{"sub":"e3000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal1","user_metadata":{"rol":"superadmin"},"app_metadata":{"rol":"superadmin"}}';
select is(public.mi_rol_bo_sin_mfa(), null, 'sin_mfa: user_metadata y app_metadata con «superadmin» no otorgan nada');

set local request.jwt.claims = '{"role":"authenticated","aal":"aal1"}';
select is(public.mi_rol_bo_sin_mfa(), null, 'sin_mfa: sin sub en el JWT no hay rol');

select throws_ok($$ select public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900) $$, '42501', null,
  'una sesión no consulta los contadores del limitador');
reset role;

set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$ select public.mi_rol_bo_sin_mfa() $$, '42501', null, 'anon no ejecuta mi_rol_bo_sin_mfa');
select throws_ok($$ select public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900) $$, '42501', null,
  'anon no ejecuta intentos_restantes');
reset role;

-- ---------------------------------------------------------------- intentos_restantes (service_role)
set local role service_role;
select is(public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900), 5,
  'sin contador: quedan todos los intentos');

select public.consumir_limite('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900);
select is(public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900), 4,
  'después de un intento quedan 4');

select public.consumir_limite('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900);
select public.consumir_limite('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900);
select is(public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900), 2, 'después de tres, quedan 2');

select is(public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900),
          public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900),
  'leer no consume: dos lecturas seguidas dan lo mismo');

select is(public.intentos_restantes('clave-de-prueba-0002', 'bo_ingreso_ip_email', 5, 900), 5,
  'cada clave tiene su contador');
select is(public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_email', 5, 900), 5,
  'cada acción tiene su contador');

select public.consumir_limite('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900);
select public.consumir_limite('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900);
select public.consumir_limite('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900);
select public.consumir_limite('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900);
select is(public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900), 0,
  'pasado el máximo no baja de 0');

select throws_ok($$ select public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 0, 900) $$, '22023', null,
  'máximo inválido');
select throws_ok($$ select public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 0) $$, '22023', null,
  'ventana inválida');
reset role;

-- La ventana vencida abre una nueva: quedan todos los intentos otra vez.
update privado.limite_intento set ventana_inicio = now() - interval '16 minutes'
 where clave = 'clave-de-prueba-0001' and accion = 'bo_ingreso_ip_email';
set local role service_role;
select is(public.intentos_restantes('clave-de-prueba-0001', 'bo_ingreso_ip_email', 5, 900), 5,
  'con la ventana vencida vuelven a quedar todos');
reset role;

select * from finish();
rollback;
