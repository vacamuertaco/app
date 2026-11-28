/**
 * Tipos compartidos por las máquinas de estado.
 *
 * Un tipo de aviso se describe SOLO por datos (precio y duración), nunca por nombre: así
 * agregar un tipo o una sección no toca este paquete. Los valores vigentes viven en la
 * tabla `tipo_aviso` y se pasan por parámetro.
 */
export interface TipoAviso {
  /** Precio vigente en pesos. 0 = sin precio. */
  readonly precioArs: number;
  /** Duración de la publicación en días. Nunca se hardcodea: viene del tipo. */
  readonly duracionDias: number;
}

/** Categorías de actor de las tablas del PRD. La matriz fina por rol es DA-29 (abierta). */
export const CATEGORIAS_ACTOR = ["anunciante", "backoffice", "sistema"] as const;
export type CategoriaActor = (typeof CATEGORIAS_ACTOR)[number];

/** Un tipo requiere pago si tiene precio. */
export function requierePago(tipo: TipoAviso): boolean {
  return tipo.precioArs > 0;
}

/** fecha + n días corridos (UTC). No muta la entrada. */
export function sumarDias(fecha: Date, dias: number): Date {
  const d = new Date(fecha.getTime());
  d.setUTCDate(d.getUTCDate() + dias);
  return d;
}
