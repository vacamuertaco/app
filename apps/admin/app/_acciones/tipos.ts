import type { ErroresPorCampo } from "@vm/validacion";

/** Estado del formulario de ingreso. Nunca incluye la contraseña. */
export interface EstadoIngreso {
  estado: "inicial" | "exito";
  errores?: ErroresPorCampo;
  /** credenciales: genérico (no revela si el email existe) · limite: demasiados intentos · servidor: falla nuestra. */
  error?: "credenciales" | "limite" | "servidor";
  /** Para volver a llenar el campo. */
  email?: string;
  /** Primer nombre para el saludo de «Listo, Ana»; null si no lo conocemos. */
  nombre?: string | null;
  destino?: string;
}

/** Pedido del link de recuperación. */
export interface EstadoRecuperar {
  estado: "inicial" | "enviado" | "error";
  email?: string;
  /** Segundos a esperar antes de poder pedir otro. */
  espera?: number;
  errores?: ErroresPorCampo;
  error?: string;
}

/** Contraseña nueva (recuperación) o cambio de contraseña con la sesión abierta. */
export interface EstadoContrasena {
  estado: "inicial" | "exito" | "error" | "vencido";
  errores?: ErroresPorCampo;
  error?: string;
}
