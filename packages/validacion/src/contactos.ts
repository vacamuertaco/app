import { z } from "zod";
import { msg, type ClaveMensaje } from "./mensajes";
import { LARGO_MAXIMO_EMAIL, REGEX_EMAIL, normalizarEmail, type ErroresPorCampo } from "./cuenta";

/**
 * Consultas (Inmuebles, Vehículos, Servicios; PRD §5.5.4) y postulaciones (Empleos; PRD §5.4.1).
 * Las mismas reglas en el cliente y en el servidor. El servidor vuelve a validar todo: lo que llega
 * del navegador nunca decide nada (ni estado, ni dueño, ni medio).
 */

export const LARGO_MAXIMO_NOMBRE_ENVIO = 120;
export const LARGO_MAXIMO_MENSAJE_CONSULTA = 2000;
export const LARGO_MAXIMO_TELEFONO_CONTACTO = 30;
export const TELEFONO_MINIMO_DIGITOS = 8;
export const MAXIMO_PREGUNTAS = 5;

/** Sección de la postulación (el resto de las secciones consulta). Es el único dato fijo del medio. */
export const SECCION_POSTULACION = "empleos";

export type MedioContacto = "formulario" | "postulacion";

/** Empleos se postula; el resto consulta. Es el único lugar donde la sección decide el medio. */
export const medioDeSeccion = (slug: string): MedioContacto => (slug === SECCION_POSTULACION ? "postulacion" : "formulario");

const texto = z.preprocess((v) => (typeof v === "string" ? v : ""), z.string());

// eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
const CONTROL_EN_LINEA = /[\u0000-\u001f\u007f\u2028\u2029]/g;
// eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
const CONTROL_EN_TEXTO = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

/** Una línea: sin saltos ni caracteres de control (el nombre llega a un encabezado de correo). */
const linea = (v: string) => v.replace(CONTROL_EN_LINEA, " ").replace(/\s+/g, " ").trim();
/** Texto libre: conserva los saltos de línea, sin caracteres de control. */
const libre = (v: string) => v.replace(/\r\n?/g, "\n").replace(CONTROL_EN_TEXTO, "").trim();

const digitos = (v: string) => v.replace(/\D/g, "");

const nombre = (mensaje: string) =>
  texto.transform(linea).pipe(z.string().min(1, mensaje).max(LARGO_MAXIMO_NOMBRE_ENVIO, mensaje));

const email = texto
  .transform((v) => normalizarEmail(linea(v)))
  .pipe(
    z
      .string()
      .min(1, msg("emailObligatorio"))
      .max(LARGO_MAXIMO_EMAIL, msg("emailFormato"))
      .regex(REGEX_EMAIL, msg("emailFormato")),
  );

const telefonoFormato = (v: string) =>
  v.length <= LARGO_MAXIMO_TELEFONO_CONTACTO &&
  /^[0-9+()\s.-]+$/.test(v) &&
  digitos(v).length >= TELEFONO_MINIMO_DIGITOS;

const mensaje = texto.transform(libre).pipe(z.string().max(LARGO_MAXIMO_MENSAJE_CONSULTA, msg("ctoMensajeLargo")));

/** Consulta: nombre, email, teléfono opcional y mensaje (Diseño FichaInmueble, PRD §5.5.4). */
export const esquemaConsulta = z.object({
  nombre: nombre(msg("ctoNombre")),
  email,
  telefono: texto
    .transform(linea)
    .pipe(z.string().refine((v) => v === "" || telefonoFormato(v), msg("ctoTelefonoFormato"))),
  mensaje,
});

/** Postulación: nombre y apellido, email, teléfono (≥ 8 dígitos) y mensaje opcional (PRD §5.4.1). */
export const esquemaPostulacion = z.object({
  nombre: nombre(msg("nombreObligatorio")),
  email,
  telefono: texto.transform(linea).pipe(
    z
      .string()
      .min(1, msg("ctoTelefonoObligatorio"))
      .refine(telefonoFormato, msg("ctoTelefonoFormato")),
  ),
  mensaje,
});

export type DatosConsulta = z.output<typeof esquemaConsulta>;
export type DatosPostulacion = z.output<typeof esquemaPostulacion>;

/** Nombre del campo de una pregunta en el formulario. */
export const campoPregunta = (id: number) => `pregunta_${id}`;

export interface RespuestaPregunta {
  pregunta_id: number;
  respuesta: boolean;
}

export type ResultadoRespuestas =
  | { ok: true; respuestas: RespuestaPregunta[] }
  | { ok: false; errores: ErroresPorCampo };

/**
 * Respuestas Sí/No a las preguntas del aviso: tienen que estar todas, una vez cada una, y no puede
 * sobrar ninguna (un formulario armado a mano con preguntas de otro aviso no pasa).
 */
