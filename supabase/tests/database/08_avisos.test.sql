begin;
select plan(121);

-- Fase 3: avisos (Empleos). Configuración, definición por categoría, máquina de estados, RLS,
-- IDOR, vista pública, código VM-nnnn, slug, duplicados y límite diario. Todo se revierte al final.
--   A y B = anunciantes · C = anunciante para el límite diario

-- ---------------------------------------------------------------- estructura y seguridad
select ok((select bool_and(relrowsecurity) from pg_class
           where oid in ('public.aviso'::regclass, 'public.aviso_pregunta'::regclass,
                         'public.configuracion'::regclass, 'public.seccion_campo'::regclass)),
  'RLS activado en aviso, aviso_pregunta, configuracion y seccion_campo');
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where p.prosecdef and (p.proname like 'aviso%' or p.proname = 'vencer_avisos')),
  0, 'ninguna función de avisos es SECURITY DEFINER');
select ok((select 'security_invoker=true' = any(reloptions) from pg_class where oid = 'public.aviso_publico'::regclass),
  'la vista aviso_publico es security_invoker');
select ok(not has_table_privilege('authenticated', 'public.aviso', 'delete'), 'authenticated no borra avisos (se eliminan por estado)');
select ok(not has_table_privilege('anon', 'public.aviso', 'insert') and not has_table_privilege('anon', 'public.aviso', 'update'),
  'anon no escribe avisos');
select ok(not has_column_privilege('authenticated', 'public.aviso', 'codigo', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'anunciante_id', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'slug', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'publicado_en', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'tipo_aviso_id', 'update')
          and not has_column_privilege('authenticated', 'public.aviso', 'pausada_por', 'update'),
  'authenticated no edita código, dueño, slug, fechas, tipo vigente ni origen de la pausa');
select ok(not has_table_privilege('authenticated', 'public.configuracion', 'update')
          and not has_table_privilege('anon', 'public.configuracion', 'update'),
  'la configuración solo se edita con la clave de servicio');

-- ---------------------------------------------------------------- datos sembrados
select is((select row(simple_duracion_dias, destacado_duracion_dias, premium_duracion_dias, limite_avisos_diarios)::text
           from public.configuracion), '(180,30,30,5)',
  'configuración: Simple 180 días (T109, editable), destaques 30 días (F-08), 5 por día (DA-20)');
select is((select string_agg(codigo || '=' || duracion_config, ',' order by orden) from public.tipo_aviso),
  'simple=simple_duracion_dias,destacado=destacado_duracion_dias,premium=premium_duracion_dias',
  'cada tipo toma su duración de la configuración');
select is((select string_agg(clave, ',' order by sc.orden) from public.seccion_campo sc
           join public.seccion s on s.id = sc.seccion_id where s.slug = 'empleos'),
  'experiencia,jornada,regimen,presencialidad,vacantes,tareas,requisitos,beneficios',
  'definición de Empleos sembrada en seccion_campo');
select is((select string_agg(clave, ',' order by orden) from public.lista_item where lista = 'empleo_presencialidad'),
  'presencial,hibrido,remoto', 'lista de presencialidad sembrada');

-- ---------------------------------------------------------------- tabla de transiciones (exhaustiva)
select results_eq($$
  select de::text, a::text, actor
  from unnest(enum_range(null::public.aviso_estado)) de
  cross join unnest(enum_range(null::public.aviso_estado)) a
  cross join unnest(array['anunciante', 'moderacion', 'sistema']) actor
  where public.aviso_transicion_permitida(de, a, actor)
  order by 1, 2, 3
$$, $$
  select * from (values
    ('activa','eliminada','anunciante'), ('activa','eliminada','moderacion'),
    ('activa','pausada','anunciante'), ('activa','pausada','moderacion'), ('activa','pausada','sistema'),
    ('activa','vencida','sistema'),
    ('borrador','activa','anunciante'), ('borrador','activa','sistema'),
    ('borrador','eliminada','anunciante'), ('borrador','eliminada','moderacion'),
    ('pausada','activa','anunciante'), ('pausada','activa','moderacion'),
    ('pausada','eliminada','anunciante'), ('pausada','eliminada','moderacion'),
    ('pausada','vencida','sistema'),
    ('vencida','activa','anunciante'), ('vencida','activa','moderacion'),
    ('vencida','eliminada','anunciante'), ('vencida','eliminada','moderacion')
  ) t(de, a, actor) order by 1, 2, 3
$$, 'la tabla de la base es exactamente la de packages/reglas (75 combinaciones)');

