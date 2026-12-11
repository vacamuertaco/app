# Cuentas y acceso (VM1-T28 y VM1-T29)

Cuenta de anunciante: registro, activación por email, ingreso, recuperación de contraseña y panel
protegido. Base: PRD §7.1, §7.2, §7.11 y §12, F-01 a F-15 y los diseños de `docs/design/vacamuerta-diseno` (capturas en `docs/design/capturas/cuenta`).

## Modelo (migración `20261205120000_cuentas_anunciante`)

- `public.anunciante`: una fila por usuario de Auth (`id` = `auth.users.id`, borrado en cascada).
  `tipo` particular|empresa, `nombre_visible`, `razon_social` (obligatoria si es empresa), `cuit`
  opcional con dígito verificador (mismo algoritmo que `@vm/validacion`), contacto y facturación,
  y `creado_en`/`actualizado_en`. El perfil público (nombre comercial, logo, verificación) está en
  `public.empresa` desde la migración `20261212120000_mi_empresa` (ver `arquitectura.md`).
- **Alta automática:** el trigger `privado.crear_anunciante` (SECURITY DEFINER, `search_path`
  vacío, sin EXECUTE para la API) crea la fila al registrarse. Como cualquiera puede llamar a Auth
  con la clave pública, valida los datos igual que el servidor: sin tipo válido o sin aceptar los
  términos, el registro se rechaza.
- **RLS:** cada usuario lee y edita solo su fila (UPDATE con USING y WITH CHECK, y GRANT por
  columna: no puede tocar `id`, `tipo`, `creado_en` ni `terminos_aceptados_en`). Sin INSERT ni
  DELETE desde el cliente. `anon` no tiene acceso.
