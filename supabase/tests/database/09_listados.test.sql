begin;
select plan(68);

-- Fase 4: listado público de Empleos (filtros, facetas, búsqueda, orden, keyset), conteo por
-- sección, notas y vistas de la ficha. Todo se revierte al final.

-- ---------------------------------------------------------------- estructura y seguridad
select is((select count(*)::int from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and p.prosecdef
             and p.proname in ('listar_avisos', 'facetas_avisos', 'avisos_candidatos', 'contar_avisos_publicos',
                               'consulta_busqueda', 'filtro_valores', 'filtros_resueltos')),
  0, 'ninguna función del listado es SECURITY DEFINER');
select ok((select 'security_invoker=true' = any(reloptions) from pg_class where oid = 'public.aviso_publico'::regclass),
  'aviso_publico sigue siendo security_invoker');
select ok(has_function_privilege('anon', 'public.listar_avisos(text, jsonb, text, text, text, integer)', 'execute')
          and has_function_privilege('anon', 'public.facetas_avisos(text, jsonb, text)', 'execute')
          and has_function_privilege('anon', 'public.contar_avisos_publicos()', 'execute'),
  'anon puede listar, contar facetas y contar por sección');
select ok(not has_column_privilege('anon', 'public.aviso', 'contacto_email', 'select')
          and not has_column_privilege('anon', 'public.aviso', 'contacto_telefono', 'select')
          and not has_column_privilege('anon', 'public.aviso', 'nombre_anunciante', 'select')
          and not has_column_privilege('anon', 'public.aviso', 'anunciante_id', 'select')
          and not has_column_privilege('anon', 'public.aviso', 'precio_desde', 'select'),
  'anon no lee mail, teléfono, nombre real, dueño ni salario oculto (DA-25)');
select is((select string_agg(attname, ',' order by attnum) from pg_attribute
           where attrelid = 'public.aviso_publico'::regclass and attnum > 0
             and attname in ('contacto_email', 'contacto_telefono', 'nombre_anunciante', 'anunciante_id', 'huella')),
  null, 'la vista no tiene columnas de contacto ni del dueño');
select ok((select relrowsecurity from pg_class where oid = 'public.nota'::regclass)
          and (select relrowsecurity from pg_class where oid = 'public.aviso_vista'::regclass),
  'RLS activado en nota y aviso_vista');
select ok(not has_table_privilege('anon', 'public.nota', 'insert') and not has_table_privilege('authenticated', 'public.nota', 'update')
          and not has_table_privilege('anon', 'public.nota', 'delete'),
  'el público no escribe notas');
select ok(not has_column_privilege('anon', 'public.nota', 'autor', 'select')
          and not has_column_privilege('anon', 'public.nota', 'estado', 'select'),
  'anon no lee el autor interno ni el estado de la nota');
select ok(not has_table_privilege('anon', 'public.aviso_vista', 'select')
          and not has_any_column_privilege('anon', 'public.aviso_vista', 'insert')
          and not has_any_column_privilege('authenticated', 'public.aviso_vista', 'insert')
          and not has_any_column_privilege('anon', 'public.aviso_vista', 'update')
          and not has_table_privilege('authenticated', 'public.aviso_vista', 'delete'),
  'con la clave pública nadie escribe vistas y anon no las lee');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'aviso_vista' and cmd <> 'SELECT'),
  0, 'aviso_vista no tiene políticas de escritura');
select ok(not has_function_privilege('anon', 'public.registrar_vista_aviso(bigint)', 'execute')
          and not has_function_privilege('authenticated', 'public.registrar_vista_aviso(bigint)', 'execute')
          and has_function_privilege('service_role', 'public.registrar_vista_aviso(bigint)', 'execute')
          and not (select prosecdef from pg_proc where oid = 'public.registrar_vista_aviso(bigint)'::regprocedure),
  'solo el servidor (service_role) registra vistas, sin SECURITY DEFINER');

-- ---------------------------------------------------------------- código VM-nnnn (DA-19)
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('e0000000-0000-0000-0000-00000000000e', 'e@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Eva","acepta_terminos":true}', now());
insert into public.aviso (id, anunciante_id, seccion_id) overriding system value
select v.id, 'e0000000-0000-0000-0000-00000000000e', s.id
from public.seccion s cross join (values (7), (1000), (10000), (123456)) v(id) where s.slug = 'empleos';
select is((select string_agg(codigo, ',' order by id) from public.aviso where anunciante_id = 'e0000000-0000-0000-0000-00000000000e'),
  'VM-0007,VM-1000,VM-10000,VM-123456', 'el código rellena hasta 4 dígitos sin truncar ids largos');
