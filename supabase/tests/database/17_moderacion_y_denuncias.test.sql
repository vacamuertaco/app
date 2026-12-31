begin;
select plan(86);

-- T76 + T82: «Denunciar» y moderación mínima. Alta de reportes (única puerta, repetidos que responden igual),
-- permisos (SuperAdmin con aal2), pausar / reactivar / eliminar, motivo visible para el anunciante, bloqueo
-- que sobrevive al vencimiento, listados por cursor y auditoría. Todo se revierte al final.
--   A = anunciante · B = otro anunciante · C = superadmin · D = moderador (sin acceso) · E = superadmin inactivo

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a7000000-0000-0000-0000-0000000000a1', 'anunciante-a-mod@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Ana Anunciante","acepta_terminos":true}', now()),
  ('b7000000-0000-0000-0000-0000000000b1', 'anunciante-b-mod@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto Otro","acepta_terminos":true}', now()),
  ('c7000000-0000-0000-0000-0000000000c1', 'super-mod@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Carla Super","acepta_terminos":true}', now()),
  ('d7000000-0000-0000-0000-0000000000d1', 'moderador-mod@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Dani Mod","acepta_terminos":true}', now()),
  ('e7000000-0000-0000-0000-0000000000e1', 'inactivo-mod@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Eva Baja","acepta_terminos":true}', now());
insert into privado.rol_bo (usuario_id, rol, activo) values
  ('c7000000-0000-0000-0000-0000000000c1', 'superadmin', true),
  ('d7000000-0000-0000-0000-0000000000d1', 'moderador', true),
  ('e7000000-0000-0000-0000-0000000000e1', 'superadmin', false);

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
create temp table rep (k text primary key, resultado text, codigo text);
grant all on rep to public;
create function public._t_id(p_k text) returns bigint language sql stable as $$ select id from ids where k = p_k $$;
grant execute on function public._t_id(text) to public;

update public.configuracion set limite_avisos_diarios = null;

set local role authenticated;
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
do $$ begin
  insert into ids select 'e1', public._t_aviso('Zunchador de prueba uno');
  insert into ids select 'e2', public._t_aviso('Zunchador de prueba dos');
  insert into ids select 'e3', public._t_aviso('Zunchador 100% perforación');
  insert into ids select 'e4', public._t_aviso('Zunchador de prueba cuatro');
  insert into ids select 'bo', public._t_aviso('Zunchador en borrador');
end $$;
update public.aviso set estado = 'activa' where id in (select id from ids where k like 'e_');
reset role;

-- ---------------------------------------------------------------- estructura y permisos
select ok((select relrowsecurity from pg_class where oid = 'public.reporte_aviso'::regclass), 'reporte_aviso tiene RLS activa');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'reporte_aviso'), 0,
  'reporte_aviso no tiene políticas: nadie lee ni escribe directo');
select is((select count(*)::int
           from unnest(array['anon', 'authenticated', 'service_role']) r, unnest(array['select', 'insert', 'update', 'delete']) p
           where has_table_privilege(r, 'public.reporte_aviso', p)), 0,
  'ni anon, ni authenticated, ni service_role tienen permisos sobre la tabla');
select is((select count(*)::int from information_schema.columns
           where table_schema = 'public' and table_name = 'reporte_aviso' and column_name ~ '(^|_)(ip|user_agent|agente)(_|$)'), 0,
  'reporte_aviso no guarda IP ni agente');
select ok(has_function_privilege('service_role', 'public.reporte_aviso_crear(bigint,text,text,text)', 'execute')
          and not has_function_privilege('anon', 'public.reporte_aviso_crear(bigint,text,text,text)', 'execute')
          and not has_function_privilege('authenticated', 'public.reporte_aviso_crear(bigint,text,text,text)', 'execute'),
  'reporte_aviso_crear: solo el servidor (service_role)');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public'
             and p.proname in ('bo_listar_avisos', 'bo_moderar_aviso', 'bo_listar_reportes', 'bo_descartar_reporte', 'bo_contar_reportes_abiertos')
             and p.prosecdef and 'search_path=""' = any(p.proconfig)
             and has_function_privilege('authenticated', p.oid, 'execute')
             and not has_function_privilege('anon', p.oid, 'execute')
             and not has_function_privilege('service_role', p.oid, 'execute')), 5,
  'las cinco del BackOffice: SECURITY DEFINER, search_path vacío y se llaman solo con una sesión');
