<!-- Una rama y un PR por tarea. Indicá siempre si el cambio es LANDING o APP. -->

**Tarea:** <!-- p. ej. VM1-T58 -->
**Alcance:** <!-- LANDING | APP (apps/web, apps/admin, packages/*, supabase) -->

## Qué cambia


## Base de datos
- [ ] No hay migraciones.
- [ ] Hay migración (en `supabase/migrations/`) con pruebas pgTAP. **No se aplicó a ningún entorno**: se aplica a mano, primero staging y después producción. Archivo(s):
- [ ] Regeneré `packages/db/src/types.generated.ts` (o lo edité a mano y lo aclaro acá).

## Variables de entorno y pasos manuales
- [ ] No hay variables nuevas.
- [ ] Hay variables nuevas (nombres, **sin valores**) y dónde cargarlas (proyecto de Vercel, entorno):

## Seguridad
- [ ] RLS activa en toda tabla nueva; el cliente no decide importes ni estados.
- [ ] Sin secretos en el código; sin IP ni user agent en logs ni auditoría.
- [ ] Cada página y cada server action del BackOffice empieza con `exigirBackoffice()`.

## Diseño y textos
- [ ] Replica el diseño de `docs/design/vacamuerta-diseno` (todos los estados, accesibilidad AA).
- [ ] Textos que el diseño no trae: están marcados «Propio» en `mensajes.ts` y listados acá:

## Verificación
- [ ] `pnpm verificar` en verde.
- [ ] Actualicé `docs/arquitectura.md`.
- [ ] No toca la landing (o lo aclaro).
