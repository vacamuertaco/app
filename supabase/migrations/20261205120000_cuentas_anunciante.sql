-- VM1-T28: modelo de anunciante y base de cuentas.
--
-- 1. public.anunciante (1:1 con auth.users), con RLS: cada anunciante ve y edita solo su fila.
-- 2. Alta automática desde auth.users (trigger SECURITY DEFINER en un esquema no expuesto).
-- 3. Esquema `privado` (no expuesto por la API) con los roles de BackOffice. La autorización NUNCA
--    sale de user_metadata, que el propio usuario puede modificar.
-- 4. Limitador de intentos en base (registro, ingreso, recuperación, reenvío), usado desde el
--    servidor con la clave de servicio.
-- 5. Borrado de cuentas sin activar a los 7 días (pg_cron, si está disponible).
--
-- No toca waitlist ni datos existentes.

create schema if not exists privado;
comment on schema privado is
  'Objetos internos: no se expone por la API de datos. Solo lo usan funciones SECURITY DEFINER y el servidor.';
revoke all on schema privado from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 1. Anunciante
-- ---------------------------------------------------------------------------------------------

-- Fecha de modificación (la función existente set_updated_at escribe `updated_at`).
create or replace function privado.set_actualizado_en()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.actualizado_en = now();
  return new;
end;
$$;
revoke execute on function privado.set_actualizado_en() from public, anon, authenticated;

