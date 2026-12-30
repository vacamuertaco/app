begin;
select plan(56);

-- T63 · PR 5B: bandeja de Interesados. Vista `interesado` (RLS de quien consulta, IDOR entre anunciantes),
-- filtros, búsqueda sin acentos ni comodines, paginación por cursor, contador de nuevos, avisos eliminados
-- ocultos y cambio de estado (única puerta: contacto_cambiar_estado). Todo se revierte al final.
--   A = anunciante dueño de los avisos · B = otro anunciante

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a6000000-0000-0000-0000-0000000000a1', 'anunciante-a-interesados@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Ana Anunciante","acepta_terminos":true}', now()),
  ('b6000000-0000-0000-0000-0000000000b1', 'anunciante-b-interesados@example.com', '{"provider":"email"}',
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
create function public._t_crear(p_aviso bigint, p_medio text, p_nombre text, p_email text, p_tel text, p_msj text,
                                p_huella text)
returns bigint language sql as $$
  select contacto_id from public.contacto_crear(p_aviso, p_medio, p_nombre, p_email, p_tel, p_msj, p_huella,
                                                '[]'::jsonb, null, null, null, 1000, 86400)
$$;
grant execute on function public._t_crear(bigint, text, text, text, text, text, text) to public;
create temp table ids (k text primary key, id bigint);
grant all on ids to public;
create temp table pag (k text primary key, ids bigint[]);
grant all on pag to public;

update public.configuracion set limite_avisos_diarios = null;

-- ---------------------------------------------------------------- avisos
set local role authenticated;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
do $$ begin
  insert into ids select 'e1', public._t_aviso('Soldador calificado');
  insert into ids select 'e2', public._t_aviso('Operador de perforación');
  insert into ids select 'e3', public._t_aviso('Chofer de camión');       -- se elimina
end $$;
update public.aviso set estado = 'activa' where id in (select id from ids);
reset role;
set local request.jwt.claims = '{"sub":"b6000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
set local role authenticated;
do $$ begin insert into ids select 'eb', public._t_aviso('Técnico en seguridad'); end $$;
update public.aviso set estado = 'activa' where id = (select id from ids where k = 'eb');
reset role;
-- Un aviso de Servicios (otra sección) del anunciante A, armado sin triggers solo para la prueba.
set local session_replication_role = replica;
insert into public.aviso (anunciante_id, seccion_id, estado, titulo, publicado_en, contacto_email, nombre_anunciante)
select 'a6000000-0000-0000-0000-0000000000a1', s.id, 'activa', 'Plomero matriculado', now(), 'plomero@example.com', 'Plomería Añelo'
from public.seccion s where s.slug = 'servicios';
set local session_replication_role = origin;
insert into ids select 'sv', id from public.aviso where titulo = 'Plomero matriculado';

-- ---------------------------------------------------------------- contactos (service_role = el servidor)
set local role service_role;
insert into ids select 'c1', public._t_crear((select id from ids where k = 'e1'), 'postulacion', 'María Pérez',  'maria@example.com',  '2995550301', 'Tengo experiencia soldando en yacimiento.', 'm1');
insert into ids select 'c2', public._t_crear((select id from ids where k = 'e1'), 'postulacion', 'José Núñez',   'jose@example.com',   '2995550302', 'Soldador con 100% de disponibilidad_total.', 'm2');
insert into ids select 'c3', public._t_crear((select id from ids where k = 'e2'), 'postulacion', 'Lucas Ferreyra', 'lucas@example.com', '2995550303', 'Curso de control de pozos vigente.', 'm3');
insert into ids select 'c4', public._t_crear((select id from ids where k = 'sv'), 'formulario',  'Compras Norte', 'compras@example.com', null, 'Necesitamos presupuesto para tres bombas.', 'm4');
insert into ids select 'c5', public._t_crear((select id from ids where k = 'e3'), 'postulacion', 'Pablo Ortiz',   'pablo@example.com',  '2995550305', 'Tengo carnet profesional.', 'm5');
insert into ids select 'cb', public._t_crear((select id from ids where k = 'eb'), 'postulacion', 'Persona de B',  'personab@example.com', '2995550399', 'Mensaje para B.', 'mb');
reset role;
-- Fechas fijas: c1 y c2 comparten el instante (desempata el id); c3 más viejo; c4 más nuevo.
update public.contacto set creado_en = '2026-12-10 10:00:00.123456+00' where id = (select id from ids where k = 'c1');
update public.contacto set creado_en = '2026-12-10 10:00:00.123456+00' where id = (select id from ids where k = 'c2');
update public.contacto set creado_en = '2026-12-09 09:00:00+00'        where id = (select id from ids where k = 'c3');
update public.contacto set creado_en = '2026-12-11 11:00:00+00'        where id = (select id from ids where k = 'c4');
update public.contacto set creado_en = '2026-12-08 08:00:00+00'        where id = (select id from ids where k = 'c5');
update public.contacto set creado_en = '2026-12-12 12:00:00+00'        where id = (select id from ids where k = 'cb');

-- ---------------------------------------------------------------- estructura y permisos
select ok((select coalesce('security_invoker=true' = any(reloptions), false) from pg_class where oid = 'public.interesado'::regclass),
  'la vista interesado es security_invoker: corre con la RLS de quien consulta');
select ok(not exists (select 1 from information_schema.columns
                      where table_schema = 'public' and table_name = 'interesado'
                        and column_name in ('cv_ruta', 'huella_mensaje', 'anunciante_id')),
  'la vista no expone la ruta del CV, la huella ni el anunciante');
select ok(not has_table_privilege('anon', 'public.interesado', 'select')
          and has_table_privilege('authenticated', 'public.interesado', 'select')
          and not has_table_privilege('authenticated', 'public.interesado', 'insert')
          and not has_table_privilege('authenticated', 'public.interesado', 'update')
          and not has_table_privilege('authenticated', 'public.interesado', 'delete'),
  'interesado: anon no la lee y authenticated solo la lee');
select ok(not has_function_privilege('anon', 'public.interesados_buscar(integer,bigint,text,text,timestamptz,bigint,integer)', 'execute')
          and has_function_privilege('authenticated', 'public.interesados_buscar(integer,bigint,text,text,timestamptz,bigint,integer)', 'execute')
          and not has_function_privilege('anon', 'public.interesados_contar(integer,bigint,text,text)', 'execute')
          and has_function_privilege('authenticated', 'public.interesados_contar(integer,bigint,text,text)', 'execute')
          and not has_function_privilege('anon', 'public.contacto_cambiar_estado(bigint,text)', 'execute')
          and has_function_privilege('authenticated', 'public.contacto_cambiar_estado(bigint,text)', 'execute'),
  'las funciones de la bandeja las ejecuta authenticated, no anon');
select ok(not (select prosecdef from pg_proc where oid = 'public.interesados_buscar(integer,bigint,text,text,timestamptz,bigint,integer)'::regprocedure)
          and not (select prosecdef from pg_proc where oid = 'public.interesados_contar(integer,bigint,text,text)'::regprocedure),
  'buscar y contar corren como quien llama (SECURITY INVOKER): no saltean la RLS');
select ok((select prosecdef and 'search_path=""' = any(proconfig) from pg_proc
           where oid = 'public.contacto_cambiar_estado(bigint,text)'::regprocedure),
  'contacto_cambiar_estado es SECURITY DEFINER con search_path vacío');
select ok(exists (select 1 from pg_indexes where tablename = 'contacto' and indexname = 'contacto_nuevo_idx'),
  'índice parcial de los contactos nuevos (contador del menú)');
select ok(not has_table_privilege('authenticated', 'public.contacto', 'update'),
  'authenticated no puede hacer UPDATE en contacto: el estado cambia solo por la función');

-- ---------------------------------------------------------------- anon
set local role anon;
select throws_ok($$select count(*) from public.interesado$$, '42501', null, 'anon no lee la bandeja');
select throws_ok($$select * from public.interesados_buscar()$$, '42501', null, 'anon no ejecuta interesados_buscar');
select throws_ok($$select public.contacto_cambiar_estado(1, 'archivado')$$, '42501', null, 'anon no cambia estados');
reset role;

-- ---------------------------------------------------------------- A ve lo suyo (y B lo suyo)
set local role authenticated;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
select is((select count(*)::int from public.interesado), 5, 'A ve sus 5 contactos');
select is((select count(*)::int from public.interesado where nombre = 'Persona de B'), 0, 'A no ve el contacto de B (IDOR)');
select is((select count(*)::int from public.interesados_buscar()), 5, 'interesados_buscar sin filtros devuelve los 5 de A');
select is((select array_agg(i.id order by i.creado_en desc, i.id desc) from public.interesados_buscar() i),
  (select array[(select id from ids where k = 'c4'), (select id from ids where k = 'c2'), (select id from ids where k = 'c1'),
                (select id from ids where k = 'c3'), (select id from ids where k = 'c5')]),
  'orden: más nuevos primero y, con la misma fecha, el id mayor primero');
select is((select array_agg(i.id) from public.interesados_buscar() i),
  (select array_agg(i.id order by i.creado_en desc, i.id desc) from public.interesado i),
  'la función ya devuelve las filas en ese orden');
select ok(not exists (select 1 from public.interesados_buscar() where aviso_id = (select id from ids where k = 'eb')),
  'interesados_buscar no trae avisos de otro anunciante');
select is(public.interesados_contar(), 5::bigint, 'interesados_contar: 5 en total');

-- Paginación por cursor (de a 2): 3 páginas, sin repetidos ni huecos, aunque c1 y c2 compartan el instante.
insert into pag select 'p1', array_agg(i.id) from public.interesados_buscar(p_limite => 2) i;
insert into pag select 'p2', array_agg(i.id) from public.interesados_buscar(
  p_cursor_creado => (select creado_en from public.interesado where id = (select ids[2] from pag where k = 'p1')),
  p_cursor_id => (select ids[2] from pag where k = 'p1'), p_limite => 2) i;
insert into pag select 'p3', array_agg(i.id) from public.interesados_buscar(
  p_cursor_creado => (select creado_en from public.interesado where id = (select ids[2] from pag where k = 'p2')),
  p_cursor_id => (select ids[2] from pag where k = 'p2'), p_limite => 2) i;
select is((select ids from pag where k = 'p1'), array[(select id from ids where k = 'c4'), (select id from ids where k = 'c2')],
  'página 1 del cursor: c4 y c2');
select is((select ids from pag where k = 'p2'), array[(select id from ids where k = 'c1'), (select id from ids where k = 'c3')],
  'página 2: c1 (mismo instante que c2, id menor) y c3');
select is((select ids from pag where k = 'p3'), array[(select id from ids where k = 'c5')], 'página 3: c5, y se termina');
select is((select count(*)::int from public.interesados_buscar(p_limite => 0)), 1, 'el límite mínimo es 1');
select is((select count(*)::int from public.interesados_buscar(p_limite => 1000)), 5, 'el límite tiene tope (51), no devuelve de más');

-- Filtros
select is((select array_agg(id order by id) from public.interesados_buscar(p_seccion => (select id from public.seccion where slug = 'servicios'))),
  array[(select id from ids where k = 'c4')], 'filtro por categoría (Servicios)');
select is(public.interesados_contar(p_seccion => (select id from public.seccion where slug = 'empleos')), 4::bigint,
  'contar por categoría (Empleos): 4');
select is((select array_agg(id order by id) from public.interesados_buscar(p_aviso => (select id from ids where k = 'e1'))),
  array[(select id from ids where k = 'c1'), (select id from ids where k = 'c2')], 'filtro por aviso');
select is(public.interesados_contar(p_aviso => (select id from ids where k = 'eb')), 0::bigint,
  'filtrar por un aviso de B no devuelve nada ni cuenta nada');
select is((select count(*)::int from public.interesados_buscar(p_estado => 'nuevo')), 5, 'todos arrancan en «nuevo»');
select is((select count(*)::int from public.interesados_buscar(p_estado => 'archivado')), 0, 'ninguno archivado todavía');
-- Búsqueda sin mayúsculas ni acentos, en nombre y mensaje
select is((select array_agg(id) from public.interesados_buscar(p_q => 'MARIA')), array[(select id from ids where k = 'c1')],
  'búsqueda en el nombre, sin mayúsculas ni acentos («MARIA» encuentra «María»)');
select is((select array_agg(id) from public.interesados_buscar(p_q => 'nunez')), array[(select id from ids where k = 'c2')],
  '«nunez» encuentra «Núñez»');
select is((select array_agg(id) from public.interesados_buscar(p_q => 'bombas')), array[(select id from ids where k = 'c4')],
  'búsqueda en el mensaje');
select is(public.interesados_contar(p_q => '  pozos  '), 1::bigint, 'la búsqueda ignora espacios de los costados');
select is(public.interesados_contar(p_q => '%'), 1::bigint, '«%» se busca como texto: solo el mensaje que lo tiene');
select is(public.interesados_contar(p_q => '_'), 1::bigint, '«_» se busca como texto: solo el mensaje que lo tiene');
select is(public.interesados_contar(p_q => 'zzz'), 0::bigint, 'sin coincidencias: 0');
select is(public.interesados_contar(p_q => '', p_estado => null), 5::bigint, 'búsqueda vacía = sin búsqueda');

-- ---------------------------------------------------------------- B no ve lo de A
reset role;
set local request.jwt.claims = '{"sub":"b6000000-0000-0000-0000-0000000000b1","role":"authenticated"}';
set local role authenticated;
select is((select count(*)::int from public.interesado), 1, 'B ve solo su contacto');
select is((select array_agg(nombre) from public.interesados_buscar()), array['Persona de B'], 'interesados_buscar de B: solo lo suyo');
select is(public.interesados_contar(), 1::bigint, 'interesados_contar de B: 1');
select is(public.interesados_contar(p_aviso => (select id from ids where k = 'e1')), 0::bigint,
  'B filtrando por un aviso de A: 0');

-- ---------------------------------------------------------------- cambiar estado
select is(public.contacto_cambiar_estado((select id from ids where k = 'c1'), 'archivado'), null,
  'B no puede cambiar el estado de un contacto de A: devuelve null');
select is(public.contacto_cambiar_estado(-1, 'archivado'), null, 'un contacto que no existe devuelve null (igual que uno ajeno)');
reset role;
select is((select estado from public.contacto where id = (select id from ids where k = 'c1')), 'nuevo',
  'el contacto de A quedó como estaba');
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
set local role authenticated;
select is(public.contacto_cambiar_estado((select id from ids where k = 'c1'), 'respondido'), 'respondido', 'A marca respondido');
select is((select estado from public.interesado where id = (select id from ids where k = 'c1')), 'respondido', 'y la bandeja lo muestra');
select is(public.contacto_cambiar_estado((select id from ids where k = 'c2'), 'archivado'), 'archivado', 'A archiva');
select is(public.contacto_cambiar_estado((select id from ids where k = 'c2'), 'nuevo'), 'nuevo', 'y desarchiva (vuelve a nuevo)');
select is(public.contacto_cambiar_estado((select id from ids where k = 'c2'), 'borrado'), null, 'un estado inválido no cambia nada');
select is(public.contacto_cambiar_estado((select id from ids where k = 'c2'), null), null, 'un estado nulo no cambia nada');
select throws_ok($$update public.contacto set estado = 'archivado' where id = (select id from ids where k = 'c2')$$,
  '42501', null, 'A tampoco puede cambiar el estado con un UPDATE directo');
select is((select count(*)::int from public.interesados_buscar(p_estado => 'nuevo')), 4, 'ahora hay 4 nuevos');
select is((select count(*)::int from public.interesados_buscar(p_estado => 'respondido')), 1, 'y 1 respondido');

-- ---------------------------------------------------------------- avisos eliminados
reset role;
set local session_replication_role = replica;
update public.aviso set estado = 'eliminada', eliminado_en = now() where id = (select id from ids where k = 'e3');
set local session_replication_role = origin;
set local request.jwt.claims = '{"sub":"a6000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
set local role authenticated;
select is((select count(*)::int from public.interesado where id = (select id from ids where k = 'c5')), 0,
  'al eliminar el aviso, sus contactos desaparecen de la bandeja');
select is(public.interesados_contar(), 4::bigint, 'y no se cuentan');
select is(public.contacto_cambiar_estado((select id from ids where k = 'c5'), 'archivado'), null,
  'ni se les puede cambiar el estado');

select * from finish();
rollback;
