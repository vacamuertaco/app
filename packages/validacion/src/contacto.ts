import { z } from "zod";
import { msg } from "./mensajes";
import { LARGO_MAXIMO_EMAIL, REGEX_EMAIL, normalizarEmail } from "./cuenta";

/**
 * Formulario de Contacto (docs/design/vacamuerta-diseno/pantallas/Contacto.dc.html). Las mismas
 * reglas en el cliente y en el servidor. El diseño no marca obligatorios ni trae errores: son
 * obligatorios nombre, email y mensaje (sin ellos no se puede responder); el código es opcional.
 */

/** Motivos del selector, en el orden del diseño. */
export const MOTIVOS_CONTACTO = [
  "Consulta general",
  "Problema con mi cuenta",
  "Pagos y facturación",
  "Problema con un aviso mío",
  "Prensa",
  "Otro",
] as const;

export type MotivoContacto = (typeof MOTIVOS_CONTACTO)[number];

export const LARGO_MAXIMO_NOMBRE_CONTACTO = 120;
export const LARGO_MAXIMO_MENSAJE_CONTACTO = 2000;
export const LARGO_MAXIMO_CODIGO_AVISO = 20;

const texto = z.preprocess((v) => (typeof v === "string" ? v : ""), z.string());

export const esquemaContacto = z.object({
  nombre: texto.transform((v) => v.trim()).pipe(
    z
      .string()
      .min(1, msg("contactoNombreObligatorio"))
      .max(LARGO_MAXIMO_NOMBRE_CONTACTO, msg("contactoNombreObligatorio")),
  ),
  email: texto
    .transform(normalizarEmail)
    .pipe(
      z
        .string()
        .min(1, msg("emailObligatorio"))
        .max(LARGO_MAXIMO_EMAIL, msg("emailFormato"))
        .regex(REGEX_EMAIL, msg("emailFormato")),
    ),
  motivo: texto.pipe(z.enum(MOTIVOS_CONTACTO, { error: msg("contactoMotivo") })),
  codigo: texto
    .transform((v) => v.trim().toUpperCase())
    .pipe(
      z
        .string()
        .max(LARGO_MAXIMO_CODIGO_AVISO, msg("contactoCodigo"))
        .regex(/^[A-Z0-9-]*$/, msg("contactoCodigo")),
    ),
  mensaje: texto.transform((v) => v.trim()).pipe(
    z
      .string()
      .min(1, msg("contactoMensajeObligatorio"))
      .max(LARGO_MAXIMO_MENSAJE_CONTACTO, msg("contactoMensajeLargo")),
  ),
});

export type DatosContacto = z.infer<typeof esquemaContacto>;
