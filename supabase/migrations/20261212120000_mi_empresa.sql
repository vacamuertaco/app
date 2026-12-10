-- Fase 2 · Mi empresa (plan de ejecución, Fase 2 punto 5; PRD §7.9 y §2.1; diseño MiEmpresa.dc.html).
--
-- 1. `empresa`: el perfil público del anunciante (1:1). Nombre comercial, presentación, años en la
--    zona, personal, sitio web, localidad base, dirección, logo y verificación. Los datos privados
--    (razón social, CUIT, contacto y facturación) siguen en `anunciante`, que anon no lee: así la
--    frontera entre lo público y lo privado es la tabla, no una lista de columnas.
--    Las columnas de perfil público que `anunciante` tenía reservadas (vacías y sin uso en el código)
--    se copian a `empresa` y se quitan de `anunciante`, para que no haya dos fuentes del mismo dato.
-- 2. RLS: cada anunciante lee, crea y edita solo su fila. El estado de verificación no se edita
--    desde el cliente: arranca en «sin verificar» y la solicitud pasa por una función que exige
--    empresa con razón social y CUIT. La resolución (verificada o no) es de la Fase 7.
-- 3. El nombre comercial se copia a los avisos del anunciante (el aviso toma los datos de la empresa).
-- 4. Logos de los avisos públicos: función que devuelve el logo de avisos activos, vigentes y NO
--    confidenciales. anon no lee `empresa` ni `aviso.anunciante_id`: no hay forma de unir un aviso
--    confidencial con su empresa.
-- 5. Bucket público `logos` (2 MB; PNG, JPG y WebP). Sin políticas de escritura para los usuarios:
--    sube solo el servidor, después de validar el tipo real del archivo y quitarle los metadatos.
--    SVG no se acepta (no hay forma segura de sanearlo sin sumar dependencias).

-- ---------------------------------------------------------------------------------------------
-- 1. Tabla
-- ---------------------------------------------------------------------------------------------
create table public.empresa (
  anunciante_id              uuid primary key references public.anunciante (id) on delete cascade,
  nombre                     text not null check (char_length(btrim(nombre)) between 2 and 120),
  descripcion                text check (descripcion is null or char_length(descripcion) <= 600),
  anios_en_la_zona           smallint check (anios_en_la_zona is null or anios_en_la_zona between 0 and 150),
  personal                   text check (personal is null or personal in ('hasta_10', '11_50', '51_200', 'mas_200')),
  sitio_web                  text check (sitio_web is null or (char_length(sitio_web) <= 300 and sitio_web ~* '^https?://\S+\.\S+$')),
  localidad_id               integer references public.localidad (id) on delete set null,
  direccion                  text check (direccion is null or char_length(direccion) <= 200),
  -- URL pública del bucket `logos`, siempre dentro de la carpeta del propio anunciante.
  logo_url                   text check (
    logo_url is null or (
      char_length(logo_url) <= 500
      and logo_url ~ ('^https?://[^/?#]+/storage/v1/object/public/logos/' || anunciante_id::text
                      || '/[A-Za-z0-9_-]{8,64}\.(png|jpg|webp)$')
    )
  ),
  verificacion_estado        text not null default 'sin_verificar'
                             check (verificacion_estado in ('sin_verificar', 'en_revision', 'verificada')),
  verificacion_solicitada_en timestamptz,
  creado_en                  timestamptz not null default now(),
  actualizado_en             timestamptz not null default now(),
  constraint empresa_solicitud_con_fecha check (verificacion_estado = 'sin_verificar' or verificacion_solicitada_en is not null)
);

comment on table public.empresa is
  'Perfil público del anunciante («Mi empresa»), 1:1. Los datos privados siguen en anunciante.';

create index empresa_localidad_idx on public.empresa (localidad_id) where localidad_id is not null;

create trigger empresa_actualizado_en before update on public.empresa
  for each row execute function privado.set_actualizado_en();

-- Copia de los datos que ya hubiera (las columnas estaban reservadas para este ticket).
insert into public.empresa (anunciante_id, nombre, descripcion, anios_en_la_zona, personal, sitio_web, localidad_id, direccion)
select a.id,
       case when a.tipo = 'empresa' and a.razon_social is not null then left(btrim(a.razon_social), 120)
            else a.nombre_visible end,
       a.presentacion, a.anios_en_la_zona,
       case when a.personal_rango in ('hasta_10', '11_50', '51_200', 'mas_200') then a.personal_rango end,
       a.sitio_web, a.localidad_base_id, a.direccion
from public.anunciante a
where a.presentacion is not null or a.anios_en_la_zona is not null or a.personal_rango is not null
   or a.sitio_web is not null or a.localidad_base_id is not null or a.direccion is not null;

alter table public.anunciante
  drop column presentacion,
  drop column anios_en_la_zona,
  drop column personal_rango,
  drop column sitio_web,
  drop column localidad_base_id,
  drop column direccion;

-- ---------------------------------------------------------------------------------------------
-- 2. RLS y permisos
-- ---------------------------------------------------------------------------------------------
alter table public.empresa enable row level security;

