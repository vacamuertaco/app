begin;
select plan(97);

-- T109: vencimiento del aviso Simple editable desde BackOffice › Configuración.
-- RLS y permisos, límites (mínimo y máximo), valor inicial, auditoría, recálculo de los Simple ya
-- publicados, vista previa, trigger de aviso, renovación del Simple y cola del email «por vencer»
-- (pgmq). Todo se revierte al final.
--   A = anunciante · S = superadmin · M = moderador · D = superadmin inactivo · U = usuario sin rol

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a9000000-0000-0000-0000-0000000000a1', 'anunciante-vigencia@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Ana Anunciante","acepta_terminos":true}', now()),
  ('59000000-0000-0000-0000-0000000000a1', 'super-vigencia@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Sofi Super","acepta_terminos":true}', now()),
  ('c9000000-0000-0000-0000-0000000000c1', 'mod-vigencia@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Mati Mod","acepta_terminos":true}', now()),
  ('d9000000-0000-0000-0000-0000000000d1', 'baja-vigencia@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Dani Baja","acepta_terminos":true}', now()),
  ('e9000000-0000-0000-0000-0000000000e1', 'sinrol-vigencia@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Uli Sinrol","acepta_terminos":true}', now());
insert into privado.rol_bo (usuario_id, rol, activo) values
  ('59000000-0000-0000-0000-0000000000a1', 'superadmin', true),
  ('c9000000-0000-0000-0000-0000000000c1', 'moderador', true),
  ('d9000000-0000-0000-0000-0000000000d1', 'superadmin', false);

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
create temp table ids (k text primary key, id bigint);
grant all on ids to public;

-- ---------------------------------------------------------------- estructura y permisos
select ok((select relrowsecurity from pg_class where oid = 'public.configuracion'::regclass),
  'RLS activado en configuracion');
select ok(not has_table_privilege('anon', 'public.configuracion', 'update')
          and not has_table_privilege('authenticated', 'public.configuracion', 'update')
          and not has_table_privilege('anon', 'public.configuracion', 'insert')
          and not has_table_privilege('authenticated', 'public.configuracion', 'insert')
          and not has_table_privilege('authenticated', 'public.configuracion', 'delete'),
  'anon y authenticated no escriben la configuración');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'configuracion' and cmd <> 'SELECT'),
  0, 'configuracion no tiene políticas de escritura');
select ok(not has_function_privilege('anon', 'public.bo_cambiar_vigencia_simple(uuid,integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_cambiar_vigencia_simple(uuid,integer)', 'execute')
          and not has_function_privilege('anon', 'public.bo_vigencia_simple(uuid)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_vigencia_simple(uuid)', 'execute')
          and not has_function_privilege('anon', 'public.bo_vista_previa_vigencia_simple(uuid,integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.bo_vista_previa_vigencia_simple(uuid,integer)', 'execute')
          and not has_function_privilege('anon', 'public.email_cola_leer(integer,integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.email_cola_leer(integer,integer)', 'execute')
          and not has_function_privilege('anon', 'public.email_cola_borrar(bigint)', 'execute')
          and not has_function_privilege('authenticated', 'public.email_cola_borrar(bigint)', 'execute')
          and not has_function_privilege('anon', 'public.email_cola_archivar(bigint)', 'execute')
          and not has_function_privilege('authenticated', 'public.email_cola_archivar(bigint)', 'execute'),
  'ni anon ni authenticated ejecutan las funciones de vigencia ni las de la cola de emails');
select ok(has_function_privilege('service_role', 'public.bo_cambiar_vigencia_simple(uuid,integer)', 'execute')
          and has_function_privilege('service_role', 'public.bo_vigencia_simple(uuid)', 'execute')
          and has_function_privilege('service_role', 'public.bo_vista_previa_vigencia_simple(uuid,integer)', 'execute')
          and has_function_privilege('service_role', 'public.email_cola_leer(integer,integer)', 'execute')
          and has_function_privilege('service_role', 'public.email_cola_borrar(bigint)', 'execute')
          and has_function_privilege('service_role', 'public.email_cola_archivar(bigint)', 'execute'),
  'service_role ejecuta las seis');