delete from public.aviso where anunciante_id = 'e0000000-0000-0000-0000-00000000000e';

-- ---------------------------------------------------------------- búsqueda
select is(public.consulta_busqueda('  Perforación  en Añelo '), to_tsquery('spanish', 'perforacion:* & anelo:*'),
  'la búsqueda va sin acentos, por prefijos y sin palabras vacías');
select is(public.consulta_busqueda('de la'), null, 'solo palabras vacías = sin búsqueda');
select is(public.consulta_busqueda('<script>'), to_tsquery('spanish', 'script:*'), 'ignora signos');

-- ---------------------------------------------------------------- datos de prueba
update public.configuracion set limite_avisos_diarios = null;

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('a0000000-0000-0000-0000-00000000000a', 'a@example.com', '{"provider":"email"}',
   '{"tipo":"empresa","nombre_visible":"Ana","razon_social":"Petro Servicios SA","cuit":"20-12345678-6","acepta_terminos":true}', now());

-- Crea y publica un aviso de A (como sistema) y devuelve su id.
create function public._t_publicar(p_titulo text, p_rubro text, p_localidad text, p_atributos jsonb,
                                   p_empresa text default 'Petro Servicios SA', p_oculta boolean default false,
                                   p_moneda text default 'ARS', p_hasta bigint default null)
returns bigint language plpgsql as $$
declare v_id bigint;
begin
  insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                            nombre_anunciante, ocultar_anunciante, contacto_email, contacto_telefono,
                            precio_moneda, precio_hasta, atributos)
  select 'a0000000-0000-0000-0000-00000000000a', s.id,
         (select c.id from public.categoria c where c.seccion_id = s.id and c.slug = p_rubro),
         p_titulo, '<p>Sumate al equipo de ' || p_titulo || ' en la cuenca.</p>',
         (select l.id from public.localidad l where l.slug = p_localidad limit 1),
         p_empresa, p_oculta, 'rrhh@petro.com.ar', '+54 299 555 1234', p_moneda, p_hasta, p_atributos
  from public.seccion s where s.slug = 'empleos'
  returning id into v_id;
  update public.aviso set estado = 'activa' where id = v_id;
  return v_id;
end $$;

do $d$ begin perform public._t_publicar('Operador de perforación', 'petroleo-y-gas', 'anelo',
  '{"experiencia":"senior","jornada":"completa","regimen":"rotativo_14x14","presencialidad":"presencial","requisitos":["Experiencia"]}',
  p_moneda => 'USD', p_hasta => 3400); end $d$;
do $d$ begin perform public._t_publicar('Soldador calificado', 'oficios', 'anelo',
  '{"experiencia":"semi_senior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia"]}',
  p_hasta => 2500000); end $d$;
do $d$ begin perform public._t_publicar('Chofer de camión', 'transporte-y-logistica', 'neuquen-capital',
  '{"experiencia":"junior","jornada":"parcial","presencialidad":"presencial","requisitos":["Licencia"]}',
  p_empresa => 'Logística Confidencial SA', p_oculta => true); end $d$;
do $d$ begin perform public._t_publicar('Analista de datos', 'administracion-y-oficina', null,
  '{"experiencia":"junior","jornada":"completa","presencialidad":"remoto","requisitos":["SQL"]}'); end $d$;
do $d$ begin perform public._t_publicar('Supervisor de perforación', 'petroleo-y-gas', 'zapala',
  '{"experiencia":"senior","jornada":"completa","presencialidad":"hibrido","requisitos":["Experiencia"]}'); end $d$;
-- Un borrador y uno pausado: nunca aparecen.
insert into public.aviso (anunciante_id, seccion_id, titulo, nombre_anunciante, atributos)
select 'a0000000-0000-0000-0000-00000000000a', id, 'Borrador de perforación', 'Petro', '{}' from public.seccion where slug = 'empleos';
do $d$ begin perform public._t_publicar('Pausado de perforación', 'petroleo-y-gas', 'anelo',
  '{"experiencia":"senior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia"]}'); end $d$;
update public.aviso set estado = 'pausada' where titulo = 'Pausado de perforación';

