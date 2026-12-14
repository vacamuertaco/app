import type { ContextoAviso, EstadoAviso } from "./aviso";

/** Un tipo de aviso requiere pago si tiene precio. Regla de datos, no de nombres. */
export function requierePago(tipo: { precioArs: number }): boolean {
  return tipo.precioArs > 0;
}

/**
 * Estado al publicar (F-01, sin revisión previa):
 * - sin pago: se publica al instante -> "activa".
 * - con pago: queda en "borrador" hasta que el pago se acredite (Fase 6).
 */
export function estadoAlPublicar(ctx: Pick<ContextoAviso, "requierePago" | "pago">): EstadoAviso {
  return ctx.requierePago && ctx.pago !== "acreditado" ? "borrador" : "activa";
}

/**
 * Fecha de vencimiento = inicio + duración (UTC, días corridos).
 * Duración nula = no vence (la base ya no la permite para el aviso sin pago desde T109, pero la
 * regla sigue siendo genérica: la duración es un dato de `configuracion`).
 * Es también la regla del recálculo al cambiar la duración: siempre sobre la fecha de publicación.
 */
export function fechaVencimiento(inicio: Date, duracionDias: number | null): Date | null {
  if (duracionDias === null) return null;
  if (!Number.isInteger(duracionDias) || duracionDias < 1)
    throw new RangeError("La duración tiene que ser un entero positivo");
  const d = new Date(inicio.getTime());
  d.setUTCDate(d.getUTCDate() + duracionDias);
  return d;
}

/**
 * Configuración de duraciones (F-05, F-08). Las claves son las de la tabla `configuracion`; el
 * tipo de aviso decide cuál aplica por su `duracionClave`, no por su nombre.
 */
export interface DuracionesConfiguradas {
  readonly [clave: string]: number | null;
}

export function duracionDelTipo(tipo: { duracionClave: string }, config: DuracionesConfiguradas): number | null {
  if (!(tipo.duracionClave in config)) throw new RangeError(`Sin duración configurada: ${tipo.duracionClave}`);
  return config[tipo.duracionClave] ?? null;
}

/** Límite antispam (DA-20): ¿puede publicar uno más hoy? Límite nulo = sin límite. */
export function dentroDelLimiteDiario(publicadosHoy: number, limite: number | null): boolean {
  return limite === null || publicadosHoy < limite;
}
