begin;
select plan(19);

-- T104: consultas del sitio. Sin acceso directo para nadie de la API, alta solo por consulta_sitio_crear()
-- (service_role), número C-00001, cola de emails sin datos personales. Todo se revierte al final.

-- ---------------------------------------------------------------- estructura y permisos
select ok((select relrowsecurity from pg_class where oid = 'public.consulta_sitio'::regclass), 'consulta_sitio tiene RLS activa');
select is((select count(*)::int from pg_policies where schemaname = 'public' and tablename = 'consulta_sitio'), 0,
  'consulta_sitio no tiene políticas');
select is((select count(*)::int
           from unnest(array['anon', 'authenticated', 'service_role']) r, unnest(array['select', 'insert', 'update', 'delete']) p
           where has_table_privilege(r, 'public.consulta_sitio', p)), 0,
  'ni anon, ni authenticated, ni service_role tienen permisos sobre la tabla');
select is((select count(*)::int from information_schema.columns
           where table_schema = 'public' and table_name = 'consulta_sitio' and column_name ~ '(^|_)(ip|user_agent|agente)(_|$)'), 0,
  'consulta_sitio no guarda IP ni agente');
select ok(has_function_privilege('service_role', 'public.consulta_sitio_crear(text,text,text,text,text)', 'execute')
          and not has_function_privilege('anon', 'public.consulta_sitio_crear(text,text,text,text,text)', 'execute')
          and not has_function_privilege('authenticated', 'public.consulta_sitio_crear(text,text,text,text,text)', 'execute'),
  'consulta_sitio_crear: solo el servidor (service_role)');

set local role anon;
select throws_ok('select * from public.consulta_sitio', '42501', null, 'anon no lee');
select throws_ok($$select * from public.consulta_sitio_crear('A', 'a@ejemplo.com', 'Otro', null, 'Hola')$$, '42501', null,
  'anon no puede dar de alta');
reset role;
set local role authenticated;
select throws_ok('select * from public.consulta_sitio', '42501', null, 'authenticated no lee');
reset role;

-- ---------------------------------------------------------------- alta
create temp table res (k text primary key, r text, c text);
grant all on res to public;
create temp table antes as select count(*)::int as n from pgmq.q_emails where message ->> 'tipo' = 'consulta_sitio';
grant all on antes to public;

set local role service_role;
insert into res select 'ok', * from public.consulta_sitio_crear(
  '  Martín  ', ' Martin@Ejemplo.COM ', 'Pagos y facturación', ' vm-2045 ', '  Tengo una duda con la factura.  ');
insert into res select 'sin', * from public.consulta_sitio_crear('Ana', 'ana@ejemplo.com', 'Otro', '', 'Hola');
insert into res select 'motivo', * from public.consulta_sitio_crear('Ana', 'ana@ejemplo.com', 'Inventado', null, 'Hola');
insert into res select 'email', * from public.consulta_sitio_crear('Ana', 'no-es-un-correo', 'Otro', null, 'Hola');
insert into res select 'vacio', * from public.consulta_sitio_crear('Ana', 'ana@ejemplo.com', 'Otro', null, '   ');
reset role;

select ok((select r = 'ok' and c ~ '^C-[0-9]{5,}$' from res where k = 'ok'), 'el alta devuelve el número C-00000');
select is((select string_agg(k || ':' || r || ':' || coalesce(c, '-'), ' ' order by k) from res where k in ('email', 'motivo', 'vacio')),
  'email:datos:- motivo:datos:- vacio:datos:-', 'motivo, email o mensaje inválidos no entran');
select is((select nombre || '|' || email || '|' || motivo || '|' || codigo_aviso || '|' || mensaje
           from public.consulta_sitio where codigo = (select c from res where k = 'ok')),
  'Martín|martin@ejemplo.com|Pagos y facturación|VM-2045|Tengo una duda con la factura.',
  'se guarda recortado, con el correo en minúsculas y el código de aviso en mayúsculas');
select ok((select codigo_aviso is null from public.consulta_sitio where codigo = (select c from res where k = 'sin')),
  'sin código de aviso queda null');
select isnt((select c from res where k = 'ok'), (select c from res where k = 'sin'), 'cada consulta tiene su número');

-- ---------------------------------------------------------------- cola de emails
select is((select count(*)::int from pgmq.q_emails where message ->> 'tipo' = 'consulta_sitio') - (select n from antes), 2,
  'se encola un email por consulta guardada, y ninguno por las rechazadas');
select is((select count(*)::int from pgmq.q_emails q, lateral jsonb_object_keys(q.message) k
           where q.message ->> 'tipo' = 'consulta_sitio' and k not in ('tipo', 'consulta_id')), 0,
  'la cola no guarda datos personales');

create temp table leidos (msg_id bigint, intentos integer, tipo text, datos jsonb);
grant all on leidos to public;
set local role service_role;
insert into leidos select * from public.email_cola_leer(100, 60);
reset role;

select is((select datos - 'consulta_id' from leidos
           where tipo = 'consulta_sitio' and datos ->> 'codigo' = (select c from res where k = 'ok')),
  jsonb_build_object('codigo', (select c from res where k = 'ok'), 'motivo', 'Pagos y facturación', 'codigo_aviso', 'VM-2045',
                     'nombre', 'Martín', 'email', 'martin@ejemplo.com', 'mensaje', 'Tengo una duda con la factura.'),
  'email_cola_leer arma los datos de la consulta al leer');

do $$ begin
  perform pgmq.send('emails', jsonb_build_object('tipo', 'consulta_sitio', 'consulta_id', 0), 0);
end $$;
truncate leidos;
set local role service_role;
insert into leidos select * from public.email_cola_leer(100, 60);
reset role;
select ok((select datos is null from leidos where tipo = 'consulta_sitio'),
  'una consulta que ya no está no arma email');

-- ---------------------------------------------------------------- límites de largo
set local role service_role;
insert into res select 'largo', * from public.consulta_sitio_crear('Ana', 'ana@ejemplo.com', 'Otro', null, repeat('x', 2001));
insert into res select 'aviso', * from public.consulta_sitio_crear('Ana', 'ana@ejemplo.com', 'Otro', '<b>', 'Hola');
reset role;
select is((select r from res where k = 'largo'), 'datos', 'un mensaje de más de 2000 no entra');
select is((select r from res where k = 'aviso'), 'datos', 'un código de aviso con otros caracteres no entra');

select * from finish();
rollback;
