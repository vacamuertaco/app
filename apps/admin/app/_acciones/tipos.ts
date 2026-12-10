import type { ErroresPorCampo } from "@vm/validacion";

/** Datos del alta del segundo factor (código QR y clave). Nunca incluye la contraseña. */
export interface DatosAltaFactor {
  factorId: string;
  qr: string;
  secret: string;
}

/**
 * Estado del formulario de ingreso (BOLogin). Una sola action atiende los tres pasos:
 * inicial → email y contraseña · verificacion → código de 6 dígitos de la app de autenticación ·
 * alta → primera vez: escanear el QR y confirmar con un código · exito → ya entró.
 */
export interface EstadoIngreso {
  estado: "inicial" | "verificacion" | "alta" | "exito";
  errores?: ErroresPorCampo;
  /**
   * credenciales: genérico (no revela si el email existe) · limite: demasiados intentos ·
   * servidor: falla nuestra · codigo: el código de 6 números no es el que espera la app.
   */
  error?: "credenciales" | "limite" | "servidor" | "codigo";
  /** Para volver a llenar el campo. */
  email?: string;
  /** Intentos que quedan antes del bloqueo (solo con `error: "credenciales"`). */
  restantes?: number;
  /** Primer nombre para el saludo de «Listo, Ana»; null si no lo conocemos. */
  nombre?: string | null;
  destino?: string;
  /** Con `estado: "alta"`: el QR y la clave del factor que se está dando de alta. */
  alta?: DatosAltaFactor;
  /** Con `estado: "exito"`: de qué paso viene (cambia el texto del botón, como en el prototipo). */
  desde?: "verificacion" | "alta";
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
  /** El código de dos pasos ya se verificó: si algo más falla, no hace falta pedirlo de nuevo. */
  codigoOk?: boolean;
  errores?: ErroresPorCampo;
  error?: string;
}
