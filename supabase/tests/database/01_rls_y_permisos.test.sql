begin;
select plan(16);

-- Toda tabla del esquema public tiene RLS activa.
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity),
  0,
  'toda tabla de public tiene RLS activa'
);

-- anon lee lo público...
set local role anon;
select cmp_ok((select count(*)::int from public.seccion),     '>=', 4,  'anon lee secciones');
select cmp_ok((select count(*)::int from public.provincia),   '>=', 4,  'anon lee provincias');
select cmp_ok((select count(*)::int from public.localidad),   '>=', 27, 'anon lee localidades');
select cmp_ok((select count(*)::int from public.categoria),   '>=', 8,  'anon lee rubros');
select cmp_ok((select count(*)::int from public.tipo_aviso),  '>=', 3,  'anon lee tipos de aviso');
select lives_ok($$select * from public.subcategoria$$,                   'anon lee subrubros');
select lives_ok($$select * from public.lista_item$$,                     'anon lee listas');

-- ...no lee lo privado...
select throws_ok($$select * from public.auditoria$$, '42501', null, 'anon NO lee auditoria');

-- ...ni escribe nada.
select throws_ok($$insert into public.seccion (slug, nombre) values ('x', 'X')$$, '42501', null, 'anon NO inserta secciones');
select throws_ok($$update public.tipo_aviso set precio_ars = 0$$,                '42501', null, 'anon NO actualiza tipos de aviso');
select throws_ok($$delete from public.localidad$$,                                '42501', null, 'anon NO borra localidades');
select throws_ok($$insert into public.auditoria (accion, entidad) values ('a', 'b')$$, '42501', null, 'anon NO escribe auditoria');

-- authenticated tampoco escribe el catálogo.
reset role;
set local role authenticated;
select throws_ok($$insert into public.categoria (seccion_id, slug, nombre) values (1, 'x', 'X')$$, '42501', null, 'authenticated NO inserta rubros');
select throws_ok($$select * from public.auditoria$$, '42501', null, 'authenticated NO lee auditoria');
reset role;

-- Filas inactivas no son visibles para anon.
update public.seccion set activo = false where slug = 'servicios';
set local role anon;
select is((select count(*)::int from public.seccion where slug = 'servicios'), 0, 'anon no ve secciones inactivas');
reset role;

select * from finish();
rollback;
