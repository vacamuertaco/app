# Entornos

## Proyectos (conjunto cerrado)

No se crean proyectos nuevos sin consultar. Los únicos que existen y se usan son:

| Plataforma | Proyectos |
|------------|-----------|
| Vercel     | `landing` (no se toca, ni su dominio), `app` (`apps/web`), `app-admin` (`apps/admin`) |
| Supabase   | `vacamuertaco-staging-sp`, `vacamuertaco-production-sp` |

## Builds selectivos (Turborepo)

Cada app define en su `vercel.json` un `ignoreCommand` con `turbo-ignore`, así un cambio que no la
afecta no la redeploya:

| El commit toca…                                   | `app` (web) | `app-admin` |
|---------------------------------------------------|:-----------:|:-----------:|
| solo `apps/web`                                   | compila     | omite       |
| solo `apps/admin`                                 | omite       | compila     |
| `packages/*` (`db`, `ui`, `reglas`, `validacion`) | compila     | compila     |
| raíz: `turbo.json`, `package.json`, lockfile      | compila     | compila     |
| solo `docs/`, `supabase/`, `.github/`             | omite       | omite       |

`turbo-ignore` se fija a la misma versión que `turbo` (2.11.13). Si no puede comparar contra el
deploy anterior, compila (falla hacia el lado seguro). Al subir la versión de `turbo`, subir también
la de `turbo-ignore` en ambos `vercel.json`.

| Entorno     | Supabase (São Paulo)                    | Vercel                  |
|-------------|-----------------------------------------|-------------------------|
| Staging     | `owbxcrdiqkikqzrarugs`                  | Previews y desarrollo   |
| Producción  | `pxiznlmghctygtxrctto`                  | Production (`main`)     |

Los proyectos de us-east-1 (`xdpr…`, `lozd…`) están en desuso y **no se borran**.

## Operación

- **Pausas por inactividad (plan Free):** [keep-alive-supabase.md](keep-alive-supabase.md) (mitigación
  programada, secretos y alertas) y [restaurar-proyecto-pausado.md](restaurar-proyecto-pausado.md)
  (procedimiento de restauración). La solución definitiva es Supabase Pro antes del lanzamiento.

## Variables

| Variable                               | Dónde            | Secreta |
|----------------------------------------|------------------|---------|
| `NEXT_PUBLIC_SUPABASE_URL`             | cliente/servidor | no      |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (o `NEXT_PUBLIC_SUPABASE_ANON_KEY`, legacy) | cliente/servidor | no |
| `SUPABASE_SERVICE_ROLE_KEY`            | solo servidor    | **sí**  |
| `NEXT_PUBLIC_SITE_URL` (opcional)      | servidor (links de los emails) | no |
| `AUTH_GOOGLE` (opcional, `true` para activar; T36) | servidor | no |
| `REVALIDAR_SECRETO` (T58; **el mismo valor en `web` y en `admin`**, mínimo 16 caracteres, recomendado 32 o más al azar) | solo servidor | **sí** |
| `WEB_URL` (T58; solo en `admin`, p. ej. `https://vacamuerta.co`) | solo servidor | no |
| `BREVO_API_KEY` (T109; solo en `web`, clave de la API de Brevo para emails transaccionales) | solo servidor | **sí** |
| `CRON_SECRET` (T109; solo en `web`, mínimo 16 caracteres, recomendado 32 o más al azar) | solo servidor | **sí** |
| `RECAPTCHA_SITE_KEY` (T61/T62; solo en `web`, clave del sitio de reCAPTCHA v3; se entrega al navegador) | servidor (se pasa al cliente) | no |
| `RECAPTCHA_SECRET_KEY` (T61/T62; solo en `web`, clave secreta de reCAPTCHA v3) | solo servidor | **sí** |
| `EMAIL_REMITENTE` (T109; opcional, solo en `web`; por defecto `no-responder@vacamuerta.co`, tiene que ser un remitente verificado en Brevo) | solo servidor | no |

