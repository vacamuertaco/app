begin;
select plan(74);

-- T109: vencimiento del aviso Simple editable desde BackOffice › Configuración.
-- RLS y permisos, límites (mínimo y máximo), valor inicial, auditoría, recálculo de los Simple ya
-- publicados, vista previa, trigger de aviso y cola del email «por vencer». Todo se revierte al final.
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
          and not has_function_privilege('anon', 'public.simple_por_vencer(integer,integer)', 'execute')
          and not has_function_privilege('authenticated', 'public.simple_por_vencer(integer,integer)', 'execute')
          and not has_function_privilege('anon', 'public.simple_marcar_avisados(bigint[])', 'execute')
          and not has_function_privilege('authenticated', 'public.simple_marcar_avisados(bigint[])', 'execute'),
  'ni anon ni authenticated ejecutan las funciones de vigencia');
select ok(has_function_privilege('service_role', 'public.bo_cambiar_vigencia_simple(uuid,integer)', 'execute')
          and has_function_privilege('service_role', 'public.bo_vigencia_simple(uuid)', 'execute')
          and has_function_privilege('service_role', 'public.bo_vista_previa_vigencia_simple(uuid,integer)', 'execute')
          and has_function_privilege('service_role', 'public.simple_por_vencer(integer,integer)', 'execute')
          and has_function_privilege('service_role', 'public.simple_marcar_avisados(bigint[])', 'execute'),
  'service_role ejecuta las cinco');
select ok(not has_function_privilege('authenticated', 'privado.recalcular_vencimiento_simple(integer,boolean)', 'execute')
          and not has_function_privilege('anon', 'privado.recalcular_vencimiento_simple(integer,boolean)', 'execute'),
  'el recálculo es interno');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.proname in ('bo_cambiar_vigencia_simple', 'bo_vigencia_simple',
                 'bo_vista_previa_vigencia_simple', 'simple_por_vencer', 'simple_marcar_avisados')
             and p.prosecdef and 'search_path=""' = any(p.proconfig)),
  5, 'las cinco son SECURITY DEFINER con search_path vacío');
select ok(not has_column_privilege('authenticated', 'public.aviso', 'vencimiento_avisado_en', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'vence_en', 'update'),
  'el anunciante no escribe vence_en ni la marca del email');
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

-- ---------------------------------------------------------------- email «por vencer»
select is((select array_agg(aviso_id order by aviso_id) from public.simple_por_vencer(3, 100)),
  array[(select id from ids where k = 's5')],
  'solo el Simple que vence en 2 días entra a la cola de 3 días (ni el vencido, ni el Destacado, ni los lejanos)');
select is((select email from public.simple_por_vencer(3, 100) limit 1), 'anunciante-vigencia@example.com',
  'el email es el de la cuenta del anunciante');
select is((select count(*)::int from public.simple_por_vencer(1, 100)), 0, 'con 1 día de anticipación todavía no');
select is(public.simple_marcar_avisados(array[(select id from ids where k = 's5'), (select id from ids where k = 's2')]), 1,
  'marcar avisados registra solo al activo que faltaba avisar (el vencido no)');
select is((select count(*)::int from public.simple_por_vencer(3, 100)), 0, 'ya no se repite');
select is(public.simple_marcar_avisados(array[(select id from ids where k = 's5')]), 0, 'marcar de nuevo no hace nada');
select is((select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 149) ->> 'recalculados'), '4',
  'un nuevo cambio recalcula los cuatro Simple vigentes (el vencido ya no cuenta)');
select is((select count(*)::int from public.simple_por_vencer(3, 100)), 1,
  'y al cambiar la fecha el aviso previo vuelve a corresponder');
set local role authenticated;
set local request.jwt.claims = '{"sub":"a9000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.aviso where id = (select id from ids where k = 's5')), 1,
  'el anunciante sigue viendo su aviso (RLS intacta)');
reset role;

-- ---------------------------------------------------------------- dato viejo incompleto
-- Un Simple activo con el contenido incompleto (de antes de las reglas de hoy) no puede frenar el
-- cambio de vigencia ni la marca del email: el sistema solo mueve las fechas.
set local session_replication_role = replica;
update public.aviso set titulo = 'x', descripcion_html = '<p>corto</p>', descripcion_texto = 'corto'
  where id = (select id from ids where k = 's1');
set local session_replication_role = origin;
select lives_ok($$select public.bo_cambiar_vigencia_simple('59000000-0000-0000-0000-0000000000a1', 140)$$,
  'cambiar la vigencia funciona aunque haya un Simple activo con contenido incompleto');
select ok((select vence_en = publicado_en + interval '140 days' from public.aviso where id = (select id from ids where k = 's1')),
  'y ese aviso también quedó recalculado');
select is((select titulo from public.aviso where id = (select id from ids where k = 's1')), 'x',
  'el recálculo no tocó el contenido del aviso');
select lives_ok($$select public.simple_marcar_avisados(array[(select id from ids where k = 's1')])$$,
  'marcar avisados tampoco se frena por contenido incompleto');

select * from finish();
rollback;