-- ---------------------------------------------------------------- slug (DA-37)
select is(public.aviso_slug('Operador equipo pesado', 'Añelo', 4821), 'operador-equipo-pesado-anelo-4821',
  'slug del ejemplo de DA-37');
select is(public.aviso_slug('Se busca URGENTE técnico electromecánico con experiencia en mantenimiento de equipos de bombeo',
                            'Rincón de los Sauces', 7),
  'tecnico-electromecanico-experiencia-rincon-sauces-7',
  'sin relleno, ~60 caracteres y sin perder la localidad');

-- ---------------------------------------------------------------- usuarios y ayudantes
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a0000000-0000-0000-0000-00000000000a', 'a@example.com', '{"provider":"email"}',
   '{"tipo":"empresa","nombre_visible":"Ana","razon_social":"Petro Servicios SA","cuit":"20-12345678-6","acepta_terminos":true}', now()),
  ('b0000000-0000-0000-0000-00000000000b', 'b@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto","acepta_terminos":true}', now()),
  ('c0000000-0000-0000-0000-00000000000c', 'c@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Caro","acepta_terminos":true}', now());

-- Crea un aviso completo (borrador) como el rol actual y devuelve su id. Se revierte con la prueba.
create function public._t_aviso(p_titulo text, p_atributos jsonb default null, p_localidad text default 'anelo')
returns bigint language sql as $$
  insert into public.aviso (seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                            nombre_anunciante, contacto_email, atributos)
  select s.id,
         (select c.id from public.categoria c where c.seccion_id = s.id and c.slug = 'petroleo-y-gas'),
         p_titulo,
         '<p>Buscamos una persona con experiencia para sumarse al equipo de ' || p_titulo || '.</p>',
         (select l.id from public.localidad l where l.slug = p_localidad limit 1),
         'Petro Servicios SA', 'rrhh@petro.com.ar',
         coalesce(p_atributos, '{"experiencia":"junior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia comprobable"]}'::jsonb)
  from public.seccion s where s.slug = 'empleos'
  returning id
$$;
grant execute on function public._t_aviso(text, jsonb, text) to authenticated, service_role;

-- Ejecuta una sentencia como el rol actual y devuelve cuántas filas tocó.
create function public._t_filas(p_sql text) returns integer language plpgsql as $$
declare n integer;
begin
  execute p_sql;
  get diagnostics n = row_count;
  return n;
end $$;
grant execute on function public._t_filas(text) to authenticated, anon, service_role;

-- ---------------------------------------------------------------- anunciante A: alta y edición
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';

select lives_ok($$
  insert into public.aviso (seccion_id) select id from public.seccion where slug = 'empleos'
$$, 'A crea un borrador vacío');
select is((select count(*)::int from public.aviso), 1, 'A ve su borrador');
select ok((select codigo ~ '^VM-[0-9]{4,}$' and codigo = 'VM-' || lpad(id::text, 4, '0') from public.aviso limit 1),
  'el código es VM-nnnn a partir del id (DA-19)');
select is((select anunciante_id::text || '|' || estado::text || '|' || t.codigo
           from public.aviso a join public.tipo_aviso t on t.id = a.tipo_aviso_id limit 1),
  'a0000000-0000-0000-0000-00000000000a|borrador|simple', 'nace borrador, de A y en el tipo gratuito (F-04)');