revoke all on public.empresa from public, anon, authenticated;
grant select on public.empresa to authenticated;
-- Permisos por columna: anunciante_id solo al crear; verificación y fechas, nunca.
grant insert (anunciante_id, nombre, descripcion, anios_en_la_zona, personal, sitio_web, localidad_id, direccion, logo_url)
  on public.empresa to authenticated;
grant update (nombre, descripcion, anios_en_la_zona, personal, sitio_web, localidad_id, direccion, logo_url)
  on public.empresa to authenticated;

create policy empresa_select_propia on public.empresa
  for select to authenticated
  using ((select auth.uid()) = anunciante_id);

create policy empresa_insert_propia on public.empresa
  for insert to authenticated
  with check ((select auth.uid()) = anunciante_id);

create policy empresa_update_propia on public.empresa
  for update to authenticated
  using ((select auth.uid()) = anunciante_id)
  with check ((select auth.uid()) = anunciante_id);

-- Solicitud de verificación (PRD §7.9): solo empresas, con razón social y CUIT válidos (el CHECK de
-- anunciante ya valida el CUIT). Pasa de «sin verificar» a «en revisión»; si ya estaba en revisión
-- o verificada, no cambia nada y devuelve el estado. SECURITY DEFINER porque el cliente no tiene
-- permiso sobre la columna de estado: la función es la única puerta y solo toca la fila propia.
create or replace function public.solicitar_verificacion_empresa()
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid    uuid := auth.uid();
  v_tipo   text;
  v_razon  text;
  v_cuit   text;
  v_estado text;
begin
  if v_uid is null then
    raise exception 'sin_sesion' using errcode = '42501';
  end if;
  select a.tipo, a.razon_social, a.cuit into v_tipo, v_razon, v_cuit
  from public.anunciante a where a.id = v_uid;
  if v_tipo is distinct from 'empresa' then
    raise exception 'verificacion_solo_empresas' using errcode = 'P0001';
  end if;
  if v_razon is null or v_cuit is null then
    raise exception 'verificacion_faltan_datos' using errcode = 'P0001';
  end if;

  update public.empresa e
     set verificacion_estado = 'en_revision', verificacion_solicitada_en = now()
   where e.anunciante_id = v_uid and e.verificacion_estado = 'sin_verificar'
  returning e.verificacion_estado into v_estado;

  if v_estado is null then
    select e.verificacion_estado into v_estado from public.empresa e where e.anunciante_id = v_uid;
    if v_estado is null then
      raise exception 'verificacion_sin_perfil' using errcode = 'P0001';
    end if;
  end if;
  return v_estado;
end;
$$;
revoke execute on function public.solicitar_verificacion_empresa() from public, anon;
grant execute on function public.solicitar_verificacion_empresa() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. El nombre comercial llega a todos los avisos del anunciante
-- ---------------------------------------------------------------------------------------------
-- Corre como quien guarda (sin SECURITY DEFINER): RLS de aviso limita el cambio a sus avisos y el
-- trigger del aviso sigue validando todo. No toca estados ni fechas de publicación.
create or replace function privado.empresa_nombre_a_avisos()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  update public.aviso a
     set nombre_anunciante = new.nombre
   where a.anunciante_id = new.anunciante_id
     and a.estado <> 'eliminada'
     and a.nombre_anunciante is distinct from new.nombre;
  return null;
end;
$$;
revoke execute on function privado.empresa_nombre_a_avisos() from public, anon, authenticated;

create trigger empresa_nombre_a_avisos
  after insert or update of nombre on public.empresa
  for each row execute function privado.empresa_nombre_a_avisos();

-- ---------------------------------------------------------------------------------------------
-- 4. Logos de avisos públicos
-- ---------------------------------------------------------------------------------------------
-- Hasta 60 avisos por llamada (una página del listado o de la Home). Solo avisos que aviso_publico
-- muestra (activos y vigentes) y nunca los confidenciales. SECURITY DEFINER porque anon no puede
-- leer aviso.anunciante_id ni empresa; devuelve solo el id del aviso y la URL pública del logo.
create or replace function public.logos_de_avisos(p_ids bigint[])
returns table (aviso_id bigint, logo_url text)
language sql
stable
security definer
set search_path = ''
as $$
  select a.id, e.logo_url
  from public.aviso a
  join public.empresa e on e.anunciante_id = a.anunciante_id
  where a.id = any ((coalesce(p_ids, '{}'::bigint[]))[1:60])
    and a.estado = 'activa'
    and (a.vence_en is null or a.vence_en > now())
    and not a.ocultar_anunciante
    and e.logo_url is not null
$$;
revoke execute on function public.logos_de_avisos(bigint[]) from public;
grant execute on function public.logos_de_avisos(bigint[]) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 5. Bucket de logos
-- ---------------------------------------------------------------------------------------------
-- Público para leer (las URL van en <img>). Sin políticas en storage.objects para anon ni
-- authenticated: nadie sube, cambia ni borra desde el cliente; lo hace el servidor con la clave de
-- servicio después de validar. El límite y los tipos del bucket son una segunda barrera.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 2097152, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;
