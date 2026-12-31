import { msg, msgCon } from "@vm/validacion";
import { escapar, type EmailArmado } from "./simplePorVencer";

/**
 * Emails de consultas y postulaciones (T61, T62).
 *
 * «Nuevo interesado» (al anunciante) replica Diseño EmailNuevoInteresado.dc.html: tablas y estilos
 * en línea, 600 px, Arial/Helvetica, con los colores del diseño del email (no puede usar los tokens
 * CSS). La confirmación a quien contacta no está en el diseño: usa la misma estructura.
 *
 * Todo lo que viene de la base o de una persona (nombre, mensaje, título, respuestas) se escapa:
 * nunca se arma HTML con datos sin escapar. El correo de quien contacta aparece solo como destino
 * de «Responder» (mailto codificado, sin saltos de línea) y de Reply-To (que arma Brevo).
 */

export interface DatosNuevoInteresado {
  /** Id del contacto: el botón «Ver interesado» abre ese contacto en la bandeja. */
  contactoId?: number | null;
  anunciante: string | null;
  titulo: string | null;
  codigo: string | null;
  medio: "formulario" | "postulacion";
  nombre: string;
  email: string;
  telefono: string | null;
  mensaje: string | null;
  conCv: boolean;
  respuestas: { pregunta: string; respuesta: boolean }[];
}

/**
 * La confirmación no lleva el nombre que escribió la persona (ni en el HTML, ni en el texto, ni como
 * nombre del destinatario): por eso este tipo ni lo tiene.
 */
export interface DatosConfirmacion {
  titulo: string | null;
  codigo: string | null;
  medio: "formulario" | "postulacion";
  /** Ruta de la ficha (solo Empleos tiene ficha hoy). */
  rutaFicha: string | null;
}

export const FUENTE = "font-family: Arial, Helvetica, sans-serif";
const CELDA = `padding: 6px 0; ${FUENTE}; font-size: 14px; line-height: 20px; border-top: 1px solid #e4eef0`;

/** Fuera de la plantilla, una sola vez: el botón principal del email al anunciante («Ver interesado», T63). */
export const ACCION_PRINCIPAL_INTERESADO = {
  texto: () => msg("emailInteresadoBoton"),
  /** Enlace a la bandeja con el contacto abierto (/cuenta/interesados?ver=id). Sin sesión, pide ingresar y vuelve acá. */
  enlace: (d: Pick<DatosNuevoInteresado, "contactoId">, origen: string) => {
    const base = `${origen.replace(/\/+$/, "")}/cuenta/interesados`;
    return typeof d.contactoId === "number" && Number.isSafeInteger(d.contactoId) && d.contactoId > 0
      ? `${base}?ver=${d.contactoId}`
      : base;
  },
} as const;

/** Sin caracteres de control ni saltos de línea: lo que llega a una cabecera o a un enlace. */
// eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
export const sinControl = (v: string) => v.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();

/** mailto con el asunto «Re: {título}» codificado: no admite inyectar cabeceras ni otros destinatarios. */
export function mailtoResponder(email: string, titulo: string): string {
  const destino = sinControl(email).replace(/[^A-Za-z0-9._%+@-]/g, "");
  const asunto = sinControl(`Re: ${titulo}`).slice(0, 150);
  return `mailto:${destino}?subject=${encodeURIComponent(asunto)}`;
}

export function fila(etiqueta: string, valorHtml: string): string {
  return `<tr><td style="${CELDA}; color: #41565e">${escapar(etiqueta)}</td><td align="right" style="${CELDA}; font-weight: bold; color: #16232b">${valorHtml}</td></tr>`;
}

/** Texto en varias líneas escapado (los saltos del mensaje se conservan). */
export const parrafos = (v: string) => escapar(v).replace(/\n/g, "<br>");

