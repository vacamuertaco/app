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

// ---------------------------------------------------------------------------------------------
// Notas del BackOffice (BONotas, BONotaEditor)
// ---------------------------------------------------------------------------------------------

/** Resultado de crear / editar una nota. */
export type ResultadoGuardarNota =
  | {
      tipo: "ok";
      id: number;
      slug: string;
      estado: "borrador" | "publicada";
      /** Publicada con fecha futura: se ve en el sitio recién ese día. */
      programada: boolean;
      /** «Ver en el sitio»; null si la nota no es pública todavía o falta `WEB_URL`. */
      urlSitio: string | null;
      /** El sitio ya se enteró; si no, se actualiza solo en 5 minutos. */
      sitioAvisado: boolean;
    }
  | { tipo: "validacion"; errores: ErroresPorCampo }
  /** El cuerpo tenía formato que el texto no conserva y cambió: pedir confirmación en línea. */
  | { tipo: "confirmar_formato" }
  | { tipo: "no_existe" }
  | { tipo: "servidor" };

/** Resultado de publicar, despublicar o eliminar desde el listado. */
export type ResultadoAccionNota =
  | { tipo: "ok"; id: number; titulo: string; sitioAvisado: boolean }
  /** Publicar: falta algo (por ejemplo la fuente). `mensaje` es el texto del aviso del diseño. */
  | { tipo: "faltan"; mensaje: string }
  | { tipo: "no_existe" }
  | { tipo: "servidor" };

export type ErrorImagenNota = "tipo" | "peso" | "ancho" | "error" | "limite";

export type ResultadoPedirSubida =
  | { tipo: "ok"; urlSubida: string; ruta: string }
  | { tipo: "error"; error: ErrorImagenNota };

export type ResultadoProcesarImagen =
  | { tipo: "ok"; url: string; meta: { nombre: string; ancho: number; alto: number; bytes: number } }
  | { tipo: "error"; error: ErrorImagenNota };

// ---------------------------------------------------------------------------------------------
// BackOffice › Configuración (BOConfiguracion): vigencia del aviso Simple
// ---------------------------------------------------------------------------------------------

/** Efecto de un cambio de vigencia sobre los Simple ya publicados (vista previa o resultado). */
export interface EfectoVigencia {
  /** Nueva cantidad de días. */
  dias: number;
  /** Avisos Simple publicados que cambian de fecha de vencimiento. */
  recalculados: number;
  /** De esos, los que quedarían ya vencidos (su nueva fecha ya pasó). */
  pasanAVencer: number;
}

export type ResultadoVistaPreviaVigencia =
  | ({ tipo: "ok" } & EfectoVigencia)
  | { tipo: "validacion"; mensaje: string }
  | { tipo: "servidor" };

export type ResultadoGuardarVigencia =
  | ({ tipo: "ok"; antes: number; cambio: boolean } & EfectoVigencia)
  | { tipo: "validacion"; mensaje: string }
  | { tipo: "servidor" };

/** Resultado de pausar, reactivar o eliminar un aviso, y de descartar un reporte (T76). */
export type ResultadoModeracion =
  | {
      tipo: "ok";
      /** Cómo quedó el aviso. */
      avisoEstado: string;
      /** false: el sitio no confirmó el cambio y lo toma solo en unos minutos. */
      sitio: boolean;
    }
  /** El motivo no sirve: se marca en el campo. */
  | { tipo: "motivo"; mensaje: string }
  /** La base no lo permite (cambió el estado, ya no existe…): reintentar no ayuda. */
  | { tipo: "rechazo"; mensaje: string }
  | { tipo: "servidor" };