select throws_ok($$
  insert into public.aviso (seccion_id, estado) select id, 'activa' from public.seccion where slug = 'empleos'
$$, '42501', null, 'no se puede crear un aviso ya activo');
select throws_ok($$
  insert into public.aviso (seccion_id, anunciante_id)
  select id, 'b0000000-0000-0000-0000-00000000000b' from public.seccion where slug = 'empleos'
$$, '42501', null, 'no se puede crear un aviso a nombre de otro anunciante');
select throws_ok($$
  insert into public.aviso (seccion_id, codigo) select id, 'VM-0001' from public.seccion where slug = 'empleos'
$$, '428C9', null, 'no se puede elegir el código (columna generada)');
select throws_ok($$update public.aviso set codigo = 'VM-9999'$$, '428C9', null, 'no se puede cambiar el código (columna generada)');
select throws_ok($$update public.aviso set slug = 'otro-1'$$, '42501', null, 'no se puede cambiar el slug');
select throws_ok($$update public.aviso set publicado_en = now()$$, '42501', null, 'no se pueden tocar las fechas de estado');
select throws_ok($$update public.aviso set tipo_aviso_id = 2$$, '42501', null, 'no se puede pasar a un tipo pago sin pagar');
select throws_ok($$delete from public.aviso$$, '42501', null, 'no se borran avisos');

select throws_ok($$update public.aviso set estado = 'activa'$$, 'P0001', 'aviso_atributo_obligatorio:experiencia',
  'un borrador incompleto no se publica (atributo obligatorio)');
select throws_ok($$
  update public.aviso set atributos = '{"experiencia":"junior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia comprobable"]}', estado = 'activa'
$$, 'P0001', 'aviso_incompleto:titulo', 'un borrador incompleto no se publica (título)');

-- Formato (también en borrador)
select throws_ok($$update public.aviso set descripcion_html = '<p onclick="x()">hola</p>'$$, '23514', null,
  'la base rechaza HTML con atributos');
select throws_ok($$update public.aviso set descripcion_html = '<script>alert(1)</script>'$$, '23514', null,
  'la base rechaza etiquetas fuera de la lista blanca');
select throws_ok($$update public.aviso set descripcion_html = '<a href="https://x.example">x</a>'$$, '23514', null,
  'la base rechaza enlaces');
select lives_ok($$update public.aviso set descripcion_html = '<h3>Tareas</h3><p>Uno &amp; dos<br>tres &lt;b&gt;</p><ul><li>a</li></ul>'$$,
  'acepta la lista blanca');
select is((select descripcion_texto from public.aviso limit 1), E'Tareas\nUno & dos\ntres <b>\na',
  'calcula el texto plano (búsqueda y largo)');
select throws_ok($$update public.aviso set atributos = '{"sueldo":"mucho"}'$$, 'P0001', 'aviso_atributo_desconocido:sueldo',
  'rechaza atributos que la categoría no define');
select throws_ok($$update public.aviso set atributos = '{"experiencia":"guru"}'$$, 'P0001', 'aviso_atributo_invalido:experiencia',
  'rechaza valores fuera de la lista');
select throws_ok($$update public.aviso set atributos = '{"vacantes":100}'$$, 'P0001', 'aviso_atributo_invalido:vacantes',
  'rechaza vacantes fuera de rango');
select throws_ok($$update public.aviso set atributos = '{"vacantes":2.5}'$$, 'P0001', 'aviso_atributo_invalido:vacantes',
  'rechaza vacantes no enteras');
select throws_ok($$update public.aviso set atributos = '{"tareas":"una sola"}'$$, 'P0001', 'aviso_atributo_invalido:tareas',
  'rechaza listas de líneas mal formadas');
select throws_ok($$update public.aviso set atributos = '[]'$$, 'P0001', 'aviso_atributos_no_objeto', 'atributos tiene que ser un objeto');
select throws_ok($$
  update public.aviso set categoria_id = (select c.id from public.categoria c join public.seccion s on s.id = c.seccion_id
                                          where s.slug = 'vehiculos' limit 1)
$$, 'P0001', 'aviso_categoria_de_otra_seccion', 'el rubro tiene que ser de Empleos');
select throws_ok($$update public.aviso set precio_desde = 3000, precio_hasta = 2800$$, '23514', null,
  'el importe hasta no puede ser menor al desde');
select throws_ok($$update public.aviso set redireccion_url = 'https://empresa.com/empleos'$$, '23514', null,
  'con redirección no se reciben postulaciones por mail ni WhatsApp');
select throws_ok($$update public.aviso set redireccion_url = 'javascript:alert(1)', recibir_email = false$$, '23514', null,
  'la redirección tiene que ser http(s)');