Por entorno en Vercel: *Production* → proyecto de producción; *Preview* y *Development* → staging.
La service role se carga como variable "sensitive", nunca con prefijo `NEXT_PUBLIC_` (el lint y
`server-only` lo impiden) y nunca se commitea. En apps/web también firma las cookies propias de los
flujos de cuenta y las claves del limitador (se deriva una clave con HMAC; ver
[cuentas-y-acceso.md](cuentas-y-acceso.md)): sin ella, en producción el registro y el ingreso no
se atienden (fallan cerrados).

`REVALIDAR_SECRETO` autentica el aviso del BackOffice al sitio (ver «Notas en el BackOffice» en
[arquitectura.md](arquitectura.md)): se carga como variable "sensitive" en **los dos** proyectos de
Vercel (`web` y `admin`) y nunca se commitea. Sin ella (o con menos de 16 caracteres) el sitio rechaza
todo aviso y las notas se actualizan solas a los 5 minutos.

**Emails transaccionales (T109).** La base deja los emails pendientes en la cola pgmq `emails` y la
ruta `GET /api/v1/emails/enviar` de `web` los manda por la API de Brevo (ver «Vencimiento del aviso
Simple» en [arquitectura.md](arquitectura.md)). En **producción** la llama el cron de Vercel una vez por
día (`apps/web/vercel.json`); Vercel le manda `Authorization: Bearer <CRON_SECRET>` solo si la variable
`CRON_SECRET` está cargada en el proyecto. `BREVO_API_KEY` y `CRON_SECRET` se cargan como "sensitive" y
nunca se commitean. Sin `CRON_SECRET` la ruta rechaza todo (401); sin `BREVO_API_KEY` no lee la cola
(503) y los emails esperan. En **staging** (Preview) los cron de Vercel no corren: para probar el envío
se llama la ruta a mano con el secreto de Preview:
`curl -H "Authorization: Bearer $CRON_SECRET" https://staging.vacamuerta.co/api/v1/emails/enviar`.
La respuesta solo trae cantidades (enviados, descartados, archivados, pendientes).

**reCAPTCHA v3 (T61/T62: consultas y postulaciones).** Claves en https://www.google.com/recaptcha/admin (tipo v3, dominio
`vacamuerta.co`). `RECAPTCHA_SITE_KEY` y `RECAPTCHA_SECRET_KEY` se cargan en el proyecto `web` de Vercel; la secreta como
"sensitive" y nunca se commitea. **Producción**: hacen falta las dos claves reales; sin ellas (o con las de prueba) los
formularios no envían (falla cerrado). **Local y Preview (staging)**: sin variables se usan las **claves de prueba
públicas de Google** (sitio `6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI`, secreta
`6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe`; son públicas y aprueban todo): el navegador no carga el script de Google y manda un
token fijo que el servidor acepta solo cuando `VERCEL_ENV` no es `production`. Para probar reCAPTCHA real en Preview
se cargan claves reales en *Preview*. En la CI y el E2E no hace falta ninguna variable.

**Bucket de CV (T62).** El bucket privado `cv` lo crea la migración `20261217120000_contactos_y_postulaciones.sql`; no
hay que crearlo a mano. La limpieza de archivos subidos y nunca asociados a una postulación corre en el cron de Vercel
(`/api/v1/cv/limpiar`, una vez por día, con `CRON_SECRET`); en Preview se puede llamar a mano igual que la ruta de emails.

`NEXT_PUBLIC_SITE_URL` fija el origen de los links de los emails (por ejemplo
`https://vacamuerta.co`). Si falta, se usa `VERCEL_PROJECT_PRODUCTION_URL` en producción y
`VERCEL_BRANCH_URL`/`VERCEL_URL` en preview (variables del sistema de Vercel). Nunca se usa el
encabezado `Host` de la request.

## Cambios de esquema

Todo cambio es una migración versionada en `supabase/migrations/`; no hay cambios manuales.
1. Escribir la migración y probarla (pgTAP en CI).
2. Aplicar **primero en staging** y verificar paridad.
3. Aplicar en producción **solo con aprobación explícita**.