-- Fechas de publicación conocidas (sin disparar las reglas de estado).
alter table public.aviso disable trigger aviso_antes_de_escribir;
update public.aviso set publicado_en = now() - interval '40 days' where titulo = 'Operador de perforación';
update public.aviso set publicado_en = now() - interval '10 days' where titulo = 'Soldador calificado';
update public.aviso set publicado_en = now() - interval '3 days' where titulo = 'Chofer de camión';
update public.aviso set publicado_en = now() - interval '2 seconds', actualizado_en = now() where titulo = 'Analista de datos';
update public.aviso set publicado_en = now() - interval '1 second' where titulo = 'Supervisor de perforación';
-- Uno activo pero vencido: tampoco aparece.
update public.aviso set estado = 'activa', vence_en = now() - interval '1 minute', publicado_en = now() - interval '5 days'
where titulo = 'Pausado de perforación';
alter table public.aviso enable trigger aviso_antes_de_escribir;

create function public._t_titulos(p_filtros jsonb default '{}', p_q text default null, p_orden text default 'recientes',
                                  p_cursor text default null, p_limite integer default 10)
returns text language sql as $$
  select coalesce(string_agg(titulo, ' | ' order by n), '') from (
    select titulo, row_number() over () as n
    from public.listar_avisos('empleos', p_filtros, p_q, p_orden, p_cursor, p_limite)
  ) t
$$;
grant execute on function public._t_titulos(jsonb, text, text, text, integer) to anon;

create function public._t_faceta(p_faceta text, p_filtros jsonb default '{}', p_q text default null)
returns text language sql as $$
  select coalesce(string_agg(valor || '=' || cantidad, ',' order by valor), '')
  from public.facetas_avisos('empleos', p_filtros, p_q) where faceta = p_faceta
$$;
grant execute on function public._t_faceta(text, jsonb, text) to anon;

-- ---------------------------------------------------------------- como anon
set local role anon;
set local request.jwt.claims = '{"role":"anon"}';

select is(public._t_titulos(),
  'Supervisor de perforación | Analista de datos | Chofer de camión | Soldador calificado | Operador de perforación',
  'solo activos y vigentes, más recientes primero (sin borradores, pausados ni vencidos)');
select is((select count(*)::int from public.aviso_publico), 5, 'la vista pública muestra los mismos 5');
select throws_ok($$select contacto_email from public.aviso$$, '42501', null, 'anon no puede pedir el mail del anunciante');
select is((select nombre_publico from public.listar_avisos('empleos', '{}', 'chofer')), null,
  'empresa confidencial: no sale el nombre');
select is(public._t_titulos(p_q => 'logistica confidencial'), '',
  'la búsqueda no encuentra por el nombre de una empresa confidencial');
select is(public._t_titulos(p_q => 'petro servicios'),
  'Supervisor de perforación | Analista de datos | Soldador calificado | Operador de perforación',
  'busca por empresa visible');
select is(public._t_titulos(p_q => 'perfor'), 'Supervisor de perforación | Operador de perforación',
  'busca por prefijo en el título');
select is(public._t_titulos(p_q => 'transporte'), 'Chofer de camión', 'busca por el nombre del rubro');
select is(public._t_titulos(p_q => 'equipo cuenca soldador'), 'Soldador calificado', 'todas las palabras (Y)');

-- Filtros
select is(public._t_titulos('{"localidad":["anelo"]}'), 'Soldador calificado | Operador de perforación', 'filtro por localidad');
select is(public._t_titulos('{"localidad":["anelo","zapala"]}'),
  'Supervisor de perforación | Soldador calificado | Operador de perforación', 'dentro de un filtro, O');
select is(public._t_titulos('{"localidad":["no-informada"]}'), 'Analista de datos', 'localidad no informada (remoto)');
select is(public._t_titulos('{"rubro":["petroleo-y-gas"],"experiencia":["senior"],"presencialidad":["presencial"]}'),
  'Operador de perforación', 'entre filtros, Y');
select is(public._t_titulos('{"jornada":["parcial"]}'), 'Chofer de camión', 'filtro por jornada');
select is(public._t_titulos('{"regimen":["rotativo_14x14"]}'), 'Operador de perforación', 'filtro por régimen');
select is(public._t_titulos('{"tipo":["destacado"]}'), '', 'filtro por tipo (todos nacen Simple hasta la Fase 6)');
select is(public._t_titulos('{"fecha":"hoy"}'), 'Supervisor de perforación | Analista de datos', 'publicados hoy');
select is(public._t_titulos('{"fecha":"7"}'), 'Supervisor de perforación | Analista de datos | Chofer de camión', 'última semana');
select is(public._t_titulos('{"fecha":"30"}'),
  'Supervisor de perforación | Analista de datos | Chofer de camión | Soldador calificado', 'últimos 30 días');
select is(public._t_titulos('{"localidad":"anelo","jornada":[1]}'), '', 'valores mal formados no rompen ni amplían');