select ok(not has_column_privilege('anon', 'public.aviso', 'moderacion_motivo', 'select')
          and has_column_privilege('authenticated', 'public.aviso', 'moderacion_motivo', 'select')
          and not has_column_privilege('authenticated', 'public.aviso', 'moderacion_motivo', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'moderacion_motivo', 'insert'),
  'el motivo: el dueño lo lee y no lo escribe; anon no lo lee');
select ok(not exists (select 1 from information_schema.columns
                      where table_schema = 'public' and table_name = 'aviso_publico' and column_name = 'moderacion_motivo'),
  'la vista pública no expone el motivo');

-- ---------------------------------------------------------------- alta de reportes
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';
select throws_ok($$select * from public.reporte_aviso$$, '42501', null, 'anon no lee reportes');
select throws_ok($$insert into public.reporte_aviso (aviso_id, motivo, descripcion) values (1, 'falso', 'Una descripción larga')$$,
  '42501', null, 'anon no inserta reportes');
select throws_ok($$select * from public.reporte_aviso_crear(1, 'falso', 'Una descripción larga', null)$$, '42501', null,
  'anon no llama a la función de alta');
reset role;

set local role service_role;
insert into rep select 'r1', * from public.reporte_aviso_crear(public._t_id('e1'), 'pide_dinero', '  Me pidieron plata por WhatsApp.  ', '  Denuncia@Example.com ');
insert into rep select 'r1_mail', * from public.reporte_aviso_crear(public._t_id('e1'), 'otro', 'Otro texto completamente distinto', 'denuncia@example.com');
insert into rep select 'r1_texto', * from public.reporte_aviso_crear(public._t_id('e1'), 'falso', 'me pidieron   PLATA por whatsapp.', null);
insert into rep select 'r2', * from public.reporte_aviso_crear(public._t_id('e1'), 'falso', 'La empresa no existe, llamé y no la conocen', null);
insert into rep select 'r3', * from public.reporte_aviso_crear(public._t_id('e2'), 'ofensivo', 'Tiene frases discriminatorias en el texto', 'denuncia@example.com');
insert into rep select 'r4', * from public.reporte_aviso_crear(public._t_id('e3'), 'no_disponible', 'Ya cubrieron el puesto hace un mes', null);
insert into rep select 'borrador', * from public.reporte_aviso_crear(public._t_id('bo'), 'falso', 'Un texto suficientemente largo', null);
insert into rep select 'inexistente', * from public.reporte_aviso_crear(999999999, 'falso', 'Un texto suficientemente largo', null);
insert into rep select 'corta', * from public.reporte_aviso_crear(public._t_id('e1'), 'falso', 'corta', null);
insert into rep select 'motivo', * from public.reporte_aviso_crear(public._t_id('e1'), 'inventado', 'Un texto suficientemente largo', null);
insert into rep select 'email', * from public.reporte_aviso_crear(public._t_id('e1'), 'falso', 'Un texto suficientemente largo dos', 'sin-arroba');
reset role;

select ok((select resultado = 'ok' and codigo ~ '^R-[0-9]{4,}$' from rep where k = 'r1'), 'el alta devuelve ok y un número R-xxxx');
select is((select motivo || '|' || descripcion || '|' || email || '|' || estado from public.reporte_aviso
           where codigo = (select codigo from rep where k = 'r1')),
  'pide_dinero|Me pidieron plata por WhatsApp.|denuncia@example.com|abierto', 'guarda los datos recortados y el email en minúsculas');
