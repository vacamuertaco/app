-- Acceso al BackOffice (apps/admin, admin.vacamuerta.co)
--
-- `privado.rol_bo` es la única fuente de autorización administrativa (nunca user_metadata) y la API
-- no expone el esquema `privado`. Esta migración agrega dos funciones de lectura en `public` para
-- que el servidor del BackOffice pregunte quién puede entrar. NO carga usuarios ni roles: el alta
-- de cada persona se hace por SQL, a mano, cuando ya creó su cuenta.

-- ---------------------------------------------------------------------------------------------
-- 1. mi_rol_bo(): el rol de BackOffice de quien llama
-- ---------------------------------------------------------------------------------------------
-- Sin parámetros: solo responde por el usuario de la sesión (auth.uid()), así nadie puede preguntar
-- por otra persona. Devuelve null si no tiene rol o si el rol está inactivo. Con una sesión de
-- anunciante común devuelve null.
create or replace function public.mi_rol_bo()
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
comment on function public.mi_rol_bo() is
  'Rol de BackOffice activo del usuario de la sesión (null si no tiene). Lo usa apps/admin en cada request.';

revoke execute on function public.mi_rol_bo() from public, anon;
grant execute on function public.mi_rol_bo() to authenticated;

-- ---------------------------------------------------------------------------------------------
-- 2. email_con_rol_bo(): ¿este email es de una persona con rol activo?
-- ---------------------------------------------------------------------------------------------
-- Para «Olvidé mi contraseña» del BackOffice: el servidor manda el link solo si el email tiene rol,
-- de modo que el BackOffice no se pueda usar para mandar emails a cualquier cuenta. La pantalla
-- responde igual exista o no. Solo service_role (nunca la API pública).
create or replace function public.email_con_rol_bo(p_email text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join privado.rol_bo r on r.usuario_id = u.id and r.activo
    where lower(u.email) = lower(btrim(p_email))
  );
$$;
comment on function public.email_con_rol_bo(text) is
  'true si el email pertenece a una cuenta con rol de BackOffice activo. Solo service_role.';

revoke execute on function public.email_con_rol_bo(text) from public, anon, authenticated;
grant execute on function public.email_con_rol_bo(text) to service_role;
