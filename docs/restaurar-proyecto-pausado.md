# Restaurar un proyecto de Supabase pausado

Aplica a `vacamuertaco-production-sp` y `vacamuertaco-staging-sp` (plan Free). Producción es la
urgente: ahí vive `public.waitlist`, la tabla donde la landing guarda los correos.

## Cómo detectarlo

- La landing no guarda correos (el formulario falla).
- El workflow *Keep-alive Supabase* falla y llega la notificación de GitHub (ver
  [keep-alive-supabase.md](keep-alive-supabase.md)).
- `/api/v1/salud` de la app responde `degradado` o `503`.
- En el panel de Supabase el proyecto figura como **Paused** (por API: estado `INACTIVE`).

## Restaurar

1. Entrar al panel de Supabase → el proyecto pausado.
2. Apretar **Restore project** una sola vez.
3. **Esperar.** Puede tardar **más de 5 minutos**. Pasa por `COMING_UP` o `RESTORING` hasta llegar a
   `ACTIVE_HEALTHY`. No volver a apretar el botón ni crear un proyecto nuevo mientras tanto.
4. Si pasan más de ~15 minutos o aparece un error, abrir un ticket de soporte en Supabase indicando
   el ref del proyecto.

> Supabase documenta un plazo máximo para restaurar proyectos Free pausados (más allá de él solo se
> puede descargar un backup). Confirmar el plazo vigente en la documentación de Supabase o en el panel;
> no depender de él: restaurar cuanto antes.

Una restauración conserva los datos. No hace falta recrear tablas ni volver a aplicar migraciones, y
**no se debe recrear `waitlist`**.

## Verificar que quedó bien

1. El estado del proyecto es `ACTIVE_HEALTHY`.
2. Correr a mano el workflow *Keep-alive Supabase* (Actions → Run workflow): los dos jobs en verde.
3. Para producción, comprobar que `waitlist` conserva sus filas con una consulta de solo lectura
   (por ejemplo `select count(*) from public.waitlist`) desde el panel o pidiéndola en una sesión de
   desarrollo. **No hacer una carga de prueba en producción**: ensucia la lista real.
4. Anotar el incidente: cuándo se pausó, cuándo se detectó y cuánto tardó la restauración.

## Mientras la landing no guarda correos

- **Restaurar es lo primero.** Cada minuto de pausa es una ventana en la que se pierden altas.
- **Los correos que se intenten cargar durante la pausa no se guardan** en ningún lado, salvo que el
  repo de la landing tenga su propio registro o cola de errores (confirmarlo allí). Esta documentación
  no puede asumir que exista.
- **Estimar el impacto:** revisar en Vercel (proyecto `landing`) los registros de la función que guarda
  el correo, o las métricas del sitio, para contar cuántos intentos fallaron durante la ventana.
- **Si la pausa se prolonga** (más de ~15 minutos o la restauración falla), el fundador decide si
  mostrar un correo de contacto alternativo en la landing para no perder interesados. Ese cambio
  es en el repo de la landing, que **no se toca desde este repo**.
- No cambiar nada en `landing` ni en `waitlist` como parche: la tabla es de la landing y este repo no
  la altera.

## Prevención

- Keep-alive cada 6 horas (mitigación, no garantía): [keep-alive-supabase.md](keep-alive-supabase.md).
- **Definitivo: pasar Supabase y Vercel a Pro antes del lanzamiento** (decisión DA-31 del fundador).
- Mientras tanto, revisar periódicamente que las corridas del workflow estén en verde.

## Antecedente

El 28/11/2026 aparecieron pausados `vacamuertaco-production-sp` y `vacamuertaco-staging-sp` sin causa
clara. El fundador restauró producción; staging se restauró desde una sesión de desarrollo.