export function validarRespuestas(preguntaIds: readonly number[], valores: Record<string, unknown>): ResultadoRespuestas {
  const errores: ErroresPorCampo = {};
  const respuestas: RespuestaPregunta[] = [];
  const propias = new Set(preguntaIds.map(campoPregunta));
  for (const clave of Object.keys(valores)) {
    if (/^pregunta_/.test(clave) && !propias.has(clave)) errores._ = msg("errorServidor");
  }
  for (const id of preguntaIds) {
    const v = valores[campoPregunta(id)];
    if (v === "si" || v === "no") respuestas.push({ pregunta_id: id, respuesta: v === "si" });
    else errores[campoPregunta(id)] = msg("ctoRespuestaFalta");
  }
  return Object.keys(errores).length > 0 ? { ok: false, errores } : { ok: true, respuestas };
}

/** Texto del mensaje sin diferencias de mayúsculas ni de espacios: para detectar el mismo envío repetido. */
export function mensajeNormalizado(valor: string): string {
  return valor.toLowerCase().replace(/\s+/g, " ").trim();
}

// ---------------------------------------------------------------------------------------------
// La sección es un dato: textos, intenciones y mensaje de cada ficha de consulta.
// ---------------------------------------------------------------------------------------------

export interface IntencionConsulta {
  readonly etiqueta: string;
  /** Mensaje sugerido; «{titulo}» y «{codigo}» se reemplazan por los del aviso. Vacío = sin sugerencia. */
  readonly texto: string;
}

export interface ConfigConsulta {
  readonly boton: ClaveMensaje;
  readonly titulo: ClaveMensaje;
  readonly enviar: ClaveMensaje;
  readonly enviada: ClaveMensaje;
  /** Nombre de la categoría para «Seguir buscando en …». */
  readonly categoria: string;
  readonly intenciones: readonly IntencionConsulta[];
}

/** Por slug de sección (PRD §5.5.4 y chips de Diseño FichaInmueble / FichaVehiculo). */
export const CONSULTA_POR_SECCION: Readonly<Record<string, ConfigConsulta>> = {
  inmuebles: {
    boton: "consultaBotonConsultar",
    titulo: "consultaTituloAviso",
    enviar: "consultaEnviarConsulta",
    enviada: "consultaEnviadaConsulta",
    categoria: "Inmuebles",
    intenciones: [
      { etiqueta: "¿Sigue disponible?", texto: "Hola, ¿«{titulo}» ({codigo}) sigue disponible? Me interesa alquilarla." },
      { etiqueta: "Quiero visitarla", texto: "Hola, quiero coordinar una visita a «{titulo}» ({codigo}). ¿Qué días tienen disponibles?" },
      {
        etiqueta: "Alquiler para empresa",
        texto: "Hola, consulto por «{titulo}» ({codigo}) para alojar personal de mi empresa. Necesitamos factura A.",
      },
      { etiqueta: "Otra consulta", texto: "" },
    ],
  },
  vehiculos: {
    boton: "consultaBotonConsultar",
    titulo: "consultaTituloVehiculo",
    enviar: "consultaEnviarConsulta",
    enviada: "consultaEnviadaConsulta",
    categoria: "Vehículos",
    intenciones: [
      { etiqueta: "¿Sigue disponible?", texto: "Hola, ¿«{titulo}» ({codigo}) sigue disponible?" },
      { etiqueta: "Quiero verlo", texto: "Hola, quiero coordinar para ver «{titulo}» ({codigo}). ¿Qué días puedo pasar?" },
      { etiqueta: "Consultar financiación", texto: "Hola, consulto por «{titulo}» ({codigo}). ¿Qué opciones de financiación tienen?" },
      {
        etiqueta: "Tengo una permuta",
        texto: "Hola, me interesa «{titulo}» ({codigo}). Tengo un vehículo para entregar en parte de pago.",
      },
    ],
  },
  servicios: {
    boton: "consultaBotonContactar",
    titulo: "consultaTituloProveedor",
    enviar: "consultaEnviarMensaje",
    enviada: "consultaEnviadaMensaje",
    categoria: "Servicios",
    intenciones: [
      { etiqueta: "Presupuesto", texto: "Hola, necesito un presupuesto por «{titulo}» ({codigo})." },
      { etiqueta: "Disponibilidad", texto: "Hola, ¿tienen disponibilidad para «{titulo}» ({codigo})? ¿Para cuándo?" },
      { etiqueta: "Otra consulta", texto: "" },
    ],
  },
};

/** Mensaje sugerido de una intención, con los datos del aviso. */
export function textoIntencion(intencion: IntencionConsulta, aviso: { titulo: string; codigo: string }): string {
  return intencion.texto.replace("{titulo}", aviso.titulo).replace("{codigo}", aviso.codigo);
}
