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

## Publicación de Empleos (Fase 3, PR B)

- **Rutas** (todas bajo `app/cuenta/(panel)`, con la sesión del usuario y RLS; nunca service role):
  `publicar` (categoría y rubro: crea el borrador) → `publicar/[id]` (datos) → `[id]/tipo` →
  `[id]/revisar` → `[id]/publicado`; `avisos` (Mis avisos) y el Panel real en `/cuenta`.
- **IDOR:** cada paso lee el aviso con `leerAvisoPropio(db, usuario.id, id)` (filtra por
  `anunciante_id` además de la RLS) y responde 404 si no es propio, no existe o está eliminado.
  Las server actions repiten la lectura, filtran los `update` por id + dueño + estado actual y nunca
  reciben dueño, estado ni actor desde el cliente.
- **Borrador:** se crea una sola vez al elegir el rubro; cada «Continuar» guarda (orden: leer las
  preguntas actuales → borrarlas → `update` del aviso → insertar las nuevas). Si el `update` o la
  carga de las nuevas falla, se vuelven a insertar las anteriores; si no se pueden leer, no se borra
  nada. Recargar no duplica: el id está en la URL.
  Un borrador incompleto se guarda igual y vuelve con los errores marcados (`modo: "borrador"`).
- **Validación:** `lib/avisos/formulario.ts` traduce el `FormData` a `EntradaAviso` y
  `validarAviso` (packages/validacion) normaliza: beneficios sin repetir, preguntas vacías fuera
  (máx. 5), remoto sin localidad, redirección que apaga email/WhatsApp/CV/preguntas. Los errores
  `aviso_*` de la base se traducen con `interpretarErrorAviso` (nunca texto crudo).
- **«Qué buscamos» (`requisitos`) es obligatorio** en la app y en la base desde la migración
  `20261209120000_requisitos_obligatorio.sql` (publicar sin requisitos: `aviso_atributo_obligatorio:requisitos`).
  La prueba de `empleos.test.ts` aplica esos `update` de `seccion_campo` al comparar con la definición.
- **Editor de «Sobre el puesto»:** Tiptap con extensiones mínimas (p, h3, b, i, u, s, listas, br),
  cargado con `next/dynamic` solo en el paso de datos. El HTML que manda el navegador no se confía:
  `sanearHtml` en el servidor y el CHECK de la base. Las vistas que lo muestran sanean otra vez
  antes de `dangerouslySetInnerHTML`.
- **Tipos pagos sin checkout:** el tipo elegido se guarda en `tipo_elegido_id` y el aviso se
  publica como Simple (`tipo_aviso_id` = simple); la base rechaza publicar un tipo pago si el actor
  no es el sistema (`aviso_requiere_pago`).
- **Mis avisos:** acciones según `accionesDisponibles` (packages/reglas). Lo pausado por la
  moderación no se reactiva desde la cuenta; lo pausado por el anunciante o por denuncias, sí.
  Republicar pasa por la misma publicación (cuenta para el límite diario).
- **Pruebas:** unitarias en `apps/web/pruebas/publicar-empleos.test.ts` (validación, XSS, IDOR,
  orden de guardado, errores de la base) y E2E en `apps/web/e2e` (Playwright contra Supabase local,
  job «e2e» del CI; usuarios creados con la API de administración de la instancia local).
