-- BackOffice: verificación en dos pasos (MFA TOTP) e intentos restantes del ingreso
--
-- 1. `public.mi_rol_bo()` pasa a exigir una sesión con nivel de aseguramiento aal2 (la que se
--    obtiene después de verificar el código TOTP). Es la barrera de base de datos: aunque alguien
--    tenga la contraseña de una cuenta con rol, sin el segundo factor la función devuelve null.
-- 2. `public.mi_rol_bo_sin_mfa()` responde por el rol SIN mirar el nivel: la usa el servidor solo
--    para decidir si a esa sesión (aal1) hay que pedirle el código o dar de alta el factor.
--    No otorga acceso a nada.
-- 3. `public.intentos_restantes()` lee cuántos intentos quedan en la ventana de un contador, sin
--    consumir ninguno: alimenta «Te quedan N intentos…» del ingreso.
-- No carga usuarios ni roles. Depende de 20261213120000_acceso_backoffice.

-- ---------------------------------------------------------------------------------------------
-- 1. mi_rol_bo(): ahora exige aal2
-- ---------------------------------------------------------------------------------------------
-- `auth.jwt() ->> 'aal'` sale del JWT que PostgREST ya verificó. Sin ese claim (o con aal1) no hay
-- rol. Sigue sin parámetros: solo responde por quien llama.
create or replace function public.mi_rol_bo()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select r.rol
  from privado.rol_bo r
  where r.usuario_id = (select auth.uid())
    and r.activo
    and (select auth.jwt() ->> 'aal') = 'aal2'
  limit 1;
$$;
comment on function public.mi_rol_bo() is
  'Rol de BackOffice activo del usuario de la sesión, solo si la sesión pasó la verificación en dos pasos (aal2). Null si no. Lo usa apps/admin en cada request.';

revoke execute on function public.mi_rol_bo() from public, anon;
grant execute on function public.mi_rol_bo() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. mi_rol_bo_sin_mfa(): el rol, sea cual sea el nivel de la sesión
-- ---------------------------------------------------------------------------------------------
create or replace function public.mi_rol_bo_sin_mfa()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select r.rol
  from privado.rol_bo r
  where r.usuario_id = (select auth.uid()) and r.activo
  limit 1;
$$;
comment on function public.mi_rol_bo_sin_mfa() is
  'Rol de BackOffice activo del usuario de la sesión, con cualquier nivel (aal1 o aal2). Solo para decidir si pedir o dar de alta el segundo factor: NO autoriza nada.';

revoke execute on function public.mi_rol_bo_sin_mfa() from public, anon;
grant execute on function public.mi_rol_bo_sin_mfa() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 3. intentos_restantes(): lectura del contador del limitador, sin consumir
-- ---------------------------------------------------------------------------------------------
create or replace function public.intentos_restantes(
  p_clave text,
  p_accion text,
  p_maximo integer,
  p_ventana_segundos integer
)
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_inicio   timestamptz;
  v_intentos integer;
begin
  if p_maximo is null or p_maximo < 1 or p_ventana_segundos is null or p_ventana_segundos < 1 then
    raise exception 'Parámetros inválidos' using errcode = '22023';
  end if;

  select l.ventana_inicio, l.intentos into v_inicio, v_intentos
  from privado.limite_intento l
  where l.clave = p_clave and l.accion = p_accion;

  -- Sin contador, o con la ventana ya vencida: el próximo intento abre una ventana nueva.
  if not found or v_inicio + make_interval(secs => p_ventana_segundos) <= clock_timestamp() then
    return p_maximo;
  end if;
  return greatest(0, p_maximo - v_intentos);
end;
$$;
comment on function public.intentos_restantes(text, text, integer, integer) is
  'Intentos que quedan en la ventana actual de un contador de privado.limite_intento (sin consumir). Solo service_role.';

revoke execute on function public.intentos_restantes(text, text, integer, integer) from public, anon, authenticated;
grant execute on function public.intentos_restantes(text, text, integer, integer) to service_role;
