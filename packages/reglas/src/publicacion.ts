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
 * Es también la regla del recálculo al cambiar la duración: siempre desde el inicio de la
 * vigencia (`inicioVigencia`: la última renovación o, si no hubo, la publicación).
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
 * Desde cuándo se cuentan los días: la última renovación gratuita o, si no hubo, la publicación.
 * Republicar borra la renovación (la base la pone en null), así que vuelve a contar desde ahí.
 */
export function inicioVigencia(aviso: { publicadoEn: Date; renovadoEn: Date | null }): Date {
  return aviso.renovadoEn ?? aviso.publicadoEn;
}

/**
 * ¿Se puede renovar gratis ahora? Solo un aviso activo de un tipo sin pago, que todavía no venció
 * y vence dentro de los próximos `ventanaDias` días (la misma ventana en que sale el email «por
 * vencer»). La base vuelve a decidirlo (trigger del aviso): esto es para mostrar el botón.
 */
export function renovacionDisponible(ctx: {
  estado: EstadoAviso;
  requierePago: boolean;
  venceEn: Date | null;
  ahora: Date;
  ventanaDias: number;
}): boolean {
  if (ctx.estado !== "activa" || ctx.requierePago || ctx.venceEn === null) return false;
  const restante = ctx.venceEn.getTime() - ctx.ahora.getTime();
  return restante > 0 && restante <= ctx.ventanaDias * 86_400_000;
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