create table public.anunciante (
  id                    uuid primary key references auth.users (id) on delete cascade,
  tipo                  text not null check (tipo in ('particular', 'empresa')),
  nombre_visible        text not null check (char_length(btrim(nombre_visible)) between 2 and 120),
  razon_social          text check (razon_social is null or char_length(btrim(razon_social)) between 2 and 160),
  -- CUIT: 11 dígitos sin guiones y dígito verificador válido (módulo 11). El CASE evita convertir
  -- a número un texto que no sea de 11 dígitos.
  cuit                  text check (
    cuit is null or case when cuit ~ '^[0-9]{11}$' then
      (11 - ((substr(cuit, 1, 1)::int * 5 + substr(cuit, 2, 1)::int * 4 + substr(cuit, 3, 1)::int * 3
            + substr(cuit, 4, 1)::int * 2 + substr(cuit, 5, 1)::int * 7 + substr(cuit, 6, 1)::int * 6
            + substr(cuit, 7, 1)::int * 5 + substr(cuit, 8, 1)::int * 4 + substr(cuit, 9, 1)::int * 3
            + substr(cuit, 10, 1)::int * 2) % 11)) % 11 = substr(cuit, 11, 1)::int
    else false end
  ),

  -- Datos de "Mi empresa" (ticket posterior). Nullables para no migrar de nuevo.
  presentacion          text check (presentacion is null or char_length(presentacion) <= 600),
  anios_en_la_zona      smallint check (anios_en_la_zona is null or anios_en_la_zona between 0 and 150),
  personal_rango        text check (personal_rango is null or char_length(personal_rango) <= 40),
  sitio_web             text check (sitio_web is null or (char_length(sitio_web) <= 300 and sitio_web ~* '^https?://\S+\.\S+$')),
  whatsapp              text check (whatsapp is null or whatsapp ~ '^[0-9]{8,15}$'),
  email_consultas       text check (email_consultas is null or (char_length(email_consultas) <= 254 and email_consultas ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$')),
  localidad_base_id     integer references public.localidad (id) on delete set null,
  direccion             text check (direccion is null or char_length(direccion) <= 200),
  facturacion_nombre    text check (facturacion_nombre is null or char_length(facturacion_nombre) <= 160),
  facturacion_cuit      text check (
    facturacion_cuit is null or case when facturacion_cuit ~ '^[0-9]{11}$' then
      (11 - ((substr(facturacion_cuit, 1, 1)::int * 5 + substr(facturacion_cuit, 2, 1)::int * 4
            + substr(facturacion_cuit, 3, 1)::int * 3 + substr(facturacion_cuit, 4, 1)::int * 2
            + substr(facturacion_cuit, 5, 1)::int * 7 + substr(facturacion_cuit, 6, 1)::int * 6
            + substr(facturacion_cuit, 7, 1)::int * 5 + substr(facturacion_cuit, 8, 1)::int * 4
            + substr(facturacion_cuit, 9, 1)::int * 3 + substr(facturacion_cuit, 10, 1)::int * 2) % 11)) % 11
        = substr(facturacion_cuit, 11, 1)::int
    else false end
  ),
  condicion_iva         text check (condicion_iva is null or condicion_iva in ('responsable_inscripto', 'monotributo', 'exento', 'consumidor_final')),
  email_facturas        text check (email_facturas is null or (char_length(email_facturas) <= 254 and email_facturas ~ '^[^\s@]+@[^\s@]+\.[^\s@]{2,}$')),
  domicilio_fiscal      text check (domicilio_fiscal is null or char_length(domicilio_fiscal) <= 200),

  -- Consentimiento: cuándo aceptó Términos y Privacidad al registrarse con email.
  terminos_aceptados_en timestamptz,
  creado_en             timestamptz not null default now(),
  actualizado_en        timestamptz not null default now(),

  constraint anunciante_empresa_con_razon_social check (tipo <> 'empresa' or razon_social is not null)
);

comment on table public.anunciante is 'Anunciante (usuario del sitio). 1:1 con auth.users. Sin datos de autorización.';

create index anunciante_localidad_base_idx on public.anunciante (localidad_base_id) where localidad_base_id is not null;

create trigger anunciante_actualizado_en before update on public.anunciante
  for each row execute function privado.set_actualizado_en();

-- RLS: solo la fila propia. Sin INSERT ni DELETE desde el cliente (el alta es por trigger y la
-- baja, por cascada desde auth.users). anon no accede.
alter table public.anunciante enable row level security;

revoke all on public.anunciante from public, anon, authenticated;
grant select on public.anunciante to authenticated;
-- Permisos por columna: id, terminos_aceptados_en, creado_en y actualizado_en no se editan.
grant update (
  tipo, nombre_visible, razon_social, cuit,
  presentacion, anios_en_la_zona, personal_rango, sitio_web, whatsapp, email_consultas,
  localidad_base_id, direccion,
  facturacion_nombre, facturacion_cuit, condicion_iva, email_facturas, domicilio_fiscal
) on public.anunciante to authenticated;

create policy anunciante_select_propio on public.anunciante
  for select to authenticated
  using ((select auth.uid()) = id);

create policy anunciante_update_propio on public.anunciante
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- ---------------------------------------------------------------------------------------------
-- 2. Alta automática desde auth.users
-- ---------------------------------------------------------------------------------------------
-- Los datos de perfil (tipo, nombre, razón social, CUIT) vienen de user_metadata: no son
-- autorización. Como cualquiera puede llamar a la API de Auth con la clave pública, el trigger
-- valida igual que el servidor: un registro con email y datos inválidos se rechaza.
create or replace function privado.crear_anunciante()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  meta      jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  proveedor text  := coalesce(new.raw_app_meta_data ->> 'provider', 'email');
  v_tipo    text;
  v_nombre  text;
  v_razon   text;
  v_cuit    text;
  v_terminos timestamptz;
begin
  if proveedor = 'email' then
    v_tipo   := meta ->> 'tipo';
    v_nombre := btrim(coalesce(meta ->> 'nombre_visible', ''));
    v_razon  := nullif(btrim(coalesce(meta ->> 'razon_social', '')), '');
    v_cuit   := nullif(regexp_replace(coalesce(meta ->> 'cuit', ''), '[^0-9]', '', 'g'), '');

    if v_tipo is null or v_tipo not in ('particular', 'empresa') then
      raise exception 'Tipo de anunciante inválido' using errcode = '22023';
    end if;
    if coalesce(meta ->> 'acepta_terminos', '') <> 'true' then
      raise exception 'Hay que aceptar los Términos y la Política de privacidad' using errcode = '22023';
    end if;
    if v_tipo = 'particular' then
      v_razon := null;
      v_cuit  := null;
    end if;
    v_terminos := now();
  else
    -- Acceso social (Google, ticket T36): perfil mínimo; los datos se completan después.
    v_tipo   := 'particular';
    v_nombre := left(btrim(coalesce(meta ->> 'full_name', meta ->> 'name', split_part(new.email, '@', 1), '')), 120);
    if char_length(v_nombre) < 2 then
      v_nombre := 'Anunciante';
    end if;
    v_razon := null;
    v_cuit  := null;
    v_terminos := null;
  end if;

  -- Los CHECK de public.anunciante validan nombre, razón social y CUIT.
  insert into public.anunciante (id, tipo, nombre_visible, razon_social, cuit, terminos_aceptados_en)
  values (new.id, v_tipo, v_nombre, v_razon, v_cuit, v_terminos);

  return new;
end;
$$;
revoke execute on function privado.crear_anunciante() from public, anon, authenticated;

create trigger crear_anunciante
  after insert on auth.users
  for each row execute function privado.crear_anunciante();

-- ---------------------------------------------------------------------------------------------
-- 3. Roles de BackOffice (preparado; sin pantalla todavía)
-- ---------------------------------------------------------------------------------------------
create table privado.rol_bo (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  rol        text not null check (rol in ('superadmin', 'administrador', 'moderador', 'finanzas', 'soporte')),
  activo     boolean not null default true,
  creado_en  timestamptz not null default now()
);
comment on table privado.rol_bo is 'Roles de BackOffice. Única fuente de autorización administrativa (nunca user_metadata).';
alter table privado.rol_bo enable row level security;
revoke all on privado.rol_bo from public, anon, authenticated;

-- Para las políticas y el servidor del BackOffice (ticket posterior). Hoy nadie la puede ejecutar
-- desde la API.
create or replace function privado.tiene_rol_bo(p_rol text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from privado.rol_bo r
    where r.usuario_id = (select auth.uid()) and r.activo and r.rol = p_rol
  );
$$;
revoke execute on function privado.tiene_rol_bo(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- 4. Limitador de intentos
-- ---------------------------------------------------------------------------------------------
-- Ventana fija por (clave, acción). La clave es un hash (HMAC) de IP + email que calcula el
-- servidor: no se guarda ni la IP ni el email.
create table privado.limite_intento (
  clave          text not null check (char_length(clave) between 16 and 128),
  accion         text not null check (accion ~ '^[a-z_]{3,40}$'),
  ventana_inicio timestamptz not null default now(),
  intentos       integer not null default 0 check (intentos >= 0),
  primary key (clave, accion)
);
create index limite_intento_ventana_idx on privado.limite_intento (ventana_inicio);
alter table privado.limite_intento enable row level security;
revoke all on privado.limite_intento from public, anon, authenticated;

-- Suma un intento y responde si está permitido y, si no, en cuántos segundos se puede reintentar.
-- En `public` para que el servidor la llame por RPC; solo la ejecuta service_role.
create or replace function public.consumir_limite(
  p_clave text,
  p_accion text,
  p_maximo integer,
  p_ventana_segundos integer
)
returns table (permitido boolean, reintentar_en integer)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_ahora    timestamptz := clock_timestamp();
  v_ventana  interval;
  v_inicio   timestamptz;
  v_intentos integer;
begin
  if p_maximo is null or p_maximo < 1 or p_ventana_segundos is null or p_ventana_segundos < 1 then
    raise exception 'Parámetros inválidos' using errcode = '22023';
  end if;
  v_ventana := make_interval(secs => p_ventana_segundos);

  insert into privado.limite_intento as l (clave, accion, ventana_inicio, intentos)
  values (p_clave, p_accion, v_ahora, 1)
  on conflict (clave, accion) do update
    set ventana_inicio = case when l.ventana_inicio + v_ventana <= v_ahora then v_ahora else l.ventana_inicio end,
        intentos       = case when l.ventana_inicio + v_ventana <= v_ahora then 1 else l.intentos + 1 end
  returning l.ventana_inicio, l.intentos into v_inicio, v_intentos;

  if v_intentos <= p_maximo then
    return query select true, 0;
  else
    return query select false, greatest(1, ceil(extract(epoch from (v_inicio + v_ventana - v_ahora)))::integer);
  end if;
end;
$$;

-- Borra el contador (por ejemplo, después de un ingreso correcto).
create or replace function public.reiniciar_limite(p_clave text, p_accion text)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  delete from privado.limite_intento where clave = p_clave and accion = p_accion;
$$;

revoke execute on function public.consumir_limite(text, text, integer, integer) from public, anon, authenticated;
revoke execute on function public.reiniciar_limite(text, text) from public, anon, authenticated;
grant execute on function public.consumir_limite(text, text, integer, integer) to service_role;
grant execute on function public.reiniciar_limite(text, text) to service_role;

-- ---------------------------------------------------------------------------------------------
-- 5. Borrado de cuentas sin activar (7 días)
-- ---------------------------------------------------------------------------------------------
create or replace function privado.borrar_cuentas_sin_activar()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_borradas integer;
begin
  with borradas as (
    delete from auth.users u
    where u.email_confirmed_at is null
      and u.created_at < now() - interval '7 days'
      and coalesce(u.raw_app_meta_data ->> 'provider', 'email') = 'email'
    returning u.id
  )
  select count(*) into v_borradas from borradas;

  -- Contadores del limitador vencidos (las ventanas duran como mucho horas).
  delete from privado.limite_intento where ventana_inicio < now() - interval '1 day';

  if v_borradas > 0 then
    insert into public.auditoria (actor_rol, accion, entidad, meta)
    values ('sistema', 'borrar_cuentas_sin_activar', 'auth.users', jsonb_build_object('cantidad', v_borradas));
  end if;

  return v_borradas;
end;
$$;
revoke execute on function privado.borrar_cuentas_sin_activar() from public, anon, authenticated;

-- Todos los días a las 06:17 UTC (03:17 en Argentina). Si pg_cron no está, ver docs/cuentas-y-acceso.md.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'borrar-cuentas-sin-activar',
      '17 6 * * *',
      'select privado.borrar_cuentas_sin_activar()'
    );
  end if;
end;
$$;
