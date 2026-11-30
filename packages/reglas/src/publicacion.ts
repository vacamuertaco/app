import type { ContextoAviso, EstadoAviso } from "./aviso";

/** Un tipo de aviso requiere pago si tiene precio. Regla de datos, no de nombres. */
export function requierePago(tipo: { precioArs: number }): boolean {
  return tipo.precioArs > 0;
}

/**
 * Estado al que pasa un borrador cuando el usuario lo envía:
 * - sin pago (Simple): se publica directo y se revisa después -> "activa".
 * - con pago (Destacado, Premium): queda "pendiente" hasta que el pago se acredite.
 */
export function estadoAlEnviar(ctx: Pick<ContextoAviso, "requierePago">): EstadoAviso {
  return ctx.requierePago ? "pendiente" : "activa";
}

/**
 * "En revisión" no es un estado propio: es un aviso pendiente cuyo pago ya está
 * acreditado (o que no requiere pago). Es lo que ve la cola de moderación.
 */
export function enRevision(estado: EstadoAviso, ctx: ContextoAviso): boolean {
  if (estado !== "pendiente") return false;
  return !ctx.requierePago || ctx.pago === "acreditado";
}

/** Fecha de vencimiento = inicio + duración del tipo de aviso (UTC, días corridos). */
export function fechaVencimiento(inicio: Date, duracionDias: number): Date {
  const d = new Date(inicio.getTime());
  d.setUTCDate(d.getUTCDate() + duracionDias);
  return d;
}
