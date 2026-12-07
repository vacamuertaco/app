begin;
select plan(49);

-- VM1-T28: anunciante, alta automática, RLS, permisos, limitador y limpieza de cuentas sin activar.
-- Usuarios de prueba (se revierte todo al final):
--   A = particular activado · B = empresa activada · G = alta con Google
--   C = sin activar hace 8 días · D = sin activar hace 1 día · E = activado hace 8 días

-- ---------------------------------------------------------------- alta automática (trigger)
select lives_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at)
  values ('aaaaaaaa-0000-0000-0000-000000000001', 'ana@example.com', '{"provider":"email"}',
          '{"tipo":"particular","nombre_visible":"Ana Pérez","acepta_terminos":true,"razon_social":"No va","cuit":"20-12345678-6"}', now())
$$, 'alta de un particular por email');

select is((select count(*)::int from public.anunciante where id = 'aaaaaaaa-0000-0000-0000-000000000001'), 1,
  'el trigger crea la fila de anunciante');
select is((select tipo || '|' || nombre_visible from public.anunciante where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  'particular|Ana Pérez', 'con el tipo y el nombre del registro');
select is((select razon_social is null and cuit is null from public.anunciante where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  true, 'un particular no guarda razón social ni CUIT aunque vengan en los metadatos');
select isnt((select terminos_aceptados_en from public.anunciante where id = 'aaaaaaaa-0000-0000-0000-000000000001'),
  null, 'guarda cuándo aceptó Términos y Privacidad');

select lives_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at)
  values ('bbbbbbbb-0000-0000-0000-000000000002', 'flota@example.com', '{"provider":"email"}',
          '{"tipo":"empresa","nombre_visible":"Juan Gómez","razon_social":"Logística del Sur SRL","cuit":"20-12345678-6","acepta_terminos":true}', now())
$$, 'alta de una empresa con razón social y CUIT');
select is((select cuit from public.anunciante where id = 'bbbbbbbb-0000-0000-0000-000000000002'), '20123456786',
  'el CUIT se guarda normalizado (11 dígitos)');

select throws_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values ('cccccccc-0000-0000-0000-00000000000f', 'sinrazon@example.com', '{"provider":"email"}',
          '{"tipo":"empresa","nombre_visible":"Sin Razón","acepta_terminos":true}')
$$, '23514', null, 'una empresa sin razón social se rechaza');
select throws_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values ('cccccccc-0000-0000-0000-00000000000e', 'cuitmal@example.com', '{"provider":"email"}',
          '{"tipo":"empresa","nombre_visible":"Cuit Malo","razon_social":"Cuit Malo SA","cuit":"20-12345678-0","acepta_terminos":true}')
$$, '23514', null, 'un CUIT con dígito verificador inválido se rechaza');
select throws_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values ('cccccccc-0000-0000-0000-00000000000d', 'sinterminos@example.com', '{"provider":"email"}',
          '{"tipo":"particular","nombre_visible":"Sin Términos"}')
$$, '22023', null, 'sin aceptar Términos y Privacidad no se crea la cuenta');
select throws_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values ('cccccccc-0000-0000-0000-00000000000c', 'tipomal@example.com', '{"provider":"email"}',
          '{"tipo":"admin","nombre_visible":"Tipo Malo","acepta_terminos":true}')
$$, '22023', null, 'un tipo de anunciante inválido se rechaza');
select throws_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values ('cccccccc-0000-0000-0000-00000000000b', 'sinnombre@example.com', '{"provider":"email"}',
          '{"tipo":"particular","nombre_visible":" ","acepta_terminos":true}')
$$, '23514', null, 'sin nombre visible se rechaza');

select lives_ok($$
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at)
  values ('dddddddd-0000-0000-0000-000000000007', 'gmail@example.com', '{"provider":"google"}',
          '{"full_name":"Gabriela Díaz"}', now())
$$, 'alta con Google (T36): perfil mínimo');
select is((select tipo || '|' || nombre_visible || '|' || coalesce(terminos_aceptados_en::text, 'sin')
           from public.anunciante where id = 'dddddddd-0000-0000-0000-000000000007'),
  'particular|Gabriela Díaz|sin', 'el alta con Google crea un particular con el nombre de la cuenta');

-- ---------------------------------------------------------------- CHECK de datos
select throws_ok($$update public.anunciante set cuit = '20123456780' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '23514', null, 'CHECK: dígito verificador del CUIT');
select throws_ok($$update public.anunciante set cuit = '2012345678' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '23514', null, 'CHECK: el CUIT tiene 11 dígitos');
select throws_ok($$update public.anunciante set condicion_iva = 'otra' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '23514', null, 'CHECK: condición frente al IVA válida');
select throws_ok($$update public.anunciante set whatsapp = '123' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '23514', null, 'CHECK: WhatsApp con al menos 8 dígitos');
select throws_ok($$update public.anunciante set email_consultas = 'no-es-email' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '23514', null, 'CHECK: email de consultas con formato válido');
select throws_ok($$update public.anunciante set razon_social = null where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  '23514', null, 'CHECK: una empresa no puede quedar sin razón social');
select lives_ok($$update public.anunciante
  set condicion_iva = 'monotributo', whatsapp = '2994123456', email_consultas = 'ventas@example.com',
      facturacion_cuit = '20123456786', localidad_base_id = (select id from public.localidad where slug = 'anelo')
  where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$, 'datos válidos de Mi empresa se aceptan');

-- ---------------------------------------------------------------- RLS como A (authenticated)
set local role authenticated;
set local request.jwt.claims = '{"sub":"aaaaaaaa-0000-0000-0000-000000000001","role":"authenticated"}';