- **Roles de BackOffice** (el acceso a admin.vacamuerta.co está en [arquitectura.md](arquitectura.md#acceso-al-backoffice-appsadmin)): `privado.rol_bo`, en un esquema que la API no expone. Nunca en
  `user_metadata`.
- **Limitador:** `privado.limite_intento` (ventana fija) y `public.consumir_limite` /
  `public.reiniciar_limite`, ejecutables solo por `service_role`. La clave es un HMAC de IP + email:
  la tabla no guarda IPs ni emails.
- **Limpieza:** `privado.borrar_cuentas_sin_activar()` borra las cuentas sin activar de más de
  7 días (y su `anunciante`, en cascada) y los registros viejos del limitador. Se agenda con
  pg_cron (`borrar-cuentas-sin-activar`, todos los días 06:17 UTC) si la extensión está; si no,
  queda la función para correrla a mano o habilitar pg_cron (Database → Extensions) y volver a
  aplicar el bloque final de la migración.

Después de aplicar la migración, regenerar `packages/db/src/types.generated.ts` (en este PR se
editó a mano con la misma forma que genera Supabase).

## Rutas

| Ruta | Qué es |
|------|--------|
| `/cuenta/ingresar`, `/cuenta/crear` | Mismo componente (`modo`). `?next=` solo acepta rutas de la lista blanca |
| `/cuenta/activar` | «Activá tu cuenta desde tu email». Se actualiza sola cuando se activa (consulta `/api/v1/cuenta/activacion`) |
| `/cuenta/activar/vencido` | Link de activación vencido; pedir otro |
| `/cuenta/activada` | «Tu cuenta está activa» |
| `/cuenta/recuperar` | Pedir el link; respuesta idéntica exista o no la cuenta |
| `/cuenta/nueva-contrasena` | Contraseña nueva (solo con una recuperación vigente); si no, «Este link venció» |
| `/cuenta/sesion-expirada` | Sesión vencida |
| `/cuenta` | Panel (protegido) |
| `/auth/callback` | Vuelta de los links (`token_hash` + `type`, o `code`) |
| `/auth/salir` | Cerrar sesión (POST) |

## Seguridad

- Sesión en cookies HttpOnly, Secure y SameSite=Lax. En el servidor, siempre `getUser()`.
- **Sin enumeración:** registro, reenvío y recuperación responden igual exista o no la cuenta (los
  429 de Supabase, que solo ocurren si la cuenta existe, se tratan como enviado). «Email sin
  confirmar» solo aparece con la contraseña correcta.
- **Limitador** (por IP, por email y por IP + email) en ingreso, registro, reenvío, recuperación y
  cambio de contraseña. El reenvío y la recuperación tienen una espera de 60 s del lado del
  servidor. Si el limitador no responde, en producción se rechaza el pedido.
- **Redirecciones:** `next` pasa por `destinoSeguro` (lista blanca de `/cuenta` y sus secciones);
  `/auth/callback` acepta además `/cuenta/activada` y `/cuenta/nueva-contrasena`.
- **Links de los emails:** el origen sale de variables de entorno, nunca del encabezado `Host`.
- **Recuperación:** Supabase tiene un único vencimiento para todos los emails (24 h, el de la
  activación). `/auth/callback` rechaza un link de recuperación con más de 1 hora
  (`recovery_sent_at`) y deja una cookie firmada `vm_recu` ligada al usuario: sin ella, una sesión
  común no puede cambiar la contraseña sin la actual. Al cambiarla se cierra la sesión en todos los
  dispositivos.
- **Cookies propias** (`vm_pend`, `vm_recu`): HttpOnly, firmadas con HMAC (clave derivada de
  `SUPABASE_SERVICE_ROLE_KEY`). Si se rota esa clave, vencen solas.
- **Encabezados:** CSP con nonce por request (`proxy.ts`), HSTS, `X-Content-Type-Options`,
  `Referrer-Policy`, `X-Frame-Options: DENY` / `frame-ancestors 'none'`, `Permissions-Policy`.

## Configuración de Supabase Auth (staging y producción, a mano en el dashboard)

`supabase/config.toml` la deja lista para local y CI. En los proyectos remotos:

1. **Authentication → Sign In / Providers → Email:** *Confirm email* activado; *Secure password
   change* activado; largo mínimo 8 y requisito «letras y números».
2. **Authentication → Emails → SMTP / Rate limits:** *Email OTP expiration* = 86400 s (24 h).
   Frecuencia mínima entre emails: 60 s.
3. **Authentication → URL Configuration:**
   - *Site URL*: el dominio del entorno (producción: `https://vacamuerta.co`).
   - *Redirect URLs*: `https://<dominio>/auth/callback**` y, en staging, los previews:
     `https://app-*-vaca-muerta.vercel.app/auth/callback**` (previews del proyecto `app` en Vercel).
4. **Authentication → Emails → Templates:**
   - *Confirm signup*: asunto «Activá tu cuenta de vacamuerta.co», cuerpo = `supabase/templates/confirmacion.html`.
   - *Reset password*: asunto «Cambiá tu contraseña de vacamuerta.co», cuerpo = `supabase/templates/recuperacion.html`.
   Los links usan `{{ .RedirectTo }}&token_hash={{ .TokenHash }}&type=…`: la app siempre manda un
   `redirectTo` con `?next=`. Si Supabase lo rechaza (no está en *Redirect URLs*), usa la *Site URL*
   y `proxy.ts` reenvía el `token_hash` a `/auth/callback`.

### Remitente (T36, fundador)

El remitente `no-responder@vacamuerta.co` depende del SMTP de Brevo (ticket T36). Mientras tanto,
staging usa el mailer integrado de Supabase, que **solo envía a miembros de la organización** y con
un límite muy bajo (del orden de 2 emails por hora): alcanza para probar, no para usuarios reales.

### Pendientes del ticket T36

- SMTP de Brevo (remitente `no-responder@vacamuerta.co`).
- Google OAuth: credenciales en Supabase y `AUTH_GOOGLE=true` en Vercel. El botón y el callback ya
  están; con la variable apagada no se muestran.
- reCAPTCHA (o equivalente) en registro y recuperación.
