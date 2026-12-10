import { z } from "zod";
import { msg } from "./mensajes";
import { REGEX_EMAIL, LARGO_MAXIMO_EMAIL, cuitValido, normalizarCuit, normalizarEmail } from "./cuenta";

/**
 * «Mi empresa» (PRD §7.9, diseño MiEmpresa.dc.html). Un solo formulario que guarda en dos tablas:
 * - `empresa`: el perfil público (nombre, presentación, años en la zona, personal, sitio web,
 *   localidad base y dirección);
 * - `anunciante`: lo privado (tipo, razón social, CUIT, contacto y facturación).
 * El servidor es la fuente de verdad; la base repite las reglas con CHECK.
 */

/** Opciones de «Personal» (solo empresas), en el orden del diseño. */
export const OPCIONES_PERSONAL = [
  { valor: "hasta_10", texto: "Hasta 10 personas" },
  { valor: "11_50", texto: "11 a 50 personas" },
  { valor: "51_200", texto: "51 a 200 personas" },
  { valor: "mas_200", texto: "Más de 200 personas" },
] as const;

/** Opciones de «Condición frente al IVA», en el orden del diseño. */
export const OPCIONES_IVA = [
  { valor: "responsable_inscripto", texto: "Responsable inscripto" },
  { valor: "monotributo", texto: "Monotributo" },
  { valor: "exento", texto: "Exento" },
  { valor: "consumidor_final", texto: "Consumidor final" },
] as const;

export type TipoPerfil = "empresa" | "persona";

const texto = z.preprocess((v) => (typeof v === "string" ? v : ""), z.string());
/** Una línea: sin espacios de más. */
const linea = texto.transform((v) => v.trim().replace(/\s+/g, " "));

/** Sitio web o red: acepta «dominio.com» y le agrega https://. Solo http(s) con un dominio. */
export function normalizarSitioWeb(valor: string): string | null | false {
  const v = valor.trim();
  if (v === "") return null;
  const conEsquema = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  let u: URL;
  try {
    u = new URL(conEsquema);
  } catch {
    return false;
  }
  if ((u.protocol !== "https:" && u.protocol !== "http:") || !u.hostname.includes(".") || u.username || u.password) {
    return false;
  }
  const href = u.href;
  if (href.length > 300 || !/^https?:\/\/\S+\.\S+$/i.test(href)) return false;
  return href;
}

/** Texto para mostrar el sitio en el formulario (sin https:// ni la barra final, como en el diseño). */
export function sitioWebParaMostrar(url: string | null): string {
  if (!url) return "";
  return url.replace(/^https:\/\//i, "").replace(/\/$/, "");
}

const valores = <T extends readonly { valor: string }[]>(o: T) => o.map((x) => x.valor) as string[];

export const esquemaEmpresa = z
  .object({
    tipo: z.preprocess((v) => (v === "persona" ? "persona" : "empresa"), z.enum(["empresa", "persona"])),
    nombre: linea,
    descripcion: texto.transform((v) => v.trim().replace(/\r\n/g, "\n")),
    anios: linea,
    personal: linea,
    sitioWeb: texto,
    emailConsultas: texto.transform(normalizarEmail),
    whatsapp: texto.transform((v) => v.replace(/\D/g, "")),
    localidad: linea,
    direccion: linea,
    razonSocial: linea,
    cuit: texto.transform(normalizarCuit),
    condicionIva: linea,
    emailFacturas: texto.transform(normalizarEmail),
    domicilioFiscal: linea,
  })
  .superRefine((d, ctx) => {
    const error = (campo: string, mensaje: string) => ctx.addIssue({ code: "custom", path: [campo], message: mensaje });
    const empresa = d.tipo === "empresa";

    if (d.nombre.length < 2 || d.nombre.length > 120) {
      error("nombre", empresa ? msg("empresaNombre") : msg("nombreObligatorio"));
    }
    if (d.descripcion.length > 600) error("descripcion", msg("empresaPresentacionLarga"));
    if (d.anios !== "" && (!/^\d{1,3}$/.test(d.anios) || Number(d.anios) > 150)) error("anios", msg("empresaAnios"));
    if (empresa && d.personal !== "" && !valores(OPCIONES_PERSONAL).includes(d.personal)) {
      error("personal", msg("avisoOpcionInvalida"));
    }
    if (normalizarSitioWeb(d.sitioWeb) === false) error("sitioWeb", msg("empresaWeb"));
    for (const campo of ["emailConsultas", "emailFacturas"] as const) {
      const v = d[campo];
      if (v !== "" && (v.length > LARGO_MAXIMO_EMAIL || !REGEX_EMAIL.test(v))) error(campo, msg("empresaMail"));
    }
    if (d.whatsapp !== "" && (d.whatsapp.length < 8 || d.whatsapp.length > 15)) error("whatsapp", msg("empresaWhatsapp"));
    if (d.localidad !== "" && !/^\d{1,9}$/.test(d.localidad)) error("localidad", msg("avisoOpcionInvalida"));
    if (d.direccion.length > 200) error("direccion", msg("empresaDireccionLarga"));
    if (empresa && (d.razonSocial.length < 2 || d.razonSocial.length > 160)) {
      error("razonSocial", msg("razonSocialObligatoria"));
    } else if (!empresa && d.razonSocial !== "" && (d.razonSocial.length < 2 || d.razonSocial.length > 160)) {
      error("razonSocial", msg("nombreObligatorio"));
    }
    if (d.cuit !== "") {
      if (d.cuit.length !== 11) error("cuit", msg("cuitLargo"));
      else if (!cuitValido(d.cuit)) error("cuit", msg("cuitInvalido"));
    }
    if (d.condicionIva !== "" && !valores(OPCIONES_IVA).includes(d.condicionIva)) {
      error("condicionIva", msg("avisoOpcionInvalida"));
    }
    if (d.domicilioFiscal.length > 200) error("domicilioFiscal", msg("empresaDomicilioLargo"));
  })
  .transform((d) => {
    const empresa = d.tipo === "empresa";
    const nulo = (v: string) => (v === "" ? null : v);
    return {
      tipo: d.tipo as TipoPerfil,
      empresa: {
        nombre: d.nombre,
        descripcion: nulo(d.descripcion),
        anios_en_la_zona: d.anios === "" ? null : Number(d.anios),
        personal: empresa ? nulo(d.personal) : null,
        sitio_web: normalizarSitioWeb(d.sitioWeb) || null,
        localidad_id: d.localidad === "" ? null : Number(d.localidad),
        direccion: nulo(d.direccion),
      },
      anunciante: {
        tipo: empresa ? ("empresa" as const) : ("particular" as const),
        razon_social: nulo(d.razonSocial),
        cuit: nulo(d.cuit),
        email_consultas: nulo(d.emailConsultas),
        whatsapp: nulo(d.whatsapp),
        condicion_iva: nulo(d.condicionIva),
        email_facturas: nulo(d.emailFacturas),
        domicilio_fiscal: nulo(d.domicilioFiscal),
      },
    };
  });

export type DatosEmpresa = z.output<typeof esquemaEmpresa>;

/** Iniciales para el avatar sin logo (como el diseño: dos palabras, en mayúscula). */
export function inicialesPerfil(nombre: string): string {
  return nombre
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0] ?? "")
    .join("")
    .toUpperCase();
}
