/** Estado de las acciones de «Mi empresa». */
export interface EstadoEmpresa {
  /** Se guardó (el botón pasa a «✓ Cambios guardados»). */
  ok?: boolean;
  /** Error por campo (nombres del formulario). */
  errores?: Partial<Record<string, string>>;
  /** Mensaje general (resumen de errores, servidor, límite). */
  mensaje?: string;
  /** Para que el cliente distinga dos respuestas iguales seguidas. */
  vez?: number;
}

/** Estado de las acciones del logo y de la verificación (mensaje de éxito o de error). */
export interface EstadoAccion {
  ok?: boolean;
  mensaje?: string;
  vez?: number;
}