Los datos iniciales (secciones, localidades, tipos de aviso, rubros) viajan en migraciones, por
eso staging y producción quedan iguales. Las coordenadas (`lat`/`lng`) de las 27 localidades vienen de
Georef (consulta del 2026-11-30, VM1-T25); `campo-grande` es el centroide del municipio, porque no existe
como localidad en Georef.

### Versiones de migración

El MCP de Supabase registra cada migración con la hora de aplicación, que difiere entre proyectos.
Para que el nombre de archivo coincida con lo registrado se reconcilia con `supabase migration repair`
(o su equivalente sobre `supabase_migrations.schema_migrations`). Ver el registro al pie.

## Registro de versiones de migración

Aplicadas en **staging** (`owbxcrdiqkikqzrarugs`) con el MCP de Supabase; los archivos se
renombraron a la versión que quedó registrada:

| Archivo (versión)                              | Staging | Producción |
|------------------------------------------------|---------|------------|
| `20261117175508_create_waitlist` (baseline)    | registro reconciliado (ver abajo) | ya registrada |
| `20261128174843_extensiones`                   | aplicada | pendiente de aprobación |
| `20261128174906_funciones_base`                | aplicada | pendiente de aprobación |
| `20261128174914_geografia`                     | aplicada | pendiente de aprobación |
| `20261128174927_catalogo`                      | aplicada | pendiente de aprobación |
| `20261128174937_tipo_aviso`                    | aplicada | pendiente de aprobación |
| `20261128174945_auditoria`                     | aplicada | pendiente de aprobación |
| `20261128174950_permisos_internos`             | aplicada | pendiente de aprobación |
| `20261128175001_seed_secciones_y_geografia`    | aplicada | pendiente de aprobación |
| `20261128175004_seed_tipos_aviso`              | aplicada | pendiente de aprobación |
| `20261128175012_seed_rubros_servicios`         | aplicada | pendiente de aprobación |
| `20261128203314_fix_publico_rubros_servicios`  | aplicada | pendiente de aprobación (se aplica después del seed; corrige `publico` según DA-06) |
| `20261128204156_seed_taxonomia_da06`           | aplicada | pendiente de aprobación (rubros de Empleos, tipos de Vehículos, rubros del hogar y listas de Empleos, según DA-06) |
| `20261130185136_coordenadas_localidades`       | aplicada | pendiente de aprobación (`lat`/`lng` de las 27 localidades, fuente Georef del 2026-11-30) |
| `20261205120000_cuentas_anunciante`            | **pendiente** (VM1-T28; la aplica la coordinación) | pendiente de aprobación (anunciante, alta automática, roles de BackOffice, limitador, limpieza con pg_cron) |

- **Baseline `create_waitlist`:** la tabla la creó la landing y existe en ambos proyectos con
  versiones distintas (producción `20261117175508`, staging `20261117200133`). En staging se alineó
  la fila de `supabase_migrations.schema_migrations` a `20261117175508` (equivale a
  `supabase migration repair`; solo metadata, el esquema no se tocó). El archivo es solo para
  local/CI y **no se aplica en remoto**.
- **Producción:** al aplicar con el MCP cada migración se registra con la hora de aplicación, que no
  coincide con el nombre del archivo. Después de aplicar hay que alinear el registro a las versiones
  de la tabla (`supabase migration repair --status applied <versión>` o el `update` equivalente).
  Se hace en el mismo paso aprobado, y se anota acá.
- No hay CLI de Supabase ni token en el entorno de desarrollo remoto, por eso no se usó `db push`.

### Reconciliación de versiones (VM1-T25, 30/11/2026)

Se comparó el repositorio contra el registro de migraciones de **staging**: 13 archivos en
`supabase/migrations/` y 13 filas registradas, con **las mismas versiones y los mismos nombres**,
en orden cronológico y sin versiones duplicadas. No hubo que renombrar ningún archivo.