-- Publicar
select lives_ok($$select public._t_aviso('Operador de equipos de perforación')$$, 'A carga un aviso completo');
select lives_ok($$update public.aviso set estado = 'activa' where titulo = 'Operador de equipos de perforación'$$,
  'A lo publica al instante (F-01)');
select is((select estado::text from public.aviso where titulo = 'Operador de equipos de perforación'), 'activa',
  'queda activo');
select ok((select publicado_en is not null and vence_en = publicado_en + interval '180 days' from public.aviso where titulo = 'Operador de equipos de perforación'),
  'con fecha de publicación y vencimiento a los 180 días (T109)');
select is((select tipo_snapshot from public.aviso where titulo = 'Operador de equipos de perforación'),
  '{"codigo":"simple","nombre":"Simple","precio_ars":0,"duracion_dias":180}'::jsonb,
  'guarda la foto del tipo al publicar');
select ok((select slug = 'operador-equipos-perforacion-anelo-' || id from public.aviso where titulo = 'Operador de equipos de perforación'),
  'slug {título + localidad sin relleno}-{id} (DA-37)');
select lives_ok($$update public.aviso set titulo = 'Operador senior de perforación' where titulo = 'Operador de equipos de perforación'$$,
  'A edita el aviso activo');
select ok((select slug like 'operador-equipos-perforacion-anelo-%' from public.aviso where titulo = 'Operador senior de perforación'),
  'el slug queda fijo después de publicar');
select throws_ok($$update public.aviso set estado = 'borrador' where titulo = 'Operador senior de perforación'$$,
  'P0001', 'aviso_transicion_no_permitida', 'activa -> borrador no existe');
select throws_ok($$update public.aviso set estado = 'vencida' where titulo = 'Operador senior de perforación'$$,
  'P0001', 'aviso_transicion_no_permitida', 'el anunciante no puede vencer un aviso');
select throws_ok($$update public.aviso set descripcion_html = '<p>corta</p>' where titulo = 'Operador senior de perforación'$$,
  'P0001', 'aviso_incompleto:descripcion', 'un aviso activo no puede quedar incompleto');

-- Pausar y reactivar
select lives_ok($$update public.aviso set estado = 'pausada' where titulo = 'Operador senior de perforación'$$, 'A pausa');
select is((select pausada_por from public.aviso where titulo = 'Operador senior de perforación'), 'anunciante',
  'queda registrado que pausó el anunciante');
select lives_ok($$update public.aviso set estado = 'activa' where titulo = 'Operador senior de perforación'$$, 'A reactiva');
select ok((select pausada_por is null and pausado_en is null from public.aviso where titulo = 'Operador senior de perforación'),
  'al reactivar se limpia la pausa');

-- Remoto: sin localidad (PRD §6.3)
select lives_ok($$
  update public.aviso set estado = 'activa', localidad_id = null,
    atributos = '{"experiencia":"senior","jornada":"completa","presencialidad":"remoto","requisitos":["Experiencia comprobable"]}',
    titulo = 'Analista de datos remoto', categoria_id = (select id from public.categoria where slug = 'administracion-y-oficina'),
    descripcion_html = '<p>Buscamos analista de datos para trabajar a distancia con el equipo.</p>',
    nombre_anunciante = 'Petro Servicios SA', contacto_email = 'rrhh@petro.com.ar'
  where estado = 'borrador'
$$, 'un aviso remoto se publica sin localidad');
select ok((select localidad_id is null and provincia_id is null and slug = 'analista-datos-remoto-' || id
           from public.aviso where titulo = 'Analista de datos remoto'), 'remoto: sin ubicación y slug sin localidad');
select throws_ok($$
  update public.aviso set atributos = '{"experiencia":"senior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia comprobable"]}'
  where titulo = 'Analista de datos remoto'
$$, 'P0001', 'aviso_incompleto:localidad', 'presencial sin localidad no puede estar activo');

