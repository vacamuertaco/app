import { crearMaquina } from "./maquina";
import type { EstadoPago } from "./pago";

export const ESTADOS_AVISO = [
  "borrador",
  "pendiente",
  "activa",
  "pausada",
  "vencida",
  "rechazada",
] as const;
export type EstadoAviso = (typeof ESTADOS_AVISO)[number];

/**
 * Aristas permitidas (sin guardas). PROVISORIO: re-derivar de PRD §9.1.
 *
 * - borrador -> activa      : solo si el tipo NO requiere pago (se publica directo).
 * - borrador -> pendiente   : solo si el tipo requiere pago.
 * - pendiente -> activa     : si requiere pago, solo con pago acreditado.
 * - activa -> rechazada     : revisión posterior del Simple (D-08).
 * - rechazada -> pendiente  : reenvío tras corregir.
 * - vencida -> activa       : renovar (BO).
 * - vencida -> pendiente    : republicar (pago nuevo si el tipo es de pago).
 */
export const TRANSICIONES_AVISO = {
  borrador: ["pendiente", "activa"],
  pendiente: ["activa", "rechazada"],
  activa: ["pausada", "vencida", "rechazada"],
  pausada: ["activa", "vencida"],
  vencida: ["activa", "pendiente"],
  rechazada: ["pendiente"],
} as const satisfies Record<EstadoAviso, readonly EstadoAviso[]>;

export const maquinaAviso = crearMaquina<EstadoAviso>(ESTADOS_AVISO, TRANSICIONES_AVISO);

/**
 * Contexto que alimenta las guardas. Viene de DATOS (tipo_aviso y pago), nunca
 * del nombre de un plan ni de una sección: agregar una sección no toca este paquete.
 */
export interface ContextoAviso {
  /** `tipo_aviso.precio_ars > 0`. Ver `requierePago`. */
  requierePago: boolean;
  /** Estado del pago vigente del aviso (null si todavía no hay). */
  pago: EstadoPago | null;
}

export type MotivoAviso =
  | "transicion_no_permitida"
  | "requiere_pago"
  | "no_requiere_pago"
  | "pago_no_acreditado";

export type ResultadoAviso = { ok: true } | { ok: false; motivo: MotivoAviso };

export function puedeTransicionarAviso(
  de: EstadoAviso,
  a: EstadoAviso,
  ctx: ContextoAviso,
): ResultadoAviso {
  if (!maquinaAviso.existe(de, a)) return { ok: false, motivo: "transicion_no_permitida" };

  if (de === "borrador" && a === "activa" && ctx.requierePago) {
    return { ok: false, motivo: "requiere_pago" };
  }
  if (de === "borrador" && a === "pendiente" && !ctx.requierePago) {
    return { ok: false, motivo: "no_requiere_pago" };
  }
  if (de === "pendiente" && a === "activa" && ctx.requierePago && ctx.pago !== "acreditado") {
    return { ok: false, motivo: "pago_no_acreditado" };
  }
  return { ok: true };
}

export class ErrorTransicion extends Error {
  constructor(
    readonly de: string,
    readonly a: string,
    readonly motivo: string,
  ) {
    super(`Transición no permitida: ${de} -> ${a} (${motivo})`);
    this.name = "ErrorTransicion";
  }
}

export function transicionarAviso(de: EstadoAviso, a: EstadoAviso, ctx: ContextoAviso): EstadoAviso {
  const r = puedeTransicionarAviso(de, a, ctx);
  if (!r.ok) throw new ErrorTransicion(de, a, r.motivo);
  return a;
}