-- Facetas (cada una ignora su propio filtro)
select is(public._t_faceta('total'), '=5', 'total sin filtros');
select is(public._t_faceta('localidad'), 'anelo=2,neuquen-capital=1,no-informada=1,zapala=1', 'faceta localidad');
select is(public._t_faceta('localidad', '{"localidad":["anelo"]}'), 'anelo=2,neuquen-capital=1,no-informada=1,zapala=1',
  'la faceta localidad ignora su propio filtro');
select is(public._t_faceta('jornada', '{"localidad":["anelo"]}'), 'completa=2', 'las demás facetas respetan el filtro');
select is(public._t_faceta('total', '{"localidad":["anelo"],"jornada":["parcial"]}'), '=0', 'total con filtros sin resultados');
select is(public._t_faceta('presencialidad', '{"rubro":["petroleo-y-gas"]}'), 'hibrido=1,presencial=1', 'faceta presencialidad');
select is(public._t_faceta('rubro', '{}', 'perforacion'), 'petroleo-y-gas=2', 'las facetas respetan la búsqueda');
select is(public._t_faceta('fecha'), '15=4,30=4,7=3,ayer=0,cualquiera=5,hoy=2', 'faceta fecha');
select is(public._t_faceta('fecha', '{"fecha":"hoy"}'), '15=4,30=4,7=3,ayer=0,cualquiera=5,hoy=2',
  'la faceta fecha ignora su propio filtro («Cualquier fecha» sigue contando todo)');
select is(public._t_faceta('tipo'), 'simple=5', 'faceta tipo');

-- Orden y keyset
select is(public._t_titulos(p_orden => 'salario'),
  'Operador de perforación | Soldador calificado | Supervisor de perforación | Analista de datos | Chofer de camión',
  'mayor salario: dólares, pesos y sin salario al final');
select is(public._t_titulos(p_q => 'perforacion', p_orden => 'relevancia'),
  'Supervisor de perforación | Operador de perforación', 'relevancia con búsqueda');
select is(public._t_titulos(p_limite => 2), 'Supervisor de perforación | Analista de datos', 'página de 2');
select is(public._t_titulos(p_limite => 2, p_cursor =>
            (select cursor from public.listar_avisos('empleos', '{}', null, 'recientes', null, 2) offset 1)),
  'Chofer de camión | Soldador calificado', 'la página siguiente sigue desde el cursor');
select is(public._t_titulos(p_orden => 'salario', p_limite => 2, p_cursor =>
            (select cursor from public.listar_avisos('empleos', '{}', null, 'salario', null, 2) offset 1)),
  'Supervisor de perforación | Analista de datos', 'keyset también con orden por salario (empates por fecha)');
-- El cursor no depende de cómo la conexión imprime los float (PostgREST usa extra_float_digits = 0:
-- con 15 dígitos, el rango del cursor no volvía a coincidir y la página 2 llegaba vacía).
set local extra_float_digits = 0;
select is(public._t_titulos(p_q => 'perforacion', p_orden => 'relevancia', p_limite => 1, p_cursor =>
            (select cursor from public.listar_avisos('empleos', '{}', 'perforacion', 'relevancia', null, 1))),
  'Operador de perforación', 'keyset por relevancia con extra_float_digits = 0');
select is(public._t_titulos(p_orden => 'salario', p_limite => 2, p_cursor =>
            (select cursor from public.listar_avisos('empleos', '{}', null, 'salario', null, 2) offset 1)),
  'Supervisor de perforación | Analista de datos', 'keyset por salario con extra_float_digits = 0');
set local extra_float_digits = 1;
select throws_ok($$select * from public.listar_avisos('empleos', '{}', null, 'recientes', '1;drop table x', 10)$$,
  '22023', 'cursor_invalido', 'un cursor mal formado se rechaza');
select is((select count(*)::int from public.listar_avisos('empleos', '{}', null, 'recientes', null, 1000)), 5,
  'el límite se acota (máximo 50)');

-- Conteo por sección
select is((select cantidad::int from public.contar_avisos_publicos() where seccion = 'empleos'), 5,
  'conteo de avisos públicos de Empleos');