-- Preguntas (hasta 5)
select lives_ok($$
  insert into public.aviso_pregunta (aviso_id, orden, texto)
  select a.id, g, 'Pregunta ' || g from public.aviso a, generate_series(1, 5) g where a.titulo = 'Operador senior de perforación'
$$, 'A carga 5 preguntas');
select throws_ok($$
  insert into public.aviso_pregunta (aviso_id, orden, texto)
  select id, 6, 'Sexta' from public.aviso where titulo = 'Operador senior de perforación'
$$, '23514', null, 'no hay sexta pregunta');
select throws_ok($$
  insert into public.aviso_pregunta (aviso_id, orden, texto)
  select id, 1, 'Repetida' from public.aviso where titulo = 'Operador senior de perforación'
$$, '23505', null, 'no se repite el orden');
select throws_ok($$
  update public.aviso set redireccion_url = 'https://empresa.com/empleos', recibir_email = false
  where titulo = 'Operador senior de perforación'
$$, 'P0001', 'aviso_redireccion_con_preguntas', 'con preguntas no se puede redirigir a la web');
select lives_ok($$
  update public.aviso set redireccion_url = 'https://empresa.com/empleos', recibir_email = false
  where titulo = 'Analista de datos remoto'
$$, 'un aviso sin preguntas puede redirigir a la web del anunciante');
select throws_ok($$
  insert into public.aviso_pregunta (aviso_id, orden, texto)
  select id, 1, '¿Una?' from public.aviso where titulo = 'Analista de datos remoto'
$$, 'P0001', 'aviso_redireccion_con_preguntas', 'con redirección no se agregan preguntas');

-- Empresa confidencial
select lives_ok($$update public.aviso set ocultar_anunciante = true, precio_desde = 1800000, precio_oculto = true
  where titulo = 'Analista de datos remoto'$$, 'A marca un aviso como empresa confidencial y oculta el salario');
select is((select nombre_anunciante from public.aviso where titulo = 'Analista de datos remoto'), 'Petro Servicios SA',
  'el anunciante sigue viendo el nombre real');

do $$ begin perform set_config('t.a_activo', (select id::text from public.aviso where titulo = 'Operador senior de perforación'), true); end $$;
do $$ begin perform set_config('t.a_confidencial', (select id::text from public.aviso where titulo = 'Analista de datos remoto'), true); end $$;
do $$ begin perform set_config('t.a_borrador', public._t_aviso('Borrador sin publicar')::text, true); end $$;

-- ---------------------------------------------------------------- B: IDOR
set local request.jwt.claims = '{"sub":"b0000000-0000-0000-0000-00000000000b","role":"authenticated"}';

select is((select count(*)::int from public.aviso), 0, 'B no ve ningún aviso de A (ni activos ni borradores)');
select is((select count(*)::int from public.aviso_pregunta), 0, 'B no ve las preguntas de A');
select is(public._t_filas($q$update public.aviso set titulo = 'Hackeado' where id = current_setting('t.a_activo')::bigint$q$), 0, 'B no puede editar un aviso de A');
select is(public._t_filas($q$update public.aviso set estado = 'eliminada' where id = current_setting('t.a_activo')::bigint$q$), 0, 'B no puede eliminar un aviso de A');
select throws_ok($$
  insert into public.aviso_pregunta (aviso_id, orden, texto) values (current_setting('t.a_borrador')::bigint, 1, '¿Me colé?')
$$, '42501', null, 'B no puede agregar preguntas a un aviso de A');
select is(public._t_filas($q$delete from public.aviso_pregunta where aviso_id = current_setting('t.a_activo')::bigint$q$), 0, 'B no puede borrar preguntas de A');
select is(public._t_filas($q$update public.aviso_pregunta set texto = 'x' where aviso_id = current_setting('t.a_activo')::bigint$q$), 0, 'B no puede editar preguntas de A');

-- «Qué buscamos» (requisitos) es obligatorio al publicar (migración 20261209120000).
-- Lo hace B (A ya está cerca del límite diario).
select lives_ok($$select public._t_aviso('Soldador sin requisitos',
  '{"experiencia":"junior","jornada":"completa","presencialidad":"presencial"}')$$, 'B carga un aviso sin requisitos');
select throws_ok($$update public.aviso set estado = 'activa' where titulo = 'Soldador sin requisitos'$$,
  'P0001', 'aviso_atributo_obligatorio:requisitos', 'sin requisitos no se publica');