select is((select count(*)::int from rep where k in ('r1_mail', 'r1_texto') and resultado = 'ok' and codigo ~ '^R-[0-9]{4,}$'), 2,
  'los repetidos (mismo email o mismo texto) responden igual que un alta');
select is((select count(distinct codigo)::int from rep where k in ('r1', 'r1_mail', 'r1_texto')), 3,
  'y con un número propio: no se nota que es repetido');
select is((select count(*)::int from public.reporte_aviso r
           where r.codigo in (select codigo from rep where k in ('r1_mail', 'r1_texto'))
             and r.estado = 'repetido' and r.descripcion is null and r.email is null
             and r.repetido_de = (select id from public.reporte_aviso where codigo = (select codigo from rep where k = 'r1'))), 2,
  'quedan como filas mínimas que apuntan al reporte original, sin datos');
select is((select estado from public.reporte_aviso where codigo = (select codigo from rep where k = 'r3')), 'abierto',
  'el mismo email puede denunciar otro aviso');
select is((select string_agg(resultado, ',' order by k) from rep where k in ('borrador', 'inexistente')),
  'aviso_no_activo,aviso_no_activo', 'solo se denuncian avisos publicados');
select is((select string_agg(resultado, ',' order by k) from rep where k in ('corta', 'motivo', 'email')), 'datos,datos,datos',
  'la base rechaza una descripción corta, un motivo inventado y un email inválido');
select throws_ok($$insert into public.reporte_aviso (aviso_id, motivo, estado, descripcion) values (public._t_id('e1'), 'falso', 'descartado', 'Un texto suficientemente largo')$$,
  '23514', null, 'un reporte cerrado tiene fecha de cierre');

-- ---------------------------------------------------------------- quién puede moderar
set local role authenticated;
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'pausar', 'Motivo de prueba')$$, '42501', 'moderacion_sin_permiso',
  'un anunciante no modera');
select throws_ok($$select * from public.bo_listar_avisos()$$, '42501', 'moderacion_sin_permiso', 'ni lista los avisos del sitio');
select throws_ok($$select * from public.bo_listar_reportes()$$, '42501', 'moderacion_sin_permiso', 'ni los reportes');
select throws_ok($$select public.bo_descartar_reporte(1)$$, '42501', 'moderacion_sin_permiso', 'ni descarta');
select throws_ok($$select public.bo_contar_reportes_abiertos()$$, '42501', 'moderacion_sin_permiso', 'ni cuenta');
set local request.jwt.claims = '{"sub":"c7000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal1"}';
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'pausar', 'Motivo de prueba')$$, '42501', 'moderacion_sin_permiso',
  'un superadmin sin el segundo factor (aal1) no modera');
set local request.jwt.claims = '{"sub":"d7000000-0000-0000-0000-0000000000d1","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'pausar', 'Motivo de prueba')$$, '42501', 'moderacion_sin_permiso',
  'otro rol del BackOffice tampoco');
set local request.jwt.claims = '{"sub":"e7000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'pausar', 'Motivo de prueba')$$, '42501', 'moderacion_sin_permiso',
  'un superadmin inactivo tampoco');
reset role;
set local role anon;
select throws_ok($$select public.bo_moderar_aviso(1, 'pausar', 'Motivo de prueba')$$, '42501', null, 'anon no ejecuta la función');
reset role;

-- ---------------------------------------------------------------- listados
set local role authenticated;
set local request.jwt.claims = '{"sub":"c7000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}';
select is(public.bo_contar_reportes_abiertos(), 4, 'cuenta los abiertos, sin los repetidos');
select is((select array_agg(l.id order by l.ord) from (select b.id, b.ordinality as ord from public.bo_listar_avisos(null, 'zunchador') with ordinality b) l),
  (select array_agg(id order by id desc) from ids), 'busca por título (sin mayúsculas) y ordena del más nuevo al más viejo');