select ok(not has_function_privilege('authenticated', 'privado.recalcular_vencimiento_simple(integer,boolean)', 'execute')
          and not has_function_privilege('anon', 'privado.recalcular_vencimiento_simple(integer,boolean)', 'execute'),
  'el recálculo es interno');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('bo_cambiar_vigencia_simple', 'bo_vigencia_simple',
                 'bo_vista_previa_vigencia_simple', 'email_cola_leer', 'email_cola_borrar', 'email_cola_archivar')
             and p.prosecdef and 'search_path=""' = any(p.proconfig)),
  6, 'las seis son SECURITY DEFINER con search_path vacío');
select ok(not has_column_privilege('authenticated', 'public.aviso', 'vencimiento_avisado_en', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'vence_en', 'update'),
  'el anunciante no escribe vence_en ni la marca del email');
select ok(has_column_privilege('authenticated', 'public.aviso', 'renovado_en', 'update'),
  'el anunciante sí puede pedir la renovación (la fecha la pone la base)');
select ok(public.simple_dias_aviso_previo() = 7 and not has_function_privilege('anon', 'public.simple_dias_aviso_previo()', 'execute')
          and has_function_privilege('authenticated', 'public.simple_dias_aviso_previo()', 'execute'),
  'la ventana de aviso previo es de 7 días; la usa el trigger con los permisos del anunciante (anon no)');
select ok(not has_function_privilege('authenticated', 'privado.encolar_simple_por_vencer(integer)', 'execute')
          and not has_function_privilege('anon', 'privado.encolar_simple_por_vencer(integer)', 'execute'),
  'encolar los emails es interno (lo corre pg_cron)');
select is((select count(*)::int from information_schema.columns
           where table_schema = 'public' and table_name = 'auditoria' and column_name ~* '(^|_)(ip|user_?agent|ua)(_|$)'),
  0, 'la auditoría no tiene columnas de IP ni de user agent');

-- ---------------------------------------------------------------- valor inicial y límites en la tabla
select is((select simple_duracion_dias from public.configuracion), 180, 'valor inicial: 180 días');
select throws_ok($$update public.configuracion set simple_duracion_dias = 0$$, '23514', null, 'la tabla rechaza 0');
select throws_ok($$update public.configuracion set simple_duracion_dias = 366$$, '23514', null, 'la tabla rechaza 366');
select throws_ok($$update public.configuracion set simple_duracion_dias = null$$, '23502', null, 'la tabla rechaza vacío');
select lives_ok($$update public.configuracion set simple_duracion_dias = 1$$, 'la tabla acepta el mínimo (1)');
select lives_ok($$update public.configuracion set simple_duracion_dias = 365$$, 'la tabla acepta el máximo (365)');
update public.configuracion set simple_duracion_dias = 180;

-- ---------------------------------------------------------------- quién puede
select throws_ok($$select public.bo_cambiar_vigencia_simple('e9000000-0000-0000-0000-0000000000e1', 90)$$,
  '42501', 'config_sin_permiso', 'un usuario sin rol no cambia la vigencia');
select throws_ok($$select public.bo_cambiar_vigencia_simple('c9000000-0000-0000-0000-0000000000c1', 90)$$,
  '42501', 'config_sin_permiso', 'un moderador no cambia la vigencia');
select throws_ok($$select public.bo_cambiar_vigencia_simple('d9000000-0000-0000-0000-0000000000d1', 90)$$,
  '42501', 'config_sin_permiso', 'un superadmin dado de baja no cambia la vigencia');
select throws_ok($$select public.bo_cambiar_vigencia_simple(null, 90)$$,
  '42501', 'config_sin_permiso', 'sin actor no hay cambio');
select throws_ok($$select public.bo_vigencia_simple('c9000000-0000-0000-0000-0000000000c1')$$,
  '42501', 'config_sin_permiso', 'un moderador tampoco la lee desde el BackOffice');
select throws_ok($$select public.bo_vista_previa_vigencia_simple('e9000000-0000-0000-0000-0000000000e1', 90)$$,
  '42501', 'config_sin_permiso', 'ni pide la vista previa');
select is((select simple_duracion_dias from public.configuracion), 180, 'ninguno de esos intentos cambió el valor');
select is((select count(*)::int from public.auditoria where accion = 'config_simple_dias'), 0, 'y no quedó nada auditado');

-- ---------------------------------------------------------------- lectura
select is((select public.bo_vigencia_simple('59000000-0000-0000-0000-0000000000a1')
           - 'simples_vigentes'),
  '{"dias":180,"minimo":1,"maximo":365,"por_defecto":180,"ultimo_cambio":null}'::jsonb,
  'el superadmin lee 180, el rango 1–365 y que nadie lo cambió todavía');

