import { msg, msgCon } from "@vm/validacion";

/**
 * Email «tu aviso Simple está por vencer» (T109). El diseño no trae este email: replica la
 * estructura y los estilos de EmailDestaquePorVencer.dc.html (tablas y estilos en línea, 600 px,
 * Arial/Helvetica; los colores son los del diseño del email, que no puede usar los tokens CSS) y
 * usa los textos propios de `mensajes.ts` (emailSimple*).
 *
 * Todo lo que viene de la base (título, nombre, código) se escapa: nunca se arma HTML con datos
 * sin escapar. El enlace de renovación lo arma el servidor con el origen de las variables de
 * entorno (nunca con el Host del pedido) y el id numérico del aviso.
 */

export interface DatosPorVencer {
  avisoId: number;
  codigo: string | null;
  titulo: string | null;
  venceEn: string;
  nombre: string | null;
}

export interface EmailArmado {
  asunto: string;
  html: string;
  texto: string;
}

const ZONA = "America/Argentina/Buenos_Aires";

export function escapar(v: string): string {
  return v
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** «martes 08/12» y «Martes 08/12/2026», en hora de Argentina. */
export function fechasDelEmail(iso: string): { corta: string; larga: string } {
  const d = new Date(iso);
  const partes = new Intl.DateTimeFormat("es-AR", {
    timeZone: ZONA,
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(d);
  const p = (t: Intl.DateTimeFormatPartTypes) => partes.find((x) => x.type === t)?.value ?? "";
  const dia = p("weekday").toLowerCase();
  const corta = `${dia} ${p("day")}/${p("month")}`;
  const larga = `${dia.charAt(0).toUpperCase()}${dia.slice(1)} ${p("day")}/${p("month")}/${p("year")}`;
  return { corta, larga };
}

const FUENTE = "font-family: Arial, Helvetica, sans-serif";
const CELDA = `padding: 6px 0; ${FUENTE}; font-size: 14px; line-height: 20px; border-top: 1px solid #e4eef0`;

function fila(etiqueta: string, valorHtml: string): string {
  return `<tr><td style="${CELDA}; color: #41565e">${escapar(etiqueta)}</td><td align="right" style="${CELDA}; font-weight: bold; color: #16232b">${valorHtml}</td></tr>`;
}

export function emailSimplePorVencer(d: DatosPorVencer, origen: string): EmailArmado {
  const { corta, larga } = fechasDelEmail(d.venceEn);
  const titulo = (d.titulo ?? "").trim() || "Tu aviso";
  const nombre = (d.nombre ?? "").trim();
  const enlace = `${origen.replace(/\/+$/, "")}/cuenta/avisos?aviso=${encodeURIComponent(String(d.avisoId))}`;
  const asunto = msgCon("emailSimpleAsunto", { fecha: corta });
  const vistaPrevia = msgCon("emailSimpleVistaPrevia", { fecha: corta.split(" ")[1] ?? corta, titulo });
  const hola = nombre ? msgCon("emailSimpleHolaNombre", { nombre }) : msg("emailSimpleHola");
  const cuerpo = msgCon("emailSimpleCuerpo", { fecha: corta });
  const codigo = d.codigo ? `#${d.codigo}` : "";
  const sitio = origen.replace(/\/+$/, "");

  const html = `<!doctype html>
<html lang="es">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapar(asunto)}</title></head>
<body style="margin: 0; padding: 0; background: #e4eef0">
<div style="display: none; max-height: 0; overflow: hidden">${escapar(vistaPrevia)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#e4eef0" style="background: #e4eef0"><tr><td style="padding: 32px 0 48px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" align="center" bgcolor="#ffffff" style="width: 600px; max-width: 100%; margin: 0 auto; border-collapse: collapse; background: #ffffff; border-radius: 12px; overflow: hidden; color: #16232b">
<tr><td bgcolor="#042f34" style="padding: 22px 40px; background: #042f34"><img src="${escapar(sitio)}/marca/vacamuerta-E_horizontal_inverso@2x.png" alt="vacamuerta.co" width="240" height="36" style="display: block; width: 240px; height: 36px; border: 0"></td></tr>
<tr><td style="padding: 36px 40px 0"><p style="margin: 0; ${FUENTE}; font-size: 13px; font-weight: bold; letter-spacing: 1px; text-transform: uppercase; color: #0b555f">${escapar(msg("emailSimpleEtiqueta"))}</p><h1 style="margin: 10px 0 0; ${FUENTE}; font-size: 28px; line-height: 34px; font-weight: bold; color: #16232b">${escapar(asunto)}</h1></td></tr>
<tr><td style="padding: 16px 40px 0"><p style="margin: 0; ${FUENTE}; font-size: 16px; line-height: 25px; color: #16232b">${escapar(hola)} ${escapar(cuerpo)}</p></td></tr>
<tr><td style="padding: 16px 40px 0"><p style="margin: 0; ${FUENTE}; font-size: 16px; line-height: 25px; color: #16232b">${escapar(msg("emailSimpleRenovar"))}</p></td></tr>
<tr><td style="padding: 22px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f8f9" style="border-collapse: separate; background: #f4f8f9; border: 1px solid #d5e2e5; border-radius: 10px"><tr><td style="padding: 16px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse">${fila("Aviso", escapar(titulo))}${codigo ? fila("Publicación", `<span style="font-family: 'Courier New', monospace">${escapar(codigo)}</span>`) : ""}${fila("Tipo de aviso", "Simple")}${fila("Vence", escapar(larga))}${fila(msg("emailSimpleFilaRenovar"), escapar(msg("emailSimpleGratis")))}</table></td></tr></table></td></tr>
<tr><td style="padding: 28px 40px 8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse"><tr><td align="center" bgcolor="#fdc732" style="border-radius: 8px; background: #fdc732"><a href="${escapar(enlace)}" style="display: block; padding: 16px 24px; ${FUENTE}; font-size: 17px; font-weight: bold; color: #16232b; text-decoration: none">${escapar(msg("emailSimpleBoton"))}</a></td></tr></table><p style="margin: 12px 0 0; ${FUENTE}; font-size: 14px; line-height: 20px; color: #41565e; text-align: center">${escapar(msg("emailSimpleBajoBoton"))}</p></td></tr>
<tr><td bgcolor="#f4f8f9" style="padding: 22px 40px 26px; background: #f4f8f9; border-top: 1px solid #d5e2e5; ${FUENTE}; font-size: 13px; line-height: 20px; color: #41565e"><p style="margin: 0"><a href="${escapar(sitio)}" style="color: #0b555f; font-weight: bold">vacamuerta.co</a> · <a href="${escapar(sitio)}/preguntas-frecuentes" style="color: #0b555f; font-weight: bold">Ayuda</a> · <a href="${escapar(sitio)}/privacidad" style="color: #0b555f; font-weight: bold">Privacidad</a></p><p style="margin: 8px 0 0">${escapar(msg("emailSimpleMotivo"))}</p><p style="margin: 8px 0 0">Este email se envía desde una casilla que no recibe respuestas. © 2026 Dibrand LLC.</p></td></tr>
</table>
</td></tr></table>
</body>
</html>`;

  const texto = [
    asunto,
    "",
    `${hola} ${cuerpo}`,
    "",
    msg("emailSimpleRenovar"),
    "",
    `Aviso: ${titulo}`,
    ...(codigo ? [`Publicación: ${codigo}`] : []),
    "Tipo de aviso: Simple",
    `Vence: ${larga}`,
    `${msg("emailSimpleFilaRenovar")}: ${msg("emailSimpleGratis")}`,
    "",
    `${msg("emailSimpleBoton")}: ${enlace}`,
    "",
    msg("emailSimpleMotivo"),
    "Este email se envía desde una casilla que no recibe respuestas. © 2026 Dibrand LLC.",
  ].join("\n");

  return { asunto, html, texto };
}