select is((select array_agg(id) from public.bo_listar_avisos(null, '100%')), array[public._t_id('e3')], 'el % de la búsqueda no es un comodín');
select is((select array_agg(id) from public.bo_listar_avisos(null, 'zunchador 100% perforacion')), array[public._t_id('e3')], 'ignora las tildes');
select is((select array_agg(id) from public.bo_listar_avisos(null, '#vm-' || lpad(public._t_id('e2')::text, 4, '0'))), array[public._t_id('e2')],
  'busca por código, con # y en minúsculas');
select is((select array_agg(id) from public.bo_listar_avisos('borrador', 'zunchador')), array[public._t_id('bo')], 'filtra por estado');
select is((select array_agg(b.id order by b.id desc) || array[max(b.total), max(b.antes)] from public.bo_listar_avisos(null, 'zunchador', null, 'despues', 2) b),
  array[public._t_id('bo'), public._t_id('e4'), 5, 0], 'primera página: 2 de 5, ninguno antes');
select is((select array_agg(b.id order by b.id desc) || array[max(b.total), max(b.antes)] from public.bo_listar_avisos(null, 'zunchador', public._t_id('e4'), 'despues', 2) b),
  array[public._t_id('e3'), public._t_id('e2'), 5, 2], 'página siguiente por cursor');
select is((select array_agg(b.id order by b.id desc) from public.bo_listar_avisos(null, 'zunchador', public._t_id('e3'), 'antes', 2) b),
  array[public._t_id('bo'), public._t_id('e4')], 'página anterior por cursor');
select is((select reportes_abiertos from public.bo_listar_avisos(null, 'zunchador de prueba uno')), 2, 'cuenta los reportes abiertos del aviso');
select throws_ok($$select * from public.bo_listar_avisos('cualquiera')$$, '22023', 'moderacion_filtro_invalido', 'un estado inválido es un error claro');
select is((select count(*)::int from public.bo_listar_reportes(null, null, 'zunchador')), 4, 'la bandeja no muestra los repetidos');
select is((select array_agg(codigo) from public.bo_listar_reportes(null, null, (select codigo from rep where k = 'r1_mail'))),
  array[(select codigo from rep where k = 'r1')], 'al buscar el número de un repetido aparece el original');
select is((select array_agg(codigo) from public.bo_listar_reportes(null, 'ofensivo', 'zunchador')), array[(select codigo from rep where k = 'r3')],
  'filtra por motivo');
select is((select email from public.bo_listar_reportes(null, null, (select codigo from rep where k = 'r1'))), 'denuncia@example.com',
  'el SuperAdmin ve el email de quien denunció');

-- ---------------------------------------------------------------- pausar
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'pausar', '   ')$$, '22023', 'moderacion_motivo', 'sin motivo no se pausa');
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'eliminar', null)$$, '22023', 'moderacion_motivo', 'sin motivo no se elimina');
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'borrar', 'Motivo de prueba')$$, '22023', 'moderacion_accion_invalida', 'solo pausar, reactivar o eliminar');
select throws_ok($$select public.bo_moderar_aviso(999999999, 'pausar', 'Motivo de prueba')$$, 'P0002', 'aviso_no_existe', 'el aviso tiene que existir');
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'reactivar', 'Motivo de prueba')$$, 'P0001', 'moderacion_estado', 'no se reactiva lo que está activo');
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e1'), 'pausar', 'Lo denunció Denuncia@example.com')$$, '22023', 'moderacion_motivo_datos',
  'el motivo no puede incluir el email de quien denunció');
select is(public.bo_moderar_aviso(public._t_id('e1'), 'pausar', '  Pide dinero por adelantado  ') ->> 'estado', 'pausada', 'pausa el aviso');
reset role;
select is((select estado::text || '|' || pausada_por || '|' || moderacion_motivo from public.aviso where id = public._t_id('e1')),
  'pausada|moderacion|Pide dinero por adelantado', 'queda pausado por la moderación, con el motivo');
select is((select count(*)::int from public.aviso_publico where id = public._t_id('e1')), 0, 'deja de ser público');
select is((select count(*)::int from public.reporte_aviso where aviso_id = public._t_id('e1') and estado = 'pausado' and cerrado_en is not null
             and cerrado_por = 'c7000000-0000-0000-0000-0000000000c1'), 2, 'cierra todos los reportes abiertos del aviso');
