# Decisiones de arquitectura · vacamuerta.co

Registro de decisiones tomadas antes de empezar el desarrollo. Complementa `prd-vacamuerta-co.md`.

**Criterio rector:** toda recomendación se evalúa pensando en que el sistema pueda escalar (más secciones, más avisos, más tráfico) sin rehacer lo ya construido.

**Estado del trabajo:** fase de revisión. Todavía no se desarrolla; se revisa el diseño para evitar errores antes de escribir código.

## 17/11/2026

| # | Decisión | Detalle |
|---|---|---|
| D-01 | Stack | Next.js (App Router) en Vercel, monorepo `apps/web` + `apps/admin` (`admin.vacamuerta.co`) y paquetes `db`, `validacion` (zod con los mensajes del PRD), `ui`, `reglas` (máquinas de estado) |
| D-02 | Base de datos y servicios | Supabase: Postgres, Auth (cookies HttpOnly vía `@supabase/ssr`, MFA TOTP en BackOffice), Storage (bucket público de fotos y logos, bucket privado de CV y comprobantes), pg_cron (vencimientos y recordatorios), pgmq (cola de salida de mails y notificaciones) |
| D-03 | Lógica de negocio | Capa intermedia en Next.js (`/api/v1`, `/bo`); RLS como segunda barrera |
| D-04 | Región | **São Paulo (`sa-east-1`)**. Funciones de Vercel en `gru1` |
| D-05 | Plan de Supabase | Se sigue en **Free** por ahora (máx. 2 proyectos activos). Pendiente pasar a Pro antes del lanzamiento de la Fase 1 (backups y sin pausa por inactividad) |
| D-06 | Búsqueda y facetas | **Postgres** (tsvector en español + unaccent + pg_trgm, conteos con `FILTER`, columnas derivadas indexadas para rangos). Motor externo solo si las facetas superan 400 ms p95 |
| D-07 | Modelo del aviso | Tabla `aviso` con campos comunes + `atributos jsonb` validado por sección (pg_jsonschema); los campos filtrables se extraen a columnas indexadas |
| D-08 | Moderación (Q-03) | **Aviso Simple se publica directo** (`activa`) con revisión posterior: el moderador puede pausarlo o rechazarlo después. Destacado y Premium quedan en `pendiente` hasta que el pago esté acreditado y pasan por revisión antes de publicarse |
| D-09 | Pagos | API de Mercado Pago (Checkout Pro + webhook). **Sin cuenta ni credenciales todavía**: el cobro se construye detrás de una interfaz de proveedor, con transferencia manual operativa desde el inicio y Mercado Pago enchufable cuando haya cuenta |
| D-10 | Dominio y rutas | **Un solo dominio con rutas por sección**, no un subdominio por categoría. Rutas del PRD: `/empleo/`, `/vivienda/`, `/vehiculos/`, `/proveedores/`. Subdominios solo para lo técnicamente distinto: `admin.vacamuerta.co` (BackOffice) y, si hace falta más adelante, `api.` e `img.` |
| D-11 | Correo | **Brevo (API)** para todos los correos transaccionales (§13.2 del PRD). Los mails salen de la cola pgmq hacia la API de Brevo |
| D-12 | Servicios de Google | **Login social con Google** (OAuth), **Google Maps** (mapa del aviso de Vivienda y de la empresa; geocodificación de la dirección) y **reCAPTCHA** (formularios públicos y de acceso) |

### Fundamentos de D-10 (para no rediscutirlo)

- **SEO:** el PRD (§4.2 y §14.1) busca que las secciones editoriales y los avisos se refuercen entre sí bajo un mismo dominio. Con subdominios la autoridad tiende a repartirse.
- **Secciones configurables:** Configuración (§8.10) permite crear secciones sin desarrollo. Un subdominio por sección exigiría DNS, certificado y dominio en Vercel por cada una.
- **Sesión única:** la cabecera común, «Mi panel» y «Publicar aviso» comparten sesión. Entre subdominios habría que compartir cookies, abrir CORS y registrar cada host en Google OAuth y Supabase Auth.
- **Cómo se escala sin subdominios:** monolito modular con un módulo por sección y un núcleo compartido (avisos, contactos, pagos, cuenta); la sección como dato (definición de campos, filtros, facetas y tipos de aviso), sin `if (seccion === …)` repartidos; si una sección crece, se separa a otro proyecto de Vercel y se sirve bajo la misma ruta con rewrites o microfrontends, sin cambiar URLs; ISR con invalidación al aprobar, pausar o vencer; particionar `contacto` y `auditoria` por fecha cuando crezcan.
- **Nombres de sección a fijar antes de definir rutas** (cambiarlas después cuesta SEO): Inmuebles = «Vivienda y hospedaje» (la página se titula «Inmuebles»); Autos = «Vehículos»; Servicios = «Proveedores y servicios».

### Puntos a revisar de D-11 y D-12 (pendientes, sin decidir)

- **Brevo:** configurar SPF, DKIM y DMARC en `vacamuerta.co`; definir si las plantillas viven en Brevo o en el código; definir la política de reintentos y de rebotes. Si «Noticias de vacamuerta.co» (§7.11) y la landing usan Brevo para campañas, conviene separar listas de marketing de las transaccionales.
- **Login con Google:** sigue abierta la Q-04 (¿solo `@gmail.com` o cualquier cuenta de Google, incluido Workspace?). Recomendación para escalar: cualquier cuenta de Google verificada. Registrar los orígenes y redirecciones de producción, staging y previews en Google Cloud.
- **Google Maps:** definir qué APIs se usan (Maps Embed, Geocoding, Places si se agrega autocompletar de dirección) y restringir las claves por dominio y por API; fijar un tope de gasto en Google Cloud.
- **reCAPTCHA:** elegir la versión (v3 invisible, como pide el PRD en §14.6, o Enterprise) y en qué formularios va: contacto y postulación, registro, ingreso, consulta de Ayuda y suscripción de la landing.

## Infraestructura vigente (migración a São Paulo completada el 17/11/2026)

**Supabase** (organización `vacamuertaco`, plan Free)

| Proyecto | Ref | Región | Estado |
|---|---|---|---|
| `vacamuertaco-production-sp` | `pxiznlmghctygtxrctto` | sa-east-1 | **Activo · producción.** Tabla `waitlist` con los suscriptores de la landing |
| `vacamuertaco-staging-sp` | `owbxcrdiqkikqzrarugs` | sa-east-1 | **Activo · staging.** Tabla `waitlist` vacía |
| `vacamuertaco-Production` | `xdprabtkwvteyjbxemfw` | us-east-1 | Pausado (reemplazado). Eliminar cuando se confirme que no hace falta |
| `Vacamuerta-staging` | `lozdklwudlzfwgshdntq` | us-east-1 | Pausado (reemplazado, vacío). Eliminar |

**Vercel** (equipo `vaca-muerta`)

| Proyecto | Repo | Supabase producción | Supabase preview/dev | Región de funciones |
|---|---|---|---|---|
| `landing` (vacamuerta.co, www.vacamuerta.co) | `vacamuertaco/landing` | production-sp | staging-sp | gru1 (redesplegado) |
| `app` | `vacamuertaco/app` (commit inicial) | production-sp | staging-sp | gru1 |

Pendiente: en `app`, reemplazar `SUPABASE_SERVICE_ROLE_KEY` (production, preview, development) por las claves secretas de los proyectos nuevos; se copian desde el panel de Supabase (Settings › API keys).
