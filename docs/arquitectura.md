# Arquitectura (Fase 1)

Monorepo pnpm + Turborepo, TypeScript estricto.

```
apps/web      vacamuerta.co        (Next.js App Router, SSR)
apps/admin    admin.vacamuerta.co  (Next.js, backoffice en /bo)
packages/db          cliente Supabase (público, SSR con cookies HttpOnly, service role) + tipos generados
packages/validacion  esquemas zod y mensajes de error textuales del PRD
packages/reglas      máquinas de estado (aviso, pago) y reglas de publicación. Sin dependencias.
packages/ui          tokens CSS y componentes base (Cabecera, Pie, Boton, Contenedor)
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
  el layout resuelve la sesión con `getClaims()` antes de renderizar. No hay cliente de auth en el
  navegador.
- **Paquetes como fuente.** Los paquetes internos exportan TypeScript sin paso de build y las
  apps los transpilan (`transpilePackages`).

## Máquinas de estado (`packages/reglas`, VM1-T21)

Fuente: PRD §9.1 (aviso), §9.2 (pago) y D-08. Las dos máquinas son **matrices de datos**
(`TRANSICIONES_AVISO`, `TRANSICIONES_PAGO`) y cada una tiene una función única y pura:

```ts
transicionarAviso(estado, evento, { tipo, pago, actor, ahora, motivo?, venceEn? })
  // → { ok: true, estado, efectos } | { ok: false, error: { codigo, origen, evento } }
transicionarPago(estado, evento, { actor })
```

- **El tipo se describe por datos** (`precioArs`, `duracionDias`), nunca por nombre.
- **Los efectos** (`publicadoEn`, `venceEn`, `motivoRechazo`, `crearPago`) se devuelven y no
  se aplican. Aplicarlos y persistirlos es T42.
- **Errores tipados:** `transicion_invalida`, `tipo_no_permitido`, `actor_no_permitido`,
  `motivo_obligatorio`, `requiere_pago_acreditado`, `aun_vigente`.
- **Invariante:** un tipo con precio nunca queda `activa` sin pago `acreditado`.
- **Actor:** se valida solo por categoría (anunciante, backoffice, sistema). La matriz por rol
  es DA-29 y sigue abierta.
- **Pausa:** la política del reloj está aislada en `pausa.ts`, **pendiente de aprobación DA-17**.
- **Para la base:** `paresEstadosAviso()` da los pares (origen, destino) con los que T42 genera
  la restricción.
- **Prueba de independencia:** el código de `reglas` no nombra secciones ni planes.
