# CLAUDE.md · vacamuerta.co

Marketplace regional de Vaca Muerta (Empleos, Inmuebles, Vehículos, Servicios). Español rioplatense con voseo en toda la interfaz y los textos.

## Prioridad de fuentes (si hay contradicción, manda la de arriba)
1. Decisiones del fundador: `docs/decisiones-complementarias-*.md` y `docs/decisiones-arquitectura.md`.
2. PRD: `docs/prd-vacamuerta-co.md`. Plan: `docs/plan-de-ejecucion-mvp.md`.
3. Diseño: `docs/design/vacamuerta-diseno` (ver su propio `CLAUDE.md`).
4. Brief de producto: solo orienta.

Los pagos son solo por Mercado Pago (dinero en cuenta, débito y tarjeta de crédito); no hay transferencia bancaria ni revisión previa de los avisos: se publican al instante (decisiones del 04/12/2026, F-01 y F-15; el `CLAUDE.md` de la carpeta de diseño coincide). Las facturas se envían manualmente al principio. Ante la duda, preguntá.

## Reglas permanentes
- **Pixel perfect:** la implementación replica el diseño de `docs/design/vacamuerta-diseno` sin desviaciones. Textos copiados tal cual, tokens en vez de colores sueltos, todos los estados (vacío, cargando, error, éxito), accesibilidad AA.
- **La landing no se rompe.** `vacamuerta.co` sigue sirviendo la landing hasta el lanzamiento (`docs/coexistencia-landing.md`). Indicá siempre si el cambio es LANDING o APP.
- **Precios aprobados** (no cambiar): Destacado $18.000/30 días, Premium $45.000/30 días, Simple $0, vence a los 180 días por defecto desde su publicación o renovación (variable editable por el SuperAdmin en BackOffice › Configuración; se renueva gratis en los 7 días previos, decisiones del 13/12 y 20/12/2026).
- **Seguridad:** RLS activa en toda tabla, el cliente nunca decide importes ni estados, nada de secretos en el código ni en el chat. Datos personales mínimos y sin loguear IP ni user agent.
- **Escala y velocidad:** consultas con índices, paginación por cursor, HTML en servidor, sin `if (seccion === ...)` repartidos (la sección es un dato).
- **No crear proyectos nuevos** de Vercel ni de Supabase. Planes gratuitos por ahora.
- **No construir fases futuras** ni tocar lo marcado como fuera del MVP.

## Base de datos
- Migraciones en `supabase/migrations/`, versionadas, con pruebas pgTAP en `supabase/tests/database/`.
- **No apliques migraciones** a staging ni producción: las aplica quien revisa el PR, primero staging y después producción. Al cambiar el esquema, regenerá `packages/db/src/types.generated.ts` y actualizá `docs/arquitectura.md`.

## Flujo de trabajo
- Una rama y un PR por tarea; no mezclar módulos. `pnpm verificar` (lint, tipos, pruebas y build) tiene que pasar antes de abrir el PR.
- Comandos: `pnpm arrancar` (un solo comando para levantar todo), `pnpm dev`, `pnpm verificar`, `pnpm db:types`.
- Cada PR actualiza `docs/arquitectura.md` con lo que cambia. Esa es la memoria técnica entre sesiones: leela al empezar.
- Commits y PR terminan con las líneas de atribución que indique la sesión.
- Una sesión por PR: al terminar, la sesión siguiente arranca limpia y se orienta con este archivo y `docs/arquitectura.md`.

## Entornos
Staging: `staging.vacamuerta.co` (Supabase staging). Producción: proyecto `app` en Vercel. Detalle en `docs/entornos.md`.
