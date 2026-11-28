begin;
select plan(9);

-- Nombres únicos dentro del mismo padre, sin importar tildes ni mayúsculas.
select throws_ok($$insert into public.seccion (slug, nombre) values ('veh', 'VEHICULOS')$$, '23505', null,
  'nombre de sección único (ignora tildes y mayúsculas)');
select throws_ok($$insert into public.categoria (seccion_id, slug, nombre)
  select id, 'g2', 'GASTRONOMIA Y CATERING' from public.seccion where slug = 'servicios'$$, '23505', null,
  'nombre de rubro único dentro de la sección');
select lives_ok($$insert into public.categoria (seccion_id, slug, nombre)
  select id, 'seguridad', 'Seguridad' from public.seccion where slug = 'inmuebles'$$,
  'el mismo nombre de rubro sí puede repetirse en otra sección');
select throws_ok($$insert into public.localidad (provincia_id, slug, nombre)
  select id, 'x', 'ANELO' from public.provincia where slug = 'neuquen'$$, '23505', null,
  'nombre de localidad único dentro de la provincia');

-- Validaciones de datos.
select throws_ok($$update public.localidad set lat = 95, lng = 0 where slug = 'anelo'$$, '23514', null, 'lat fuera de rango');
select throws_ok($$update public.localidad set lat = -38.35 where slug = 'anelo'$$,       '23514', null, 'lat y lng van juntas');
select throws_ok($$update public.tipo_aviso set precio_ars = -1 where codigo = 'simple'$$, '23514', null, 'precio no negativo');

-- Máximo dos niveles de rubro: ni categoria ni subcategoria referencian a su propia tabla.
select is((select count(*)::int from pg_constraint
  where contype = 'f' and conrelid in ('public.categoria'::regclass, 'public.subcategoria'::regclass)
    and confrelid in ('public.categoria'::regclass, 'public.subcategoria'::regclass)
    and conrelid = confrelid), 0, 'sin autorreferencias: máximo dos niveles');

-- Auditoría es de solo agregado.
insert into public.auditoria (accion, entidad) values ('prueba', 'test');
select throws_ok($$update public.auditoria set accion = 'x'$$, '42501', null, 'auditoria no se actualiza ni se borra');

select * from finish();
rollback;