select lives_ok($$
  update public.aviso set estado = 'activa', atributos = atributos || '{"requisitos":["Soldadura TIG"]}'
  where titulo = 'Soldador sin requisitos'
$$, 'con requisitos se publica');
select lives_ok($$update public.aviso set estado = 'eliminada' where titulo = 'Soldador sin requisitos'$$,
  'B lo elimina (no altera los conteos que siguen)');

reset role;
select is((select titulo from public.aviso where id = current_setting('t.a_activo')::bigint), 'Operador senior de perforación',
  'el aviso de A quedó intacto');

-- ---------------------------------------------------------------- anon: solo lo público
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select is((select count(*)::int from public.aviso_publico), 2, 'anon ve los 2 avisos activos de A');
select is((select count(*)::int from public.aviso_publico where id = current_setting('t.a_borrador')::bigint), 0,
  'anon no ve borradores');
select ok((select nombre_publico is null and ocultar_anunciante and precio_desde is null
           from public.aviso_publico where id = current_setting('t.a_confidencial')::bigint),
  'empresa confidencial: sin nombre del anunciante y salario oculto');
select is((select nombre_publico from public.aviso_publico where id = current_setting('t.a_activo')::bigint), 'Petro Servicios SA',
  'empresa no confidencial: se ve el nombre');
select throws_ok($$select nombre_anunciante from public.aviso$$, '42501', null, 'anon no lee el nombre real');
select throws_ok($$select anunciante_id from public.aviso$$, '42501', null, 'anon no lee quién es el anunciante');
select throws_ok($$select contacto_email, contacto_telefono from public.aviso$$, '42501', null, 'anon no lee el contacto');
select throws_ok($$select precio_desde from public.aviso$$, '42501', null, 'anon no lee el salario oculto');
select is((select count(*)::int from public.aviso_pregunta), 5, 'anon ve las preguntas de avisos activos');
select throws_ok($$insert into public.aviso (seccion_id) values (1)$$, '42501', null, 'anon no crea avisos');

reset role;

-- ---------------------------------------------------------------- moderación (service_role) y sistema
set local role service_role;
select lives_ok($$update public.aviso set estado = 'pausada' where id = current_setting('t.a_activo')::bigint$$,
  'moderación pausa un aviso (F-02)');
select is((select pausada_por from public.aviso where id = current_setting('t.a_activo')::bigint), 'moderacion',
  'queda registrado que pausó la moderación');
select throws_ok($$update public.aviso set estado = 'vencida' where id = current_setting('t.a_activo')::bigint$$,
  'P0001', 'aviso_transicion_no_permitida', 'la moderación no vence avisos');
reset role;

set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.a_activo')::bigint$$,
  'P0001', 'aviso_pausado_por_moderacion', 'A no reactiva lo que pausó la moderación');
reset role;

set local role service_role;
select lives_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.a_activo')::bigint$$,
  'la moderación lo reactiva');
reset role;

-- Sistema (postgres / pg_cron)
select throws_ok($$update public.aviso set estado = 'vencida' where id = current_setting('t.a_activo')::bigint$$,
  'P0001', 'aviso_todavia_vigente', 'un Simple todavía vigente no se vence antes de tiempo');
update public.configuracion set simple_duracion_dias = 30;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$ begin perform set_config('t.a_vence', public._t_aviso('Soldador calificado')::text, true); end $$;
update public.aviso set estado = 'activa' where id = current_setting('t.a_vence')::bigint;
reset role;
select ok((select vence_en::date = (publicado_en + interval '30 days')::date from public.aviso
           where id = current_setting('t.a_vence')::bigint),
  'con simple_duracion_dias = 30, vence a los 30 días (configurable sin tocar código)');
-- Simula que pasó el tiempo (sin triggers, solo para la prueba).
set local session_replication_role = replica;
update public.aviso set vence_en = now() - interval '1 minute' where id = current_setting('t.a_vence')::bigint;
set local session_replication_role = origin;
select is(privado.vencer_avisos(), 1, 'el proceso automático vence los avisos cumplidos');
select is((select estado::text from public.aviso where id = current_setting('t.a_vence')::bigint), 'vencida', 'queda vencido');
select is((select count(*)::int from public.aviso_publico where id = current_setting('t.a_vence')::bigint), 0,
  'un vencido no es público');

