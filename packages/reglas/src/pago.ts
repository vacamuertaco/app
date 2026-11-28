import type { Resultado } from "./errores";
import type { CategoriaActor } from "./tipos";

/** Estados del pago (PRD §9.2). */
export const ESTADOS_PAGO = ["pendiente", "acreditado", "rechazado", "reembolsado"] as const;
export type EstadoPago = (typeof ESTADOS_PAGO)[number];

/** Referencia a un pago: identidad (P-n) y estado. */
export interface PagoRef {
  readonly id: string;
  readonly estado: EstadoPago;
}

/** Eventos del pago (PRD §9.2). */
export const EVENTOS_PAGO = ["acreditar", "rechazar", "reintentar", "reembolsar"] as const;
export type EventoPago = (typeof EVENTOS_PAGO)[number];

export interface FilaTransicionPago {
  readonly origen: EstadoPago;
  readonly evento: EventoPago;
  readonly destino: EstadoPago;
  readonly actores: readonly CategoriaActor[];
  /** El reintento reutiliza el mismo pago (mismo P-n); no se crea uno nuevo. */
  readonly reutilizaPago: boolean;
  readonly fuente: string;
}

/**
 * Matriz del pago como DATOS. Cada fila es una transición permitida; todo lo que no está
 * acá es inválido. T42/T66 generan desde aquí la restricción en la base.
 */
export const TRANSICIONES_PAGO: readonly FilaTransicionPago[] = [
  {
    origen: "pendiente",
    evento: "acreditar",
    destino: "acreditado",
    actores: ["sistema", "backoffice"], // webhook o acreditación manual (Finanzas)
    reutilizaPago: false,
    fuente: "PRD §9.2",
  },
  {
    origen: "pendiente",
    evento: "rechazar",
    destino: "rechazado",
    actores: ["sistema", "backoffice"], // webhook o Finanzas rechazando un comprobante
    reutilizaPago: false,
    fuente: "PRD §9.2",
  },
  {
    origen: "rechazado",
    evento: "reintentar",
    destino: "pendiente",
    actores: ["anunciante"], // "Reintentar pago"
    reutilizaPago: true, // [PROPUESTA] del PRD: se reutiliza el mismo P-n
    fuente: "PRD §9.2",
  },
  {
    origen: "acreditado",
    evento: "reembolsar",
    destino: "reembolsado",
    actores: ["backoffice"], // manual, Finanzas
    reutilizaPago: false,
    fuente: "PRD §9.2",
  },
];

export interface ContextoPago {
  readonly actor: CategoriaActor;
}

export type ResultadoPago = Resultado<
  { readonly estado: EstadoPago; readonly reutilizaPago: boolean },
  EstadoPago,
  EventoPago
>;

/** Función única y pura que valida una transición del pago. */
export function transicionarPago(
  origen: EstadoPago,
  evento: EventoPago,
  ctx: ContextoPago,
): ResultadoPago {
  const fila = TRANSICIONES_PAGO.find((f) => f.origen === origen && f.evento === evento);
  if (!fila) return { ok: false, error: { codigo: "transicion_invalida", origen, evento } };
  if (!fila.actores.includes(ctx.actor)) {
    return { ok: false, error: { codigo: "actor_no_permitido", origen, evento } };
  }
  return { ok: true, estado: fila.destino, reutilizaPago: fila.reutilizaPago };
}

/** Un estado es final si no tiene salidas en la matriz (`reembolsado`). */
export function esFinalPago(estado: EstadoPago): boolean {
  return !TRANSICIONES_PAGO.some((f) => f.origen === estado);
}
