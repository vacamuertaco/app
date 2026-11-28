/** Errores tipados de las máquinas de estado. */
export const CODIGOS_ERROR = [
  /** No existe la transición (origen, evento) en la matriz. */
  "transicion_invalida",
  /** La transición existe pero no para este tipo (por ejemplo `publicar` directo con precio). */
  "tipo_no_permitido",
  /** La categoría de actor no puede disparar este evento. */
  "actor_no_permitido",
  /** `rechazar` sin motivo. */
  "motivo_obligatorio",
  /** Un aviso con precio no puede quedar `activa` sin pago `acreditado`. */
  "requiere_pago_acreditado",
  /** `vencer` antes de que se cumpla `vence_en`. */
  "aun_vigente",
] as const;
export type CodigoError = (typeof CODIGOS_ERROR)[number];

export interface ErrorTransicion<O extends string = string, E extends string = string> {
  readonly codigo: CodigoError;
  readonly origen: O;
  readonly evento: E;
}

export type Resultado<D, O extends string, E extends string> =
  | ({ readonly ok: true } & D)
  | { readonly ok: false; readonly error: ErrorTransicion<O, E> };
