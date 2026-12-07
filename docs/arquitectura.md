# Arquitectura (Fase 1)

Monorepo pnpm + Turborepo, TypeScript estricto.

```
apps/web      vacamuerta.co        (Next.js App Router, SSR)
apps/admin    admin.vacamuerta.co  (Next.js, backoffice en /bo)
packages/db          cliente Supabase (público, SSR con cookies HttpOnly, service role) + tipos generados
packages/validacion  esquemas zod y mensajes de error textuales del PRD
packages/reglas      máquinas de estado (aviso, pago) y reglas de publicación. Sin dependencias.
packages/ui          tokens del diseño y componentes (Boton, Campo, Selector, Aviso, Cabecera, Pie, estructura de la cuenta)
packages/config      configuración compartida de ESLint
supabase/            migraciones versionadas y pruebas pgTAP
```

## Un solo comando

```bash
corepack enable && pnpm arrancar
```

Instala con lockfile congelado, prepara `.env.local`, verifica tipos, compila y levanta
web (http://localhost:3000) y admin (http://localhost:3001). Requiere Node 22 (`.nvmrc`).
Sin credenciales de Supabase la app arranca en "modo sin base".

Otros comandos: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm verificar` (todo junto).

## Reglas de diseño

- **Las secciones son datos.** `packages/reglas` no conoce secciones ni nombres de plan: recibe
  `requierePago` (derivado de `tipo_aviso.precio_ars > 0`) y el estado del pago. Agregar una
  sección es un `insert`, no un cambio de código. Hay una prueba que lo garantiza.
- **Dos barreras.** La lógica de negocio vive en `/api/v1` (web) y `/bo` (admin) y usa la
  service role solo en servidor. RLS está activa en toda tabla y es la segunda barrera.
- **Sesión en servidor.** `@supabase/ssr` con cookies HttpOnly; `proxy.ts` refresca el token y
  protege el área de la cuenta, y el servidor valida la sesión con `getUser()` (nunca
  `getSession()`). No hay cliente de auth en el navegador: registro, ingreso y recuperación son
  server actions. Detalle en [cuentas-y-acceso.md](cuentas-y-acceso.md).
- **CSP con nonce.** `proxy.ts` arma una Content-Security-Policy con nonce por request; por eso
  todas las páginas de apps/web se renderizan dinámicamente. Los demás encabezados de seguridad
  están en `next.config.ts`.
- **Paquetes como fuente.** Los paquetes internos exportan TypeScript sin paso de build y las
  apps los transpilan (`transpilePackages`).

## Máquinas de estado

Aviso: `borrador, activa, pausada, vencida, eliminada` (PRD §9.1 ajustado por F-01: se publica al
instante, sin `pendiente` ni `rechazada`). Pago: `pendiente, acreditado, rechazado, reembolsado`.

Aristas, actores (`anunciante`, `moderacion`, `sistema`), guardas y estados finales están en
`packages/reglas/src/{aviso,pago}.ts` y se prueban exhaustivamente (matriz 5×5×3 contra una tabla
escrita a mano, y 4×4 para pagos). La misma tabla vive en la base (`public.aviso_transicion_permitida`
+ trigger en `aviso`), así que una transición fuera de la tabla es imposible tanto por la API como por
SQL directo; pgTAP lo prueba en `supabase/tests/database/08_avisos.test.sql`.

## Avisos (Fase 3)

- **Motor genérico por categoría.** `aviso` tiene los campos comunes como columnas y lo propio de
  cada categoría en `atributos` (jsonb), validado por la base contra `seccion_campo` y en el
  servidor por la misma definición (`packages/validacion/src/empleos.ts`; una prueba compara las
  dos). Inmuebles entra sembrando sus filas en `seccion_campo` y escribiendo su definición.
- **Quién es quién** sale del rol de la conexión, no de datos del cliente: `authenticated` =
  anunciante, `service_role` = moderación (o sistema si el servidor lo declara), `postgres`/pg_cron =
  sistema.
- **Lectura pública:** anon solo ve avisos activos y vigentes, y solo columnas públicas (sin nombre
  real de una empresa confidencial, sin contacto, sin el salario oculto). Los listados y fichas
  (Fase 4) consultan `aviso_publico` con `crearClientePublico()` (sin la sesión del usuario): con la
  sesión, RLS solo muestra los avisos propios.
- **Descripción:** HTML saneado en el servidor con lista blanca (`sanearHtml`) y verificado otra vez
  por un CHECK en la base; el texto plano lo calcula la base.
- **Antispam (DA-20):** límite diario y duplicados en la base (misma transacción que la
  publicación); ráfagas, en el limitador del servidor, que falla cerrado.