select is((select estado from public.reporte_aviso where codigo = (select codigo from rep where k = 'r3')), 'abierto', 'los de otros avisos siguen abiertos');
select ok((select actor_id = 'c7000000-0000-0000-0000-0000000000c1' and actor_rol = 'superadmin'
                  and antes ->> 'estado' = 'activa' and despues ->> 'estado' = 'pausada'
                  and meta ->> 'motivo' = 'Pide dinero por adelantado' and jsonb_array_length(meta -> 'reportes_cerrados') = 2
           from public.auditoria where accion = 'aviso_pausar' and entidad = 'aviso' and entidad_id = public._t_id('e1')::text),
  'la auditoría guarda quién, antes, después, motivo y reportes');
select is((select count(*)::int from public.auditoria where concat(antes, despues, meta) like '%denuncia@example.com%'), 0,
  'la auditoría no guarda datos de quien denunció');
select is(coalesce(nullif(current_setting('vm.actor', true), ''), 'limpio'), 'limpio', 'la marca de actor no queda puesta en la transacción');

-- El anunciante lo ve, con el motivo, y no lo puede reactivar ni tocar el motivo.
set local role authenticated;
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select moderacion_motivo from public.aviso where id = public._t_id('e1')), 'Pide dinero por adelantado', 'el dueño lee el motivo');
select throws_ok($$update public.aviso set estado = 'activa' where id = public._t_id('e1')$$, 'P0001', 'aviso_pausado_por_moderacion',
  'el dueño no lo reactiva');
select throws_ok($$update public.aviso set moderacion_motivo = null where id = public._t_id('e1')$$, '42501', null, 'el dueño no cambia el motivo');
select lives_ok($$update public.aviso set titulo = 'Zunchador de prueba uno bis' where id = public._t_id('e1')$$, 'sí puede editar el contenido');
select is((select estado::text || '|' || moderacion_motivo from public.aviso where id = public._t_id('e1')), 'pausada|Pide dinero por adelantado',
  'y editarlo no levanta la pausa ni borra el motivo');
-- Declararse «moderación» no sirve: el actor sale del rol de la conexión.
do $$ begin perform set_config('vm.actor', 'moderacion', true); end $$;
select throws_ok($$update public.aviso set estado = 'activa' where id = public._t_id('e1')$$, 'P0001', 'aviso_pausado_por_moderacion',
  'un anunciante no se hace pasar por la moderación');
do $$ begin perform set_config('vm.actor', '', true); end $$;
set local request.jwt.claims = '{"sub":"b7000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
select is((select count(*)::int from public.aviso where id = public._t_id('e1')), 0, 'otro anunciante no ve el aviso ni el motivo');
reset role;

-- ---------------------------------------------------------------- el bloqueo sobrevive al vencimiento
set local session_replication_role = replica;
update public.aviso set vence_en = now() - interval '1 minute' where id = public._t_id('e1');
set local session_replication_role = origin;
select is(privado.vencer_avisos(), 1, 'un aviso pausado por la moderación también vence');
select is((select estado::text || '|' || pausada_por || '|' || moderacion_motivo from public.aviso where id = public._t_id('e1')),
  'vencida|moderacion|Pide dinero por adelantado', 'vencido, conserva el bloqueo y el motivo');
set local role authenticated;
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select throws_ok($$update public.aviso set estado = 'activa' where id = public._t_id('e1')$$, 'P0001', 'aviso_pausado_por_moderacion',
  'el dueño no lo puede republicar');
set local request.jwt.claims = '{"sub":"c7000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}';
select is(public.bo_moderar_aviso(public._t_id('e1'), 'reactivar', 'Corrigió el texto del aviso') ->> 'estado', 'activa', 'la moderación lo reactiva');
reset role;
select ok((select estado = 'activa' and pausada_por is null and moderacion_motivo is null and vence_en > now() from public.aviso where id = public._t_id('e1')),
  'queda activo, vigente, sin bloqueo ni motivo');