set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select lives_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.a_vence')::bigint$$,
  'A lo republica');
select ok((select vence_en > now() + interval '29 days' from public.aviso where id = current_setting('t.a_vence')::bigint),
  'con una vigencia nueva');
select lives_ok($$update public.aviso set estado = 'pausada' where id = current_setting('t.a_vence')::bigint$$, 'A lo pausa');
reset role;
set local session_replication_role = replica;
update public.aviso set vence_en = now() - interval '1 minute' where id = current_setting('t.a_vence')::bigint;
set local session_replication_role = origin;
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select throws_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.a_vence')::bigint$$,
  'P0001', 'aviso_vigencia_terminada', 'no se reactiva un pausado cuya vigencia terminó');

-- Eliminar es final
select lives_ok($$update public.aviso set estado = 'eliminada' where id = current_setting('t.a_vence')::bigint$$, 'A lo elimina');
select is(public._t_filas($q$update public.aviso set estado = 'activa' where id = current_setting('t.a_vence')::bigint$q$), 0, 'un eliminado no se edita ni se reactiva');
select is((select estado::text from public.aviso where id = current_setting('t.a_vence')::bigint), 'eliminada',
  'A lo sigue viendo como eliminado (Mis avisos)');
reset role;
select throws_ok($$update public.aviso set titulo = 'Revive' where id = current_setting('t.a_vence')::bigint$$,
  'P0001', 'aviso_eliminado', 'ni siquiera el sistema edita un eliminado');
update public.configuracion set simple_duracion_dias = 180;

-- ---------------------------------------------------------------- duplicados y slug único (DA-20, DA-37)
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';
do $$ begin perform set_config('t.dup1', public._t_aviso('Chofer de camión')::text, true); end $$;
do $$ begin perform set_config('t.dup2', public._t_aviso('Chofer de camión')::text, true); end $$;
update public.aviso set estado = 'activa' where id = current_setting('t.dup1')::bigint;
select throws_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.dup2')::bigint$$,
  '23505', null, 'no se publica dos veces el mismo aviso (duplicado)');
select lives_ok($$update public.aviso set estado = 'eliminada' where id = current_setting('t.dup1')::bigint$$,
  'si elimina el primero...');
select lives_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.dup2')::bigint$$,
  '...puede publicar el segundo');
select isnt((select slug from public.aviso where id = current_setting('t.dup1')::bigint),
            (select slug from public.aviso where id = current_setting('t.dup2')::bigint),
  'mismo título y localidad, slugs distintos (por el id)');
select isnt((select codigo from public.aviso where id = current_setting('t.dup1')::bigint),
            (select codigo from public.aviso where id = current_setting('t.dup2')::bigint),
  'códigos distintos');
reset role;
select ok((select count(*) = count(distinct codigo) and count(slug) = count(distinct slug) from public.aviso),
  'código y slug son únicos en toda la tabla');

-- ---------------------------------------------------------------- límite diario (DA-20)
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-00000000000c","role":"authenticated"}';
do $$ begin perform set_config('t.c' || g, public._t_aviso('Puesto número ' || g)::text, true) from generate_series(1, 6) g; end $$;
select lives_ok($$
  update public.aviso set estado = 'activa'
  where id in (select current_setting('t.c' || g)::bigint from generate_series(1, 4) g)
$$, 'C publica 4');
select lives_ok($$update public.aviso set estado = 'eliminada' where id = current_setting('t.c4')::bigint$$,
  'elimina uno (sigue contando: no se puede publicar y borrar para esquivar el límite)');
select lives_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.c5')::bigint$$, 'publica el quinto');
select throws_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.c6')::bigint$$,
  'P0001', 'aviso_limite_diario', 'el sexto del día se rechaza');
select is((select count(*)::int from public.aviso where estado = 'borrador'), 1, 'y queda como borrador');
reset role;
update public.configuracion set limite_avisos_diarios = null;
set local role authenticated;
set local request.jwt.claims = '{"sub":"c0000000-0000-0000-0000-00000000000c","role":"authenticated"}';
select lives_ok($$update public.aviso set estado = 'activa' where id = current_setting('t.c6')::bigint$$,
  'sin límite configurado, se publica');
reset role;

select * from finish();
rollback;
