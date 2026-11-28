# Extractos del PRD: estados del aviso, estados del pago, cobro y vencimientos

Extractos textuales de `prd-vacamuerta-co.md` (versión 1.0, 17/11/2026), secciones 9.1, 9.2, 9.4 y 9.6. El PRD completo vive en el Proyecto "Vaca Muerta" en claude.ai. Donde el documento `decisiones-complementarias-2026-11-28.md` difiera, vale ese documento. Las marcas [PROPUESTA] y [BRECHA] son del PRD original.

## 9.1 Estados del aviso
Un único campo `estado` con seis valores: `borrador`, `pendiente`, `activa`, `pausada`, `vencida`, `rechazada`.

| Desde | Hacia | Acción | Actor | Efectos |
|---|---|---|---|---|
| (nuevo) | `borrador` | Guardar borrador / importar CSV | Anunciante | Sin cobro |
| (nuevo) | `pendiente` | "Publicar" en el paso 4 | Anunciante | Si el tipo es pago se crea un `pago` en Pendiente; `enviado_en = ahora` |
| `borrador` | `pendiente` | Enviar a revisión | Anunciante | Igual que arriba; si es pago, crea el pago |
| `pendiente` | `activa` | Aprobar | Moderador, Administrador, SuperAdmin | `publicado_en = ahora`; `vence_en = ahora + duración del tipo` [PROPUESTA; el prototipo fija +30 días] |
| `pendiente` | `rechazada` | Rechazar | Moderador, Administrador, SuperAdmin | Guardar `motivo_rechazo` [PROPUESTA: obligatorio]; mail al anunciante |
| `rechazada` | `pendiente` | Reenviar (anunciante, tras editar) o Restaurar (BO) | Anunciante / BO | **No se cobra otra vez**; `vence_en = —` |
| `activa` | `pausada` | Pausar | BO o anunciante | Sale del listado |
| `pausada` | `activa` | Reactivar | BO o anunciante | Vuelve al listado; ver §9.6 |
| `activa` / `pausada` | `vencida` | Vencimiento | Sistema (job diario) | Cuando `vence_en < hoy` |
| `vencida` | `activa` | Renovar 30 días | BO | `vence_en = hoy + 30` |
| `vencida` | `pendiente` | Republicar | Anunciante | Si es de pago, **genera pago pendiente nuevo** por el precio vigente; vuelve a revisión |
| cualquiera | (eliminado) | Eliminar | Anunciante (propio), BO | Borrado lógico (no es un estado de la máquina) |

Reglas:
1. Solo `activa` aparece en listados, buscador, mapa, sitemap y feeds. Cualquier otro estado devuelve 404 en la ficha pública.
2. Un aviso `vencida` se mantiene en la cuenta del anunciante para poder republicarlo.
3. La edición de un aviso `activa` por el anunciante [PROPUESTA] lo devuelve a `pendiente` solo si cambia título, descripción, precio o fotos.
4. El cambio de tipo/plan desde el BackOffice es una corrección administrativa y no genera cobro ni reembolso automático.

Nota (decisión del fundador D-08, ver documento de decisiones §7): el Simple se publica directo, por lo que existen además `(nuevo) → activa` y `borrador → activa` solo para tipos sin precio.

## 9.2 Estados del pago
Valores: `pendiente`, `acreditado`, `rechazado`, `reembolsado`.

Transiciones: `pendiente → acreditado` (webhook o botón "Acreditar"), `pendiente → rechazado` (webhook), `rechazado → pendiente` (reintento, se reutiliza el mismo `P-n` [PROPUESTA]), `acreditado → reembolsado` (manual, rol Finanzas; estado final).

Regla: un pago `reembolsado` o `rechazado` **no** habilita la publicación del aviso de pago.

## 9.4 Cobro y checkout (extracto)
- Si `precio_del_tipo > 0`, el aviso se crea en `pendiente` y se crea un `pago` en `pendiente` con importe = precio vigente del tipo (snapshot).
- Transferencia bancaria: se muestran alias o CBU y el importe con referencia `P-n`; el anunciante sube el comprobante; Finanzas acredita manualmente.
- Cuando el pago queda `acreditado` el aviso sigue en `pendiente` para moderación. **El moderador no debe poder aprobar** un aviso de pago con pago `pendiente` o `rechazado` [PROPUESTA].
- Republicar y renovar siguen el mismo flujo: pago nuevo por el precio vigente.

## 9.6 Vencimientos
- `vence_en` se fija al **aprobar**: `publicado_en + duración_del_tipo` (Simple 15 días; Destacado y Premium 30 días por defecto; editable por categoría).
- Job diario (00:05 hora de Argentina): pasa a `vencida` los avisos `activa` o `pausada` con `vence_en < hoy`.
- **Pausa** [PROPUESTA, DA-17, pendiente de aprobación]: el reloj sigue corriendo durante la pausa; "Reactivar" no recalcula; solo "Renovar" extiende.

## Tipos de aviso (aprobados, no cambiar)
Simple $0 por 15 días; Destacado $18.000 por 30 días; Premium $45.000 por 30 días.