-- ---------------------------------------------------------------- límites en la función
select throws_ok($$select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 0)$$,
  '22023', 'config_fuera_de_rango', 'el servidor rechaza 0');
select throws_ok($$select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 366)$$,
  '22023', 'config_fuera_de_rango', 'el servidor rechaza 366');
select throws_ok($$select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', -5)$$,
  '22023', 'config_fuera_de_rango', 'el servidor rechaza negativos');
select throws_ok($$select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', null)$$,
  '22023', 'config_fuera_de_rango', 'el servidor rechaza vacío');
select throws_ok($$select public.bo_vista_previa_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 366)$$,
  '22023', 'config_fuera_de_rango', 'la vista previa también valida el rango');
select is((select simple_duracion_dias from public.configuracion), 180, 'los rechazos no cambiaron el valor');

-- ---------------------------------------------------------------- avisos de prueba
update public.configuracion set limite_avisos_diarios = null;  -- el límite diario no es lo que se prueba acá
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
do $$ begin
  insert into ids select 's1', public._t_aviso('Soldador calificado');
  insert into ids select 's2', public._t_aviso('Chofer de camión pesado');
  insert into ids select 's3', public._t_aviso('Electricista industrial');
  insert into ids select 's4', public._t_aviso('Administrativo de obra');
  insert into ids select 's5', public._t_aviso('Operador de grúa');
  insert into ids select 'dd', public._t_aviso('Ingeniero de procesos');
end $$;
update public.aviso set estado = 'activa' where id in (select id from ids);
update public.aviso set estado = 'pausada' where id = (select id from ids where k = 's3');
reset role;

select is((select count(*)::int from public.aviso where vence_en = publicado_en + interval '180 days'), 6,
  'los seis nacen con vencimiento a 180 días');

-- Se les arma el pasado (sin triggers, solo para la prueba):
--   s1 publicado hoy · s2 hace 170 días · s3 (pausado) hace 120 · s4 ya vencido · s5 hace 148 días
--   dd es un Destacado: su vigencia es la propia (30 días) y no entra en la variable del Simple.
set local session_replication_role = replica;
update public.aviso set publicado_en = now() - interval '170 days', vence_en = now() + interval '10 days'
  where id = (select id from ids where k = 's2');
update public.aviso set publicado_en = now() - interval '120 days', vence_en = now() + interval '60 days'
  where id = (select id from ids where k = 's3');
update public.aviso set publicado_en = now() - interval '190 days', vence_en = now() - interval '10 days', estado = 'vencida'
  where id = (select id from ids where k = 's4');
update public.aviso set publicado_en = now() - interval '148 days', vence_en = now() + interval '32 days'
  where id = (select id from ids where k = 's5');
update public.aviso set tipo_aviso_id = (select id from public.tipo_aviso where codigo = 'destacado'),
                        publicado_en = now() - interval '10 days', vence_en = now() + interval '20 days'
  where id = (select id from ids where k = 'dd');
set local session_replication_role = origin;

-- ---------------------------------------------------------------- vista previa (no escribe)
select is((select public.bo_vista_previa_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 150)),
  '{"dias":150,"recalculados":4,"pasan_a_vencer":1}'::jsonb,
  'con 150 días cambian de fecha 4 Simple y 1 pasaría a vencer (el de hace 170 días)');
select is((select public.bo_vista_previa_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 180)),
  '{"dias":180,"recalculados":0,"pasan_a_vencer":0}'::jsonb,
  'con el valor actual (180) no cambia ni vence ninguno');
select is((select count(*)::int from public.auditoria where accion = 'config_simple_dias'), 0, 'la vista previa no audita');
select is((select vence_en::date from public.aviso where id = (select id from ids where k = 's1')),
  (current_date + 180), 'y no tocó ninguna fecha');
select is((select public.bo_vigencia_simple('59000000-0000-0000-0000-0000000000a1') ->> 'simples_vigentes'), '4',
  'el BackOffice informa 4 Simple vigentes (activos o pausados; el vencido y el Destacado no cuentan)');

-- ---------------------------------------------------------------- cambio real
select is((select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 150)),
  '{"dias":150,"antes":180,"cambio":true,"recalculados":4,"pasan_a_vencer":1}'::jsonb,
  'el superadmin pasa a 150 días y se informa el efecto');