export function marco(o: {
  asunto: string;
  vistaPrevia: string;
  etiqueta: string;
  titulo: string;
  bloques: string;
  motivo: string;
  /** Última línea del pie. */
  cierre?: string;
  origen: string;
}): string {
  const sitio = o.origen.replace(/\/+$/, "");
  return `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapar(o.asunto)}</title></head>
<body style="margin: 0; padding: 0; background: #e4eef0">
<div style="display: none; max-height: 0; overflow: hidden">${escapar(o.vistaPrevia)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#e4eef0" style="background: #e4eef0"><tr><td style="padding: 32px 0 48px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center" bgcolor="#ffffff" style="width: 600px; max-width: 100%; margin: 0 auto; border-collapse: collapse; background: #ffffff; border-radius: 12px; overflow: hidden; color: #16232b">
<tr><td bgcolor="#042f34" style="padding: 22px 40px; background: #042f34"><p style="margin: 0; ${FUENTE}; font-size: 24px; font-weight: bold; color: #ffffff">vacamuerta<span style="color: #fdc732">.co</span></p></td></tr>
<tr><td style="padding: 36px 40px 0"><p style="margin: 0; ${FUENTE}; font-size: 13px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; color: #0b555f">${escapar(o.etiqueta)}</p><h1 style="margin: 10px 0 0; ${FUENTE}; font-size: 28px; line-height: 34px; font-weight: bold; color: #16232b">${escapar(o.titulo)}</h1></td></tr>
${o.bloques}
<tr><td bgcolor="#f4f8f9" style="padding: 22px 40px 26px; background: #f4f8f9; border-top: 1px solid #d5e2e5; ${FUENTE}; font-size: 13px; line-height: 20px; color: #41565e"><p style="margin: 0"><a href="${escapar(sitio)}" style="color: #0b555f; font-weight: bold">vacamuerta.co</a> · <a href="${escapar(sitio)}/preguntas-frecuentes" style="color: #0b555f; font-weight: bold">Ayuda</a> · <a href="${escapar(sitio)}/privacidad" style="color: #0b555f; font-weight: bold">Privacidad</a></p><p style="margin: 8px 0 0">${escapar(o.motivo)}</p><p style="margin: 8px 0 0">${escapar(o.cierre ?? "Este email se envía desde una casilla que no recibe respuestas. © 2026 Dibrand LLC.")}</p></td></tr>
</table>
</td></tr></table>
</body>
</html>`;
}

export const bloqueTexto = (texto: string) =>
  `<tr><td style="padding: 16px 40px 0"><p style="margin: 0; ${FUENTE}; font-size: 16px; line-height: 25px; color: #16232b">${escapar(texto)}</p></td></tr>`;

const bloqueBoton = (texto: string, enlace: string, nota: string | null) =>
  `<tr><td style="padding: 28px 40px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse"><tr><td align="center" bgcolor="#fdc732" style="border-radius: 8px; background: #fdc732"><a href="${escapar(enlace)}" style="display: block; padding: 16px 24px; ${FUENTE}; font-size: 17px; font-weight: bold; color: #16232b; text-decoration: none">${escapar(texto)}</a></td></tr></table>${
    nota
      ? `<p style="margin: 12px 0 0; ${FUENTE}; font-size: 14px; line-height: 20px; color: #41565e; text-align: center">${escapar(nota)}</p>`
      : ""
  }</td></tr>`;

/** Al anunciante: quién se interesó, con qué datos y qué respondió. */
export function emailNuevoInteresado(d: DatosNuevoInteresado, origen: string): EmailArmado {
  const nombre = sinControl(d.nombre) || "Una persona";
  const titulo = sinControl(d.titulo ?? "") || "tu aviso";
  const esPostulacion = d.medio === "postulacion";
  const asunto = msgCon("emailInteresadoAsunto", { titulo });
  const encabezado = msgCon(esPostulacion ? "emailInteresadoTituloPostulacion" : "emailInteresadoTituloConsulta", { nombre });
  const vistaPrevia = msgCon(esPostulacion ? "emailInteresadoVistaPostulacion" : "emailInteresadoVistaConsulta", { nombre });
  const anunciante = sinControl(d.anunciante ?? "");
  const hola = anunciante ? msgCon("emailInteresadoHola", { nombre: anunciante }) : msg("emailInteresadoHolaSinNombre");
  const si = d.respuestas.filter((r) => r.respuesta).length;
  const preguntas = d.respuestas.length > 0 ? msgCon("emailInteresadoPreguntas", { si, total: d.respuestas.length }) : null;
  const codigo = d.codigo ? `#${d.codigo}` : "";
  const enlace = ACCION_PRINCIPAL_INTERESADO.enlace(d, origen);
  const mensaje = (d.mensaje ?? "").trim();

  const filas = [
    fila("Aviso", escapar(titulo)),
    codigo ? fila("Publicación", `<span style="font-family: 'Courier New', monospace">${escapar(codigo)}</span>`) : "",
    fila("Medio", escapar(msg("emailInteresadoMedio"))),
    // PRD §13.2: nombre, mail y teléfono van en el aviso al anunciante.
    fila("Email", escapar(sinControl(d.email))),
    d.telefono ? fila("Teléfono", escapar(sinControl(d.telefono))) : "",
    d.conCv ? fila("CV", escapar(msg("emailInteresadoCv"))) : "",
    preguntas ? fila("Preguntas de filtro", escapar(preguntas)) : "",
  ].join("");
  const detallePreguntas =
    d.respuestas.length > 0
      ? `<tr><td style="padding: 16px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse">${d.respuestas
          .map((r) => fila(sinControl(r.pregunta), escapar(r.respuesta ? msg("postularSi") : msg("postularNo"))))
          .join("")}</table></td></tr>`
      : "";

  const bloques = [
    bloqueTexto(`${hola} ${msg("emailInteresadoDatos")}`),
    `<tr><td style="padding: 22px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f8f9" style="border-collapse: separate; background: #f4f8f9; border: 1px solid #d5e2e5; border-radius: 10px"><tr><td style="padding: 16px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse">${filas}</table></td></tr></table></td></tr>`,
    detallePreguntas,
    mensaje
      ? `<tr><td style="padding: 22px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse"><tr><td style="padding: 14px 18px; border-left: 4px solid #0b555f; background: #f4f8f9; border-radius: 0 8px 8px 0"><p style="margin: 0 0 6px; ${FUENTE}; font-size: 13px; font-weight: bold; color: #41565e">${escapar(msgCon("emailInteresadoMensajeDe", { nombre }))}</p><p style="margin: 0; ${FUENTE}; font-size: 15px; line-height: 23px; color: #16232b">${parrafos(mensaje)}</p></td></tr></table></td></tr>`
      : "",
    bloqueBoton(ACCION_PRINCIPAL_INTERESADO.texto(), enlace, esPostulacion ? msg("emailInteresadoBajoBoton") : null),
  ].join("\n");

  const html = marco({
    asunto,
    vistaPrevia,
    etiqueta: msg("emailInteresadoEtiqueta"),
    titulo: encabezado,
    bloques,
    motivo: msg("emailSimpleMotivo"),
    origen,
  });

  const texto = [
    encabezado,
    "",
    `${hola} ${msg("emailInteresadoDatos")}`,
    "",
    `Aviso: ${titulo}`,
    ...(codigo ? [`Publicación: ${codigo}`] : []),
    `Medio: ${msg("emailInteresadoMedio")}`,
    `Email: ${sinControl(d.email)}`,
    ...(d.telefono ? [`Teléfono: ${sinControl(d.telefono)}`] : []),
    ...(d.conCv ? [`CV: ${msg("emailInteresadoCv")}`] : []),
    ...(preguntas ? [`Preguntas de filtro: ${preguntas}`] : []),
    ...d.respuestas.map((r) => `- ${sinControl(r.pregunta)}: ${r.respuesta ? msg("postularSi") : msg("postularNo")}`),
    ...(mensaje ? ["", `${msgCon("emailInteresadoMensajeDe", { nombre })}:`, mensaje] : []),
    "",
    `${ACCION_PRINCIPAL_INTERESADO.texto()}: ${enlace}`,
    "",
    msg("emailSimpleMotivo"),
    "Este email se envía desde una casilla que no recibe respuestas. © 2026 Dibrand LLC.",
  ].join("\n");

  return { asunto, html, texto };
}

