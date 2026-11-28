import { crearMaquina } from "./maquina";

export const ESTADOS_PAGO = ["pendiente", "acreditado", "rechazado", "reembolsado"] as const;
export type EstadoPago = (typeof ESTADOS_PAGO)[number];

/** PROVISORIO: contrastar con PRD §9.2 cuando esté disponible. */
export const TRANSICIONES_PAGO = {
  pendiente: ["acreditado", "rechazado"],
  acreditado: ["reembolsado"],
  rechazado: [],
  reembolsado: [],
} as const satisfies Record<EstadoPago, readonly EstadoPago[]>;

export const maquinaPago = crearMaquina<EstadoPago>(ESTADOS_PAGO, TRANSICIONES_PAGO);

export type MotivoPago = "transicion_no_permitida";

export type ResultadoPago = { ok: true } | { ok: false; motivo: MotivoPago };

export function puedeTransicionarPago(de: EstadoPago, a: EstadoPago): ResultadoPago {
  return maquinaPago.existe(de, a) ? { ok: true } : { ok: false, motivo: "transicion_no_permitida" };
}