Después de aplicar las coordenadas (`20261130185136_coordenadas_localidades`) se repitió la comparación:
**14 de 14**, sin diferencias. Staging queda con **14 migraciones** registradas; el archivo se renombró a
la versión que registró el MCP, como en las anteriores.

- La comparación se hizo con el listado de migraciones de staging (`list_migrations` del MCP de
  Supabase) y los nombres de archivo, porque la CLI de Supabase (`supabase migration list`) no está
  instalada ni hay token en el entorno de desarrollo remoto. Equivale a ese comando contra staging.
- Para repetirla con la CLI: `supabase migration list --linked` (staging) y comparar la columna
  *Local* contra *Remote*; no deben aparecer diferencias.

### Producción: estado esperado y plan (VM1-T23)

**Producción (`vacamuertaco-production-sp`) no se toca en este ticket ni se le aplica nada.**

- **Estado esperado hoy:** una única migración registrada, la baseline de la landing,
  `20261117175508_create_waitlist`, y una única tabla en `public`, `waitlist`. No existe nada del
  marketplace. Es el estado que se observó el 28/11/2026; **no se volvió a consultar** al hacer
  esta reconciliación, así que antes de aplicar hay que verificarlo de nuevo.
- **Qué se aplicará más adelante (ticket VM1-T23, solo con aprobación explícita del fundador),
  en este orden y sin la baseline (13 migraciones):**
  1. `20261128174843_extensiones`
  2. `20261128174906_funciones_base`
  3. `20261128174914_geografia`
  4. `20261128174927_catalogo`
  5. `20261128174937_tipo_aviso`
  6. `20261128174945_auditoria`
  7. `20261128174950_permisos_internos`
  8. `20261128175001_seed_secciones_y_geografia`
  9. `20261128175004_seed_tipos_aviso`
  10. `20261128175012_seed_rubros_servicios`
  11. `20261128203314_fix_publico_rubros_servicios`
  12. `20261128204156_seed_taxonomia_da06`
  13. `20261130185136_coordenadas_localidades`

  A esa lista se sumarán las migraciones que se agreguen antes (por ejemplo, la función de ping
  dedicada que VM1-T24 dejó para VM1-T23).
- **Cómo se aplicará:** en ese orden, una por una, verificando cada paso. Al terminar, alinear el
  registro de versiones con los nombres de archivo (las versiones que registra el MCP son la hora de
  aplicación y difieren de las del repo), igual que se hizo en staging. Después, comparar el esquema y
  los datos contra staging.
- **Qué no cambia:** `waitlist` no se recrea ni se altera, y los 2 correos existentes no se tocan.

### Cómo decide `turbo-ignore` (verificado en Vercel)

- Compara contra el **último deploy exitoso de esa rama**, no contra el commit inmediato anterior.
  Si entre ese deploy y el commit nuevo hubo cambios que afectan a la app, compila aunque el último
  commit sea solo de documentación. Es el comportamiento correcto, pero tenerlo presente al probar.
- Un deploy que Vercel cancela en cola porque llegó un commit más nuevo figura como `CANCELED`,
  igual que uno omitido por el filtro; la diferencia es que el omitido sí tiene eventos de build con
  la salida de `turbo-ignore`.
- **Deprecación:** `turbo-ignore` imprime que está deprecado a favor del salto de proyectos no
  afectados que trae Vercel (`enableAffectedProjectsDeployments`, "Skip deployments when there are no
  changes to the root directory or its dependencies"). Hoy funciona y se mantiene porque el requisito
  es el filtro de Turborepo. Cambiar al mecanismo nativo es una decisión pendiente.

### Probar el filtro localmente

Desde el directorio de la app, simulando el deploy anterior con `VERCEL_GIT_PREVIOUS_SHA`
(salida `0` = omite el build, `1` = compila):

```bash
cd apps/web && VERCEL_GIT_PREVIOUS_SHA=<sha-anterior> npx turbo-ignore@2.11.13 @vm/web; echo $?
```