select is((select simple_duracion_dias from public.configuracion), 150, 'el valor quedó guardado');
select ok((select vence_en = publicado_en + interval '150 days' from public.aviso where id = (select id from ids where k = 's1')),
  'el Simple de hoy vence a los 150 días');
select ok((select vence_en = publicado_en + interval '150 days' and estado = 'pausada' from public.aviso where id = (select id from ids where k = 's3')),
  'el Simple pausado también se recalculó desde su publicación');
select ok((select vence_en < now() and estado = 'activa' from public.aviso where id = (select id from ids where k = 's2')),
  'al que ya cumplió los 150 días se le puso la fecha vencida; sigue activo hasta que corra el proceso');
select is(privado.vencer_avisos(), 1, 'el proceso automático vence solo a ese');
select is((select estado::text from public.aviso where id = (select id from ids where k = 's2')), 'vencida', 'queda vencido');
select ok((select estado = 'vencida' and vence_en < now() from public.aviso where id = (select id from ids where k = 's4')),
  'el ya vencido sigue vencido');
select ok((select vence_en > now() + interval '19 days' and vence_en < now() + interval '21 days' from public.aviso where id = (select id from ids where k = 'dd')),
  'el Destacado conserva su vigencia (no entra en la variable)');
select is((select count(*)::int from public.aviso where estado = 'activa' and vence_en is null), 0, 'no queda ningún activo sin vencimiento');

-- ---------------------------------------------------------------- auditoría
select is((select count(*)::int from public.auditoria where accion = 'config_simple_dias'), 1, 'quedó una entrada de auditoría');
select is((select actor_id::text || '|' || actor_rol || '|' || entidad || '|' || entidad_id
           from public.auditoria where accion = 'config_simple_dias'),
  '59000000-0000-0000-0000-0000000000a1|superadmin|configuracion|simple_duracion_dias',
  'con quién, con qué rol y sobre qué');
select is((select antes::text || ' -> ' || despues::text from public.auditoria where accion = 'config_simple_dias'),
  '{"simple_duracion_dias": 180} -> {"simple_duracion_dias": 150}', 'con el valor anterior y el nuevo');
select ok((select ocurrido_en > now() - interval '1 minute' from public.auditoria where accion = 'config_simple_dias'), 'y cuándo');
select is((select meta from public.auditoria where accion = 'config_simple_dias'),
  '{"recalculados": 4, "pasan_a_vencer": 1}'::jsonb, 'más el efecto del cambio; nada de IP ni user agent');
select is((select public.bo_vigencia_simple('59000000-0000-0000-0000-0000000000a1') -> 'ultimo_cambio' ->> 'por'),
  'super-vigencia@example.com', 'el BackOffice muestra quién lo cambió');
select is((select public.bo_vigencia_simple('59000000-0000-0000-0000-0000000000a1') -> 'ultimo_cambio' ->> 'antes') || '>' ||
          (select public.bo_vigencia_simple('59000000-0000-0000-0000-0000000000a1') -> 'ultimo_cambio' ->> 'despues'),
  '180>150', 'y qué valor tenía antes y después');
select throws_ok($$update public.auditoria set meta = '{}'$$, '42501', null, 'la auditoría no se edita');

-- Mismo valor: no hace nada
select is((select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 150)),
  '{"dias":150,"antes":150,"cambio":false,"recalculados":0,"pasan_a_vencer":0}'::jsonb, 'repetir el mismo valor no cambia nada');
select is((select count(*)::int from public.auditoria where accion = 'config_simple_dias'), 1, 'y no genera otra entrada');

-- ---------------------------------------------------------------- avisos nuevos y trigger
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
do $$ begin insert into ids select 'nuevo', public._t_aviso('Técnico en seguridad'); end $$;
update public.aviso set estado = 'activa' where id = (select id from ids where k = 'nuevo');
select throws_ok($$update public.aviso set vence_en = now() + interval '5 years' where id = (select id from ids where k = 'nuevo')$$,
  '42501', null, 'el anunciante no puede alargar su vencimiento');
reset role;
select ok((select vence_en = publicado_en + interval '150 days' from public.aviso where id = (select id from ids where k = 'nuevo')),
  'un aviso publicado después del cambio vence a los 150 días');
select is((select (tipo_snapshot ->> 'duracion_dias')::int from public.aviso where id = (select id from ids where k = 'nuevo')),
  150, 'y la foto del tipo guarda los 150');