-- ---------------------------------------------------------------- notas
reset role;
insert into public.nota (slug, estado, titulo, bajada, cuerpo_html, seccion_id, fuente_nombre, publicada_en)
select 'publicada', 'publicada', 'Nota publicada', 'Bajada de la nota publicada.', '<p>Cuerpo</p>', id, 'Redacción', now() - interval '1 day'
from public.seccion where slug = 'empleos';
insert into public.nota (slug, estado, titulo, bajada, cuerpo_html, seccion_id, fuente_nombre, publicada_en)
select 'futura', 'publicada', 'Nota futura', 'Bajada de la nota futura.', '<p>Cuerpo</p>', id, 'Redacción', now() + interval '1 day'
from public.seccion where slug = 'empleos';
insert into public.nota (slug, titulo) values ('borrador', 'Nota en borrador');
select throws_ok($$
  insert into public.nota (slug, estado, titulo, bajada, cuerpo_html, seccion_id, publicada_en)
  select 'sin-fuente', 'publicada', 'Sin fuente', 'Bajada', '<p>x</p>', id, now() from public.seccion where slug = 'empleos'
$$, '23514', null, 'sin fuente no se publica');
select throws_ok($$insert into public.nota (slug, titulo, cuerpo_html) values ('xss', 'x', '<p><img src=x onerror=alert(1)></p>')$$,
  '23514', null, 'el cuerpo solo acepta la lista blanca de HTML');

set local role anon;
select is((select string_agg(slug, ',') from public.nota), 'publicada', 'anon ve solo las publicadas con fecha cumplida');
set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select string_agg(slug, ',') from public.nota), 'publicada', 'un anunciante tampoco ve borradores');

-- ---------------------------------------------------------------- vistas
reset role;
-- Otro anunciante (B) con un aviso público, para comprobar que A no ve sus vistas.
insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data, email_confirmed_at) values
  ('b0000000-0000-0000-0000-00000000000b', 'b@example.com', '{"provider":"email"}',
   '{"tipo":"particular","nombre_visible":"Beto","acepta_terminos":true}', now());
insert into public.aviso (anunciante_id, seccion_id, titulo, nombre_anunciante, atributos)
select 'b0000000-0000-0000-0000-00000000000b', id, 'Aviso de B', 'Beto', '{}' from public.seccion where slug = 'empleos';
alter table public.aviso disable trigger aviso_antes_de_escribir;
update public.aviso set estado = 'activa', publicado_en = now() where titulo = 'Aviso de B';
alter table public.aviso enable trigger aviso_antes_de_escribir;

reset role;
select throws_ok(format($$set local role anon; insert into public.aviso_vista (aviso_id) values (%s)$$,
                        (select id from public.aviso where titulo = 'Chofer de camión')),
  '42501', null, 'anon no inserta vistas, ni siquiera de un aviso público');
reset role;
select throws_ok(format($$set local role anon; select public.registrar_vista_aviso(%s)$$,
                        (select id from public.aviso where titulo = 'Chofer de camión')),
  '42501', null, 'anon no puede llamar a registrar_vista_aviso');
reset role;
select throws_ok(format($$set local role authenticated; set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}'; insert into public.aviso_vista (aviso_id) values (%s)$$,
                        (select id from public.aviso where titulo = 'Chofer de camión')),
  '42501', null, 'el anunciante tampoco inserta vistas, ni de sus avisos');
reset role;

set local role service_role;
select ok(public.registrar_vista_aviso((select id from public.aviso where titulo = 'Chofer de camión'))
          and public.registrar_vista_aviso((select id from public.aviso where titulo = 'Chofer de camión'))
          and public.registrar_vista_aviso((select id from public.aviso where titulo = 'Aviso de B')),
  'el servidor registra vistas de avisos públicos');
select ok(not public.registrar_vista_aviso((select id from public.aviso where titulo = 'Pausado de perforación'))
          and not public.registrar_vista_aviso((select id from public.aviso where titulo = 'Borrador de perforación'))
          and not public.registrar_vista_aviso(-1),
  'no registra vistas de avisos vencidos, en borrador o inexistentes');
reset role;
select is((select count(*)::int from public.aviso_vista), 3, 'solo quedaron las tres vistas válidas');

set local role authenticated;
set local request.jwt.claims = '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated"}';
select is((select count(*)::int from public.aviso_vista), 2, 'el anunciante ve las vistas de sus avisos');
select is((select count(*)::int from public.aviso_vista v join public.aviso a on a.id = v.aviso_id
           where a.titulo = 'Aviso de B'), 0, 'y no ve las de avisos ajenos');
reset role;
set local request.jwt.claims = '{"sub":"b0000000-0000-0000-0000-00000000000b","role":"authenticated"}';
set local role authenticated;
select is((select count(*)::int from public.aviso_vista), 1, 'B ve solo la vista de su aviso');

reset role;
select * from finish();
rollback;
