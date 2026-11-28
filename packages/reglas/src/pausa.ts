/**
 * Política del reloj de vencimiento durante la pausa.
 *
 * ⚠ PENDIENTE DE APROBACIÓN DA-17 (resuelve Q-07). Está aislada acá para cambiarla en un
 * solo lugar. Propuesta vigente: el reloj SIGUE CORRIENDO durante la pausa; `reactivar` no
 * recalcula `vence_en`; solo `renovar` lo extiende.
 *
 * La alternativa ("reloj_detenido") corre el vencimiento hacia adelante el tiempo que el
 * aviso estuvo pausado. Existe solo para que el cambio, si DA-17 se rechaza, sea de una línea.
 */
export type PoliticaPausa = "reloj_corre" | "reloj_detenido";

/** Pendiente de aprobación DA-17. */
export const POLITICA_PAUSA: PoliticaPausa = "reloj_corre";

/**
 * `vence_en` resultante al reactivar. `undefined` = no se toca.
 * Con "reloj_detenido" hacen falta `venceEn` y `pausadaEn`; si faltan, no se toca.
 */
export function vencimientoAlReactivar(
  politica: PoliticaPausa,
  datos: { venceEn?: Date | null; pausadaEn?: Date | null; ahora: Date },
): Date | undefined {
  if (politica === "reloj_corre") return undefined;
  const { venceEn, pausadaEn, ahora } = datos;
  if (!venceEn || !pausadaEn) return undefined;
  return new Date(venceEn.getTime() + (ahora.getTime() - pausadaEn.getTime()));
}