set local role service_role;
select lives_ok($$update public.aviso set vence_en = now() + interval '5 years' where id = (select id from ids where k = 'nuevo')$$,
  'ni siquiera la moderación puede mover vence_en a mano: la escritura se ignora');
reset role;
select ok((select vence_en = publicado_en + interval '150 days' from public.aviso where id = (select id from ids where k = 'nuevo')),
  'la fecha no se movió');

-- ---------------------------------------------------------------- email «por vencer» (cola pgmq)
-- Estado: vigencia 150. s5 vence en 2 días; s1 y «nuevo» en 150; s3 pausado; s2 y s4 vencidos.
select ok(to_regclass('pgmq.q_emails') is not null, 'existe la cola «emails»');
select ok((select relrowsecurity from pg_class where oid = 'pgmq.q_emails'::regclass)
          and (select relrowsecurity from pg_class where oid = 'pgmq.a_emails'::regclass),
  'la cola y su archivo tienen RLS activa');
select ok(not has_table_privilege('anon', 'pgmq.q_emails', 'select')
          and not has_table_privilege('authenticated', 'pgmq.q_emails', 'select')
          and not has_table_privilege('authenticated', 'pgmq.a_emails', 'select'),
  'la API pública no lee la cola');
select is(privado.encolar_simple_por_vencer(), 1,
  'se encola solo el Simple activo que vence dentro de 7 días (ni el pausado, ni los vencidos, ni el Destacado, ni los lejanos)');
select is((select message - 'vence_en' from pgmq.q_emails),
  jsonb_build_object('tipo', 'simple_por_vencer', 'aviso_id', (select id from ids where k = 's5')),
  'el mensaje lleva solo el tipo, el aviso y la fecha: nada personal');
select ok((select vencimiento_avisado_en is not null from public.aviso where id = (select id from ids where k = 's5')),
  'y el aviso queda marcado en la misma transacción');
select is(privado.encolar_simple_por_vencer(), 0, 'una segunda corrida no lo repite');
-- service_role no ve el esquema pgmq: el id del mensaje se toma antes, como postgres.
insert into ids select 'msg', msg_id from pgmq.q_emails limit 1;
set local role service_role;
select is((select datos ->> 'email' || '|' || (datos ->> 'nombre') || '|' || (datos ->> 'codigo') from public.email_cola_leer(10, 60)),
  'anunciante-vigencia@example.com|Ana Anunciante|' || (select codigo from public.aviso where id = (select id from ids where k = 's5')),
  'la app lee el destinatario y los datos del aviso al momento de enviar');
select is((select count(*)::int from public.email_cola_leer(10, 60)), 0,
  'mientras se envía, el mensaje queda oculto: otro envío no lo toma');
select ok(public.email_cola_borrar((select id from ids where k = 'msg')), 'enviado: se borra');
reset role;
select is((select count(*)::int from pgmq.q_emails), 0, 'la cola queda vacía');

-- ---------------------------------------------------------------- renovar el Simple
-- (Dentro de la prueba now() no cambia: para «pedir» de nuevo se manda otra fecha cualquiera.)
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select lives_ok($$update public.aviso set renovado_en = '2000-01-01' where id = (select id from ids where k = 's5')$$,
  'el anunciante renueva su Simple que vence en 2 días');
reset role;
select ok((select renovado_en > now() - interval '1 minute' and vence_en = renovado_en + interval '150 days'
                  and vencimiento_avisado_en is null and estado = 'activa'
           from public.aviso where id = (select id from ids where k = 's5')),
  'la base pone la fecha real (no la del cliente): los 150 días vuelven a contar desde hoy y el aviso previo se reinicia');
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$update public.aviso set renovado_en = '2001-01-01' where id = (select id from ids where k = 's5')$$,
  'P0001', 'aviso_renovacion_no_disponible', 'recién renovado, no se puede renovar de nuevo');
select throws_ok($$update public.aviso set renovado_en = now() where id = (select id from ids where k = 's1')$$,
  'P0001', 'aviso_renovacion_no_disponible', 'lejos del vencimiento no se renueva');
select throws_ok($$update public.aviso set renovado_en = now() where id = (select id from ids where k = 's3')$$,
  'P0001', 'aviso_renovacion_no_disponible', 'un aviso pausado no se renueva');
select throws_ok($$update public.aviso set renovado_en = now() where id = (select id from ids where k = 's4')$$,
  'P0001', 'aviso_renovacion_no_disponible', 'uno vencido tampoco (se republica)');
