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

Fuente: PRD §9.1 (aviso), §9.2 (pago), §9.4 (cobro), §8.5 y D-08. Las dos máquinas son
**matrices de datos** (`TRANSICIONES_AVISO`, `TRANSICIONES_PAGO`) con una función única y pura:

```ts
transicionarAviso(estado, evento, {
  tipo,            // { precioArs, duracionDias }: por datos, nunca por nombre
  pago,            // { id, estado } | null: pago vigente (en una renovación, el del ciclo anterior)
  pagoRenovacion,  // { id, estado } | null: pago nuevo de la renovación
  actor,           // "anunciante" | "backoffice" | "sistema"
  ahora, motivo?, venceEn?,
})
  // → { ok: true, estado, efectos } | { ok: false, error: { codigo, origen, evento } }
transicionarPago(estado, evento, { actor })
```

- **Efectos que se devuelven sin aplicar** (aplicarlos y persistirlos es T42):
  - `enviadoEn`: en `publicar` y `enviar`.
  - `publicadoEn`.
  - `venceEn`: `null` significa vaciar.
  - `motivoRechazo`.
  - `crearPago`: pago pendiente por el precio vigente.
  - `pagoVigenteId`: al renovar con precio, el pago de la renovación pasa a ser el vigente.
- **`vence_en` (PRD §8.5):** entrar a `pendiente` o `rechazada` lo deja vacío. Solo `aprobar`,
  `renovar` y `publicar` sin precio lo fijan, con la duración del tipo. Es `timestamptz`; el corte
  de día lo define el job de T45.
- **Renovar con precio (PRD §9.4):** exige un pago nuevo acreditado, distinto del del ciclo
  anterior. No lo crea; lo crea el flujo de cobro.
- **Invariante:** un tipo con precio nunca queda `activa` sin pago acreditado vigente.
- **Errores tipados:** `transicion_invalida`, `actor_no_permitido`, `motivo_obligatorio`,
  `requiere_pago_acreditado`, `aun_vigente`.
- **Actor:** se valida solo por categoría. La matriz por rol es DA-29 y sigue abierta.
- **[PROPUESTA] del PRD, aprobación pendiente (DA-29):** el motivo obligatorio al rechazar y
  que el moderador no apruebe con pago no acreditado.
- **Pausa:** la política del reloj está en `pausa.ts`, **pendiente de aprobación DA-17**.
- **Criterio provisorio:** `republicar` y `reenviar` llevan también al aviso sin precio a
  `pendiente`, al pie de la letra del PRD.
- **`activa → rechazada`:** solo sin precio (revisión posterior, D-08). Para bajar un aviso con
  precio activo se usa `pausar`.
- **Fuera de la máquina:** editar un aviso `activa` (DA-16, sin aprobar), el cambio de tipo o
  plan desde BackOffice (T42) y el efecto de un reembolso sobre el aviso (DA-28).
- **Para la base:** `paresEstadosAviso()` da los pares (origen, destino) con los que T42 genera
  la restricción. El código de `reglas` no nombra secciones ni planes.
