import { msg, msgCon } from "@vm/validacion";
import { bloqueTexto, fila, marco, parrafos, sinControl, FUENTE } from "./contactos";
import { escapar, type EmailArmado } from "./simplePorVencer";

/**
 * Aviso al equipo por una consulta del formulario de Contacto (T104). El diseño no trae este email:
 * usa la misma estructura que EmailNuevoInteresado. Todo lo que escribió la persona va escapado, y el
 * Reply-To (lo arma la cola) es su correo, así que se contesta directo desde la casilla.
 */
export interface DatosConsultaSitio {
  codigo: string;
  motivo: string;
  codigoAviso: string | null;
  nombre: string;
  email: string;
  mensaje: string;
}

export function emailConsultaSitio(d: DatosConsultaSitio, origen: string): EmailArmado {
  const codigo = sinControl(d.codigo);
  const motivo = sinControl(d.motivo);
  const nombre = sinControl(d.nombre);
  const email = sinControl(d.email);
  const codigoAviso = sinControl(d.codigoAviso ?? "");
  const mensaje = d.mensaje.trim();
  const asunto = msgCon("emailConsultaAsunto", { codigo, motivo });
  const titulo = msgCon("emailConsultaTitulo", { codigo });

  const datos: [string, string][] = [
    ["Número", codigo],
    ["Motivo", motivo],
    ...(codigoAviso ? [["Código del aviso", codigoAviso] as [string, string]] : []),
    ["Nombre", nombre],
    ["Email", email],
  ];
  const bloques = [
    bloqueTexto(msg("emailConsultaResponder")),
    `<tr><td style="padding: 22px 40px 0"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f4f8f9" style="border-collapse: separate; background: #f4f8f9; border: 1px solid #d5e2e5; border-radius: 10px"><tr><td style="padding: 16px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse">${datos.map(([k, v]) => fila(k, escapar(v))).join("")}</table></td></tr></table></td></tr>`,
    `<tr><td style="padding: 22px 40px 28px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-collapse: collapse"><tr><td style="padding: 14px 18px; border-left: 4px solid #0b555f; background: #f4f8f9; border-radius: 0 8px 8px 0"><p style="margin: 0 0 6px; ${FUENTE}; font-size: 13px; font-weight: bold; color: #41565e">Mensaje</p><p style="margin: 0; ${FUENTE}; font-size: 15px; line-height: 23px; color: #16232b; overflow-wrap: anywhere">${parrafos(mensaje)}</p></td></tr></table></td></tr>`,
  ].join("\n");

  const html = marco({
    asunto,
    vistaPrevia: `${motivo} · ${nombre}`,
    etiqueta: msg("emailConsultaEtiqueta"),
    titulo,
    bloques,
    motivo: msg("emailConsultaMotivo"),
    // Este sí se contesta: no lleva la frase de «casilla que no recibe respuestas».
    cierre: "© 2026 Dibrand LLC.",
    origen,
  });

  const texto = [
    titulo,
    "",
    msg("emailConsultaResponder"),
    "",
    ...datos.map(([k, v]) => `${k}: ${v}`),
    "",
    "Mensaje:",
    mensaje,
    "",
    msg("emailConsultaMotivo"),
  ].join("\n");

  return { asunto, html, texto };
}