reset role;
set local session_replication_role = replica;
update public.aviso set vence_en = now() + interval '3 days' where id = (select id from ids where k = 'dd');
set local session_replication_role = origin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$update public.aviso set renovado_en = now() where id = (select id from ids where k = 'dd')$$,
  'P0001', 'aviso_renovacion_no_disponible', 'un Destacado no se renueva gratis (su renovación es un pago)');
set local request.jwt.claims = '{"sub":"e9000000-0000-0000-0000-0000000000e1","role":"authenticated"}';
update public.aviso set renovado_en = now() where id = (select id from ids where k = 's1');
reset role;
select ok((select renovado_en is null from public.aviso where id = (select id from ids where k = 's1')),
  'otra cuenta no puede renovar un aviso ajeno (RLS)');
set local role service_role;
select throws_ok($$update public.aviso set renovado_en = '2001-01-01' where id = (select id from ids where k = 's5')$$,
  'P0001', 'aviso_renovacion_no_disponible', 'la moderación no renueva en nombre del anunciante');
reset role;

-- Un email ya encolado deja de corresponder si el aviso se renueva antes de enviarlo.
set local session_replication_role = replica;
update public.aviso set vence_en = now() + interval '3 days' where id = (select id from ids where k = 's1');
set local session_replication_role = origin;
select is(privado.encolar_simple_por_vencer(), 1, 'el que ahora vence en 3 días entra a la cola');
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
update public.aviso set renovado_en = now() where id = (select id from ids where k = 's1');
reset role;
select ok((select datos is null from public.email_cola_leer(10, 60)),
  'si se renovó antes del envío, el mensaje llega sin datos: la app lo descarta sin mandar nada');
select ok(public.email_cola_archivar((select msg_id from pgmq.q_emails limit 1)), 'un mensaje se puede archivar');
select is((select count(*)::int from pgmq.a_emails), 1, 'y queda en el archivo de la cola para revisarlo');

-- El recálculo respeta la renovación: cuenta desde la última renovación, no desde la publicación.
select is((select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 160) ->> 'cambio'), 'true',
  'el superadmin pasa a 160 días');
select ok((select vence_en = renovado_en + interval '160 days' from public.aviso where id = (select id from ids where k = 's5')),
  'el Simple renovado vence 160 días después de su renovación');
select ok((select vence_en = publicado_en + interval '160 days' from public.aviso where id = (select id from ids where k = 'nuevo')),
  'el que no se renovó, 160 días después de su publicación');

-- Republicar empieza de cero: la renovación anterior no cuenta.
set local session_replication_role = replica;
update public.aviso set estado = 'vencida', vence_en = now() - interval '1 day' where id = (select id from ids where k = 's5');
set local session_replication_role = origin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
update public.aviso set estado = 'activa' where id = (select id from ids where k = 's5');
reset role;
select ok((select renovado_en is null and vence_en = publicado_en + interval '160 days' and publicado_en > now() - interval '1 minute'
           from public.aviso where id = (select id from ids where k = 's5')),
  'al republicar se borra la renovación y los días cuentan desde la nueva publicación');

-- ---------------------------------------------------------------- dato viejo incompleto
-- Un Simple activo con el contenido incompleto (de antes de las reglas de hoy) no puede frenar el
-- cambio de vigencia ni el encolado del email: el sistema solo mueve las fechas.
set local session_replication_role = replica;
update public.aviso set titulo = 'x', descripcion_html = '<p>corto</p>', descripcion_texto = 'corto',
                        vence_en = now() + interval '2 days', vencimiento_avisado_en = null
  where id = (select id from ids where k = 'nuevo');
set local session_replication_role = origin;
select is(privado.encolar_simple_por_vencer(), 1,
  'encolar el email funciona aunque el Simple tenga contenido incompleto');
select lives_ok($$select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 140)$$,
  'cambiar la vigencia funciona aunque haya un Simple activo con contenido incompleto');
select ok((select vence_en = publicado_en + interval '140 days' from public.aviso where id = (select id from ids where k = 'nuevo')),
  'y ese aviso también quedó recalculado');
select is((select titulo from public.aviso where id = (select id from ids where k = 'nuevo')), 'x',
  'el recálculo no tocó el contenido del aviso');

set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.aviso where id = (select id from ids where k = 's5')), 1,
  'el anunciante sigue viendo su aviso (RLS intacta)');
reset role;

select * from finish();
rollback;