select is((select meta ->> 'motivo' from public.auditoria where accion = 'aviso_reactivar' and entidad_id = public._t_id('e1')::text),
  'Corrigió el texto del aviso', 'el motivo de la reactivación queda en la auditoría');

-- ---------------------------------------------------------------- lo que pausó el anunciante
set local role authenticated;
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
update public.aviso set estado = 'pausada' where id = public._t_id('e4');
set local request.jwt.claims = '{"sub":"c7000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}';
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e4'), 'reactivar', 'Motivo de prueba')$$, 'P0001', 'moderacion_estado',
  'la moderación no reactiva lo que pausó el propio anunciante');

-- ---------------------------------------------------------------- descartar
select is(public.bo_descartar_reporte((select id from public.bo_listar_reportes(null, 'no_disponible', 'zunchador'))) ->> 'aviso_estado', 'activa',
  'descarta el reporte y el aviso sigue publicado');
select throws_ok($$select public.bo_descartar_reporte((select id from public.bo_listar_reportes(null, 'no_disponible', 'zunchador')))$$,
  'P0001', 'moderacion_estado', 'no se descarta dos veces');
select throws_ok($$select public.bo_descartar_reporte(999999999)$$, 'P0002', 'reporte_no_existe', 'el reporte tiene que existir');

-- ---------------------------------------------------------------- eliminar desde un reporte
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e3'), 'eliminar', 'Motivo de prueba',
                     (select id from public.bo_listar_reportes(null, 'ofensivo', 'zunchador')))$$,
  'P0002', 'reporte_no_existe', 'el reporte tiene que ser de ese aviso');
select is(public.bo_moderar_aviso(public._t_id('e2'), 'eliminar', 'Contenido discriminatorio',
            (select id from public.bo_listar_reportes(null, 'ofensivo', 'zunchador'))) ->> 'estado', 'eliminada', 'elimina el aviso');
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e2'), 'eliminar', 'Motivo de prueba')$$, 'P0001', 'moderacion_estado',
  'un aviso eliminado no se vuelve a eliminar');
select throws_ok($$select public.bo_moderar_aviso(public._t_id('e2'), 'reactivar', 'Motivo de prueba')$$, 'P0001', 'moderacion_estado',
  'ni se reactiva');
select ok((select jsonb_array_length(historial) >= 1 and historial -> -1 ->> 'accion' = 'aviso_eliminar'
           from public.bo_listar_avisos('eliminada', 'zunchador')), 'el detalle trae el historial de moderación');
reset role;
select ok((select estado = 'eliminada' and eliminado_en is not null and moderacion_motivo = 'Contenido discriminatorio' from public.aviso where id = public._t_id('e2')),
  'es un borrado lógico: la fila sigue, con el motivo');
select is((select estado from public.reporte_aviso where codigo = (select codigo from rep where k = 'r3')), 'resuelto', 'el reporte queda resuelto');
select is((select meta ->> 'reporte' from public.auditoria where accion = 'aviso_eliminar' and entidad_id = public._t_id('e2')::text),
  (select codigo from rep where k = 'r3'), 'la auditoría dice desde qué reporte se decidió');
select is((select count(*)::int from public.auditoria where accion = 'reporte_descartar' and actor_id = 'c7000000-0000-0000-0000-0000000000c1'), 1,
  'el descarte también queda auditado');
set local role authenticated;
set local request.jwt.claims = '{"sub":"a7000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select moderacion_motivo from public.aviso where id = public._t_id('e2')), 'Contenido discriminatorio',
  'el dueño ve por qué se eliminó');
-- Si lo elimina el propio anunciante no hay motivo de moderación.
update public.aviso set estado = 'eliminada' where id = public._t_id('e4');
select ok((select estado = 'eliminada' and moderacion_motivo is null from public.aviso where id = public._t_id('e4')),
  'un aviso que elimina su dueño no figura como eliminado por la moderación');
reset role;

select * from finish();
rollback;
