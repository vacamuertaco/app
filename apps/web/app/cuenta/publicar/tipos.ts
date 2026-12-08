/** Estado que devuelven las acciones de los pasos con formulario (Datos y Revisar). */
export interface EstadoPaso {
  /** Error por campo (nombres del formulario: `titulo`, `atributos.experiencia`, …). */
  errores?: Partial<Record<string, string>>;
  /** Error general (servidor, límite, duplicado). */
  mensaje?: string;
  /** El borrador se guardó, aunque falten datos para avanzar. */
  guardado?: boolean;
}
