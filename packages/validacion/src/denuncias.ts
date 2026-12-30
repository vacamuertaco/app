import { z } from "zod";
import { msg } from "./mensajes";
import { LARGO_MAXIMO_EMAIL, REGEX_EMAIL, normalizarEmail } from "./cuenta";

/**
 * Denuncias de avisos (T76, T82; F-10): el formulario «Denunciar» del pie de cada ficha
 * (FichaEmpleo.dc.html, ReportarAviso.dc.html) y la moderación del BackOffice (BOReportes,
 * BOPublicaciones). Las mismas reglas en el cliente, en el servidor y en la base.
 */

/** Motivos del diseño, en su orden. La clave es lo que guarda la base (`reporte_aviso.motivo`). */
export const MOTIVOS_DENUNCIA = [
  { clave: "falso", etiqueta: "Es falso o engañoso" },
  { clave: "pide_dinero", etiqueta: "Pide dinero por adelantado" },
  { clave: "contacto_falso", etiqueta: "Los datos de contacto no son reales" },
  { clave: "ofensivo", etiqueta: "Es ofensivo o discriminatorio" },
  { clave: "no_disponible", etiqueta: "Ya no está disponible" },
  { clave: "categoria", etiqueta: "Está en la categoría equivocada" },
  { clave: "otro", etiqueta: "Otro motivo" },
] as const;
export type MotivoDenuncia = (typeof MOTIVOS_DENUNCIA)[number]["clave"];

const CLAVES = MOTIVOS_DENUNCIA.map((m) => m.clave) as [MotivoDenuncia, ...MotivoDenuncia[]];

export const esMotivoDenuncia = (v: unknown): v is MotivoDenuncia => (CLAVES as readonly unknown[]).includes(v);
export const etiquetaMotivoDenuncia = (clave: string): string =>
  MOTIVOS_DENUNCIA.find((m) => m.clave === clave)?.etiqueta ?? "Otro motivo";

export const LARGO_MINIMO_DENUNCIA = 10;
export const LARGO_MAXIMO_DENUNCIA = 1000;

const texto = z.preprocess((v) => (typeof v === "string" ? v : ""), z.string());
// eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
const CONTROL = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const libre = (v: string) => v.replace(/\r\n?/g, "\n").replace(CONTROL, "").trim();

/** Motivo y descripción obligatorios; email opcional (vacío = no lo dejó). */
export const esquemaDenuncia = z.object({
  motivo: texto.pipe(z.enum(CLAVES, { error: msg("denMotivo") })),
  descripcion: texto
    .transform(libre)
    .pipe(z.string().min(LARGO_MINIMO_DENUNCIA, msg("denDescripcion")).max(LARGO_MAXIMO_DENUNCIA, msg("denDescripcionLarga"))),
  email: texto
    .transform(normalizarEmail)
    .pipe(z.string().max(LARGO_MAXIMO_EMAIL, msg("denEmail")).refine((v) => v === "" || REGEX_EMAIL.test(v), msg("denEmail"))),
});
export type DatosDenuncia = z.output<typeof esquemaDenuncia>;

// ---------------------------------------------------------------------------------------------
// Moderación (BackOffice)
// ---------------------------------------------------------------------------------------------
export const ACCIONES_MODERACION = ["pausar", "reactivar", "eliminar"] as const;
export type AccionModeracion = (typeof ACCIONES_MODERACION)[number];
export const esAccionModeracion = (v: unknown): v is AccionModeracion => (ACCIONES_MODERACION as readonly unknown[]).includes(v);

export const LARGO_MINIMO_MOTIVO_MODERACION = 5;
export const LARGO_MAXIMO_MOTIVO_MODERACION = 500;

/** Motivo de pausar, reactivar o eliminar: obligatorio siempre. */
export function validarMotivoModeracion(v: unknown): { ok: true; motivo: string } | { ok: false; mensaje: string } {
  const motivo = typeof v === "string" ? libre(v) : "";
  if (motivo.length < LARGO_MINIMO_MOTIVO_MODERACION) return { ok: false, mensaje: msg("modMotivo") };
  if (motivo.length > LARGO_MAXIMO_MOTIVO_MODERACION) return { ok: false, mensaje: msg("modMotivoLargo") };
  return { ok: true, motivo };
}
