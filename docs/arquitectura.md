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

Aviso: `borrador, pendiente, activa, pausada, vencida, rechazada`.
Pago: `pendiente, acreditado, rechazado, reembolsado`.

Aristas, guardas y estados finales están en `packages/reglas/src/{aviso,pago}.ts` y se prueban
exhaustivamente (matrices 6×6 y 4×4). **Provisorias** hasta contrastarlas con PRD §9.1 y §9.2.
"En revisión" no es un estado: es `pendiente` con pago acreditado (o sin pago requerido).