select is((select count(*)::int from public.anunciante), 1, 'A solo ve una fila');
select is((select id::text from public.anunciante), 'aaaaaaaa-0000-0000-0000-000000000001', 'y es la suya');
select is((select count(*)::int from public.anunciante where id = 'bbbbbbbb-0000-0000-0000-000000000002'), 0,
  'A no lee la fila de B');
select lives_ok($$update public.anunciante set nombre_visible = 'Hackeado' where id = 'bbbbbbbb-0000-0000-0000-000000000002'$$,
  'el UPDATE de A sobre la fila de B no falla, pero no afecta filas (se verifica abajo)');
select lives_ok($$update public.anunciante set nombre_visible = 'Ana P.' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  'A modifica su propio nombre visible');
select throws_ok($$update public.anunciante set creado_en = now() where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'A no modifica columnas protegidas (creado_en)');
select throws_ok($$update public.anunciante set terminos_aceptados_en = null where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'A no modifica columnas protegidas (terminos_aceptados_en)');
select throws_ok($$update public.anunciante set id = 'bbbbbbbb-0000-0000-0000-000000000002' where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'A no cambia su id');
select throws_ok($$insert into public.anunciante (id, tipo, nombre_visible) values ('aaaaaaaa-0000-0000-0000-000000000009', 'particular', 'Otra')$$,
  '42501', null, 'sin INSERT desde el cliente');
select throws_ok($$delete from public.anunciante where id = 'aaaaaaaa-0000-0000-0000-000000000001'$$,
  '42501', null, 'sin DELETE desde el cliente');
select throws_ok($$select * from privado.rol_bo$$, '42501', null, 'authenticated no ve los roles de BackOffice');
select throws_ok($$select * from public.consumir_limite('clave-de-prueba-0001', 'ingreso', 5, 60)$$,
  '42501', null, 'authenticated no ejecuta el limitador');

-- ---------------------------------------------------------------- anon
reset role;
select is((select nombre_visible from public.anunciante where id = 'bbbbbbbb-0000-0000-0000-000000000002'), 'Juan Gómez',
  'A no modificó la fila de B');
set local role anon;
select throws_ok($$select * from public.anunciante$$, '42501', null, 'anon no lee anunciantes');
select throws_ok($$select * from public.consumir_limite('clave-de-prueba-0001', 'ingreso', 5, 60)$$,
  '42501', null, 'anon no ejecuta el limitador');
reset role;

-- ---------------------------------------------------------------- privilegios de funciones y esquema
select is(
  (select count(*)::int
   from (values ('anon'), ('authenticated')) r(rol),
        (values ('privado.crear_anunciante()'), ('privado.borrar_cuentas_sin_activar()'),
                ('privado.tiene_rol_bo(text)'), ('privado.set_actualizado_en()'),
                ('public.consumir_limite(text,text,integer,integer)'), ('public.reiniciar_limite(text,text)')) f(fn)
   where has_function_privilege(r.rol, f.fn, 'execute')),
  0, 'anon y authenticated no ejecutan ninguna función privada ni el limitador');
select ok(has_function_privilege('service_role', 'public.consumir_limite(text,text,integer,integer)', 'execute'),
  'service_role ejecuta el limitador');
select ok(not has_schema_privilege('anon', 'privado', 'usage') and not has_schema_privilege('authenticated', 'privado', 'usage'),
  'el esquema privado no es accesible para anon ni authenticated');
select is((select count(*)::int from pg_tables where schemaname = 'privado' and not rowsecurity), 0,
  'toda tabla del esquema privado tiene RLS');

-- ---------------------------------------------------------------- limitador
select is((select permitido from public.consumir_limite('clave-de-prueba-0002', 'ingreso', 2, 60)), true, 'limitador: 1er intento');
select is((select permitido from public.consumir_limite('clave-de-prueba-0002', 'ingreso', 2, 60)), true, 'limitador: 2do intento');
select is((select permitido::text || '|' || (reintentar_en between 1 and 60)::text
           from public.consumir_limite('clave-de-prueba-0002', 'ingreso', 2, 60)),
  'false|true', 'limitador: el 3ro se bloquea e informa la espera');
select lives_ok($$select public.reiniciar_limite('clave-de-prueba-0002', 'ingreso')$$, 'limitador: reinicio');
select is((select permitido from public.consumir_limite('clave-de-prueba-0002', 'ingreso', 2, 60)), true,
  'limitador: tras reiniciar vuelve a permitir');

-- ---------------------------------------------------------------- borrado de cuentas sin activar
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, created_at, email_confirmed_at) values
  ('cccccccc-0000-0000-0000-000000000003', 'vieja@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Cuenta Vieja","acepta_terminos":true}', now() - interval '8 days', null),
  ('cccccccc-0000-0000-0000-000000000004', 'reciente@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Cuenta Reciente","acepta_terminos":true}', now() - interval '1 day', null),
  ('cccccccc-0000-0000-0000-000000000005', 'activada@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Cuenta Activada","acepta_terminos":true}', now() - interval '8 days', now() - interval '8 days');

select is(privado.borrar_cuentas_sin_activar(), 1, 'borra solo la cuenta sin activar de más de 7 días');
select is(
  (select string_agg(email, ',' order by email) from auth.users where id::text like 'cccccccc-0000-0000-0000-00000000000_'),
  'activada@example.com,reciente@example.com', 'conserva la reciente y la activada; su anunciante se borra en cascada');

select is((select count(*)::int from public.anunciante where id = 'cccccccc-0000-0000-0000-000000000003'), 0,
  'el anunciante de la cuenta borrada desaparece en cascada');
select is((select count(*)::int from cron.job where jobname = 'borrar-cuentas-sin-activar'), 1,
  'el borrado diario está programado en pg_cron');

select * from finish();
rollback;
