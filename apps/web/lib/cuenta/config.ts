/** Acceso con Google (T36). Apagado hasta que el fundador configure OAuth en Supabase. */
export function googleHabilitado(): boolean {
  return process.env.AUTH_GOOGLE === "true";
}

export const SOPORTE_EMAIL = "soporte@vacamuerta.co";
export const ESPERA_REENVIO_SEGUNDOS = 60;
/** El link de recuperación dura 1 hora (Supabase usa un único vencimiento para todos los emails). */
export const VIGENCIA_RECUPERACION_SEGUNDOS = 60 * 60;
