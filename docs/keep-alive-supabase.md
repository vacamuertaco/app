# Keep-alive de Supabase (VM1-T24)

El plan Free de Supabase pausa los proyectos por inactividad. `vacamuertaco-production-sp` se pausó
sola el 28/11/2026 y la landing no pudo guardar correos hasta que se restauró. Este workflow reduce
ese riesgo.

> **Es una mitigación, no una garantía.** La solución definitiva es pasar Supabase (y Vercel) a Pro
> antes del lanzamiento. Un keep-alive **evita** que un proyecto se pause; **no revive** uno ya
> pausado (ver [restaurar-proyecto-pausado.md](restaurar-proyecto-pausado.md)).

## Qué hace

Archivo: `.github/workflows/keep-alive-supabase.yml`. Corre cada 6 horas (cron `23 */6 * * *`, UTC)
y también a mano (*Run workflow*). Tiene un job por entorno, `STAGING` y `PRODUCTION`, que no se
ocultan entre sí.

Cada job hace **una sola consulta de solo lectura**:

```
GET {URL}/rest/v1/waitlist?select=id&limit=0     (con la clave pública, anon o publishable)
```

- No escribe nada. `limit=0` ejecuta la consulta contra la base pero no devuelve filas, y la RLS de
  `waitlist` tampoco dejaría leerlas con la clave pública.
- No muestra el cuerpo de la respuesta ni la clave en el log; solo el código HTTP y el tiempo.
- Reintenta 2 veces por cortes de red momentáneos. Una pausa es persistente, así que igual falla.
- Solo envía la clave a una URL con la forma `https://<ref>.supabase.co`.

**Se considera viva** una base que devuelve una lista JSON, o a la que PostgREST responde "permiso
denegado" (`42501`): eso también prueba que la API y la base contestan. Falla ante una pausa, un 5xx,
una clave inválida, una URL inválida o un secreto faltante.

### Limitación en producción

No se le aplicó ninguna migración a producción (las del marketplace esperan aprobación, VM1-T23).
Por eso el ping usa `waitlist`, la tabla de la landing, que ya existe en los dos proyectos:

- Está **acoplado a la landing**: si se renombra o se le quitan los permisos de `anon`, el check puede
  empezar a fallar o a dar falsas alarmas.
- La consulta es de solo lectura y devuelve siempre una lista vacía.
- **Pendiente para VM1-T23, con aprobación:** una función de ping dedicada (solo lectura, sin datos)
  en staging y producción, para desacoplarse de la landing.

## Secretos que hay que crear

Los carga el fundador desde los paneles. **No pegar ninguno en el chat ni en el código.**

Dónde: GitHub → repositorio `vacamuertaco/app` → **Settings → Secrets and variables → Actions →
New repository secret**.

| Nombre del secreto               | Proyecto de Supabase          | Valor                                                    |
|----------------------------------|-------------------------------|----------------------------------------------------------|
| `SUPABASE_STAGING_URL`           | `vacamuertaco-staging-sp`     | Project URL: `https://owbxcrdiqkikqzrarugs.supabase.co`  |
| `SUPABASE_STAGING_ANON_KEY`      | `vacamuertaco-staging-sp`     | Clave pública (publishable o anon) del proyecto          |
| `SUPABASE_PRODUCTION_URL`        | `vacamuertaco-production-sp`  | Project URL: `https://pxiznlmghctygtxrctto.supabase.co`  |
| `SUPABASE_PRODUCTION_ANON_KEY`   | `vacamuertaco-production-sp`  | Clave pública (publishable o anon) del proyecto          |

De dónde sacar las claves: panel de Supabase → proyecto → **Project Settings → API Keys** (o
*Connect*). Usar la clave **publishable** o la **anon**. **Nunca la `service_role`**: ese secreto
saltea la RLS y no hace falta acá.

Si falta cualquiera de los cuatro, el job correspondiente **falla** con un mensaje que nombra el
secreto, en vez de pasar en silencio.

## Alertas

Se usa la notificación nativa de GitHub Actions por workflow fallido. No hay integración con Brevo ni
otro canal (todavía no está configurado).

**A quién le llega.** Según la documentación de GitHub, la notificación de un workflow programado va a
la persona que **modificó por última vez la línea del `cron`** en el archivo del workflow (y, si el
workflow se deshabilita, a quien lo hizo o al dueño del repo). En la práctica: quien lleve el
workflow a `main`, o quien edite esa línea después. Si el aviso tiene que llegarle al fundador, que
sea el fundador quien haga ese commit en `main` o quien edite esa línea. Conviene verificarlo con la
primera falla real o forzando una.

**Cómo suscribirse** (por persona, desde su cuenta de GitHub):

1. Avatar → **Settings → Notifications**.
2. En **System → Actions**, elegir **"Send notifications for failed workflows only"** y marcar los
   canales: *Email* y/o *GitHub (web y móvil)*.
3. Para recibirlo también sin ser la persona del cron: en el repo, **Watch → Custom → Actions**.
4. Confirmar que el correo de la cuenta es uno que se revise.

## Para que el workflow empiece a correr

Los workflows con `schedule` **solo corren desde la rama por defecto**, y hoy `main` solo tiene el
README. No se abrió ningún PR a `main`. Hace falta, en este orden:

1. **Crear los 4 secretos** (tabla de arriba).
2. **Llevar el archivo a `main`.** Está en un commit propio que solo agrega el workflow
   (`.github/workflows/keep-alive-supabase.yml`), así que puede ir solo, sin la Fase 1:
   ```bash
   git fetch origin
   git checkout main
   git cherry-pick e6f170f
   git push origin main
   ```
   (o un PR a `main` que contenga solo ese commit). Si el hash cambia por un rebase, buscarlo con
   `git log --oneline -- .github/workflows/keep-alive-supabase.yml`.
3. **Confirmar que los dos proyectos están activos antes de habilitarlo**: ambos en estado
   `ACTIVE_HEALTHY`. Si alguno está pausado, la primera corrida fallará (correctamente).
4. **Primera corrida manual**: Actions → *Keep-alive Supabase* → **Run workflow**. Deben salir
   verdes los dos jobs. Después sigue sola cada 6 horas.

Notas de GitHub: las corridas programadas pueden demorarse unos minutos en horas de mucha carga, y en
repositorios **públicos** GitHub deshabilita los workflows programados tras 60 días sin actividad en
el repo.

## Criterio de aceptación: 7 días sin pausas (en observación)

Esto **no se puede verificar el mismo día**. El ticket queda **en observación** hasta cumplir 7 días
seguidos de corridas registradas, contados desde la primera corrida programada.

Cómo comprobarlo:

1. GitHub → **Actions → Keep-alive Supabase**: en 7 días debe haber unas **28 corridas programadas**
   (4 por día), todas verdes, con los dos jobs (`STAGING` y `PRODUCTION`) en éxito.
2. En el panel de Supabase, ambos proyectos siguen en **Active**, sin eventos de pausa en el período.
3. Cualquier corrida roja o faltante en esos 7 días reinicia el conteo y hay que investigarla.
4. Una verificación rápida sin abrir el panel: pedir a una sesión de desarrollo que liste las corridas
   del workflow y el estado de los dos proyectos.

Si en una ventana de 7 días el workflow corrió bien y el proyecto igual se pausó, el keep-alive **no
alcanza** y el paso a Pro pasa a ser urgente.
