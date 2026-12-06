import type { ErroresPorCampo } from "@vm/validacion";

/** Estado de los formularios con campos (ingresar, crear, contraseña nueva). */
export interface EstadoFormulario {
  errores?: ErroresPorCampo;
  /** Error general, arriba del formulario. */
  error?: string;
  /** Valores para volver a llenar el formulario (nunca la contraseña). */
  valores?: Record<string, string>;
}

/** Estado de los pedidos de email (reenviar activación, recuperar contraseña). */
export interface EstadoEnvio {
  estado: "inicial" | "enviado" | "error";
  email?: string;
  /** Segundos a esperar antes de poder pedir otro. */
  espera?: number;
  errores?: ErroresPorCampo;
  error?: string;
}

export interface EstadoNuevaContrasena {
  estado: "inicial" | "exito" | "error" | "vencido";
  errores?: ErroresPorCampo;
  error?: string;
}