/** A quien contactó: «Tu mensaje fue enviado», con los datos del aviso. */
export function emailConfirmacionContacto(d: DatosConfirmacion, origen: string): EmailArmado {
  const titulo = sinControl(d.titulo ?? "") || "el aviso";
  const esPostulacion = d.medio === "postulacion";
  const asunto = msgCon(esPostulacion ? "emailConfirmacionAsuntoPostulacion" : "emailConfirmacionAsuntoConsulta", { titulo });
  const cuerpo = msgCon("emailConfirmacionCuerpo", { titulo });
  const codigo = d.codigo ? `#${d.codigo}` : "";
  const sitio = origen.replace(/\/+$/, "");
  const enlace = d.rutaFicha && d.rutaFicha.startsWith("/") ? `${sitio}${d.rutaFicha}` : null;
  const motivo = msg(esPostulacion ? "emailConfirmacionMotivoPostulacion" : "emailConfirmacionMotivoConsulta");

  const filas = [fila("Aviso", escapar(titulo)), codigo ? fila("Publicación", `<span style="font-family: 'Courier New', monospace">${escapar(codigo)}</span>`) : ""].join("");
  const bloques = [
    bloqueTexto(cuerpo),
    `<tr><td style="padding: 22px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f8f9" style="border-collapse: separate; background: #f4f8f9; border: 1px solid #d5e2e5; border-radius: 10px"><tr><td style="padding: 16px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse">${filas}</table></td></tr></table></td></tr>`,
    enlace ? bloqueBoton(msg("emailConfirmacionBoton"), enlace, null) : "",
  ].join("\n");

  const html = marco({
    asunto,
    vistaPrevia: cuerpo,
    etiqueta: msg("emailConfirmacionEtiqueta"),
    titulo: msg("emailConfirmacionTitulo"),
    bloques,
    motivo,
    origen,
  });
  const texto = [
    msg("emailConfirmacionTitulo"),
    "",
    cuerpo,
    "",
    `Aviso: ${titulo}`,
    ...(codigo ? [`Publicación: ${codigo}`] : []),
    ...(enlace ? ["", `${msg("emailConfirmacionBoton")}: ${enlace}`] : []),
    "",
    motivo,
    "Este email se envía desde una casilla que no recibe respuestas. © 2026 Dibrand LLC.",
  ].join("\n");
  return { asunto, html, texto };
}
