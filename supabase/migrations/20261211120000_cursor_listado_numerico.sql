-- Fase 4, PR B: corrige la paginación por keyset de listar_avisos con orden por relevancia.
--
-- El cursor llevaba la clave de orden como double precision en texto. PostgREST conecta con
-- extra_float_digits = 0 y entonces imprime 15 dígitos (0.638323426246643 en lugar de
-- 0.6383234262466431). Al leerlo de vuelta, el valor ya no era igual al rango de la fila, así que
-- (k, publicado_en, id) < cursor descartaba todo y la página 2 llegaba vacía. Ahora la clave es
-- numeric: real → numeric y double → numeric tienen precisión fija, sin depender de la conexión.
-- El orden por relevancia pasa a usar 6 dígitos del rango (los empates siguen por fecha e id).
-- Misma firma y mismos permisos: create or replace los conserva.

create or replace function public.listar_avisos(
  p_seccion text,
  p_filtros jsonb default '{}'::jsonb,
  p_q text default null,
  p_orden text default 'recientes',
  p_cursor text default null,
  p_limite integer default 10
)
returns table (
  id bigint, codigo text, slug text, titulo text, categoria_id integer, localidad_id integer,
  provincia_id smallint, precio_moneda text, precio_desde bigint, precio_hasta bigint,
  precio_oculto boolean, nombre_publico text, ocultar_anunciante boolean, atributos jsonb,
  tipo_aviso_id smallint, publicado_en timestamptz, actualizado_en timestamptz, cursor text
)
language plpgsql
stable
set search_path = ''
as $$
declare
  f record;
  v_limite integer := least(greatest(coalesce(p_limite, 10), 1), 50);
  v_orden text;
  c_k numeric;
  c_ts timestamptz;
  c_id bigint;
begin
  if p_cursor is not null then
    if p_cursor !~ '^-?[0-9][0-9.e+-]{0,30}_[0-9]{1,18}_[0-9]{1,18}$' then
      raise exception 'cursor_invalido' using errcode = '22023';
    end if;
    c_k := split_part(p_cursor, '_', 1)::numeric;
    c_ts := timestamptz 'epoch' + (split_part(p_cursor, '_', 2) || ' microseconds')::interval;
    c_id := split_part(p_cursor, '_', 3)::bigint;
  end if;

  select * into f from public.filtros_resueltos(p_seccion, p_filtros, p_q);
  if f.seccion_id is null then
    return;
  end if;
  v_orden := case
    when p_orden = 'salario' then 'salario'
    when p_orden = 'relevancia' and f.consulta is not null then 'relevancia'
    else 'recientes' end;

  if v_orden = 'recientes' then
    return query
    select x.id, x.codigo, x.slug, x.titulo, x.categoria_id, x.localidad_id, x.provincia_id,
           x.precio_moneda, x.precio_desde, x.precio_hasta, x.precio_oculto, x.nombre_publico,
           x.ocultar_anunciante, x.atributos, x.tipo_aviso_id, x.publicado_en, x.actualizado_en,
           '0_' || (extract(epoch from x.publicado_en) * 1000000)::bigint || '_' || x.id
    from public.avisos_candidatos(f.seccion_id, f.localidad_ids, f.sin_localidad, f.categoria_ids,
           f.experiencia, f.jornada, f.regimen, f.presencialidad, f.tipo_ids, f.fecha, f.hoy,
           f.consulta, f.categoria_ids_consulta) x
    where x.m_localidad and x.m_rubro and x.m_experiencia and x.m_jornada and x.m_regimen
      and x.m_presencialidad and x.m_tipo and x.m_fecha
      and (p_cursor is null or (x.publicado_en, x.id) < (c_ts, c_id))
    order by x.publicado_en desc, x.id desc
    limit v_limite;
  else
    return query
    select y.id, y.codigo, y.slug, y.titulo, y.categoria_id, y.localidad_id, y.provincia_id,
           y.precio_moneda, y.precio_desde, y.precio_hasta, y.precio_oculto, y.nombre_publico,
           y.ocultar_anunciante, y.atributos, y.tipo_aviso_id, y.publicado_en, y.actualizado_en,
           y.k::text || '_' || (extract(epoch from y.publicado_en) * 1000000)::bigint || '_' || y.id
    from (
      -- numeric y no float: real → numeric (6 dígitos) y double → numeric (15) tienen precisión fija,
      -- así que el texto del cursor es el mismo con cualquier extra_float_digits.
      select x.*, case when v_orden = 'relevancia' then x.rango::numeric else x.salario::numeric end as k
      from public.avisos_candidatos(f.seccion_id, f.localidad_ids, f.sin_localidad, f.categoria_ids,
             f.experiencia, f.jornada, f.regimen, f.presencialidad, f.tipo_ids, f.fecha, f.hoy,
             f.consulta, f.categoria_ids_consulta) x
      where x.m_localidad and x.m_rubro and x.m_experiencia and x.m_jornada and x.m_regimen
        and x.m_presencialidad and x.m_tipo and x.m_fecha
    ) y
    where p_cursor is null or (y.k, y.publicado_en, y.id) < (c_k, c_ts, c_id)
    order by y.k desc, y.publicado_en desc, y.id desc
    limit v_limite;
  end if;
end;
$$;
