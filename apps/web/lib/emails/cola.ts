import "server-only";
import { crearClienteServicio } from "@vm/db/admin";
import { rutaFichaEmpleo } from "@/lib/listados/rutas";
import { origenSitio } from "@/lib/cuenta/origen";
import { EMAIL_CONTACTO } from "@/lib/contacto/destino";
import { emailConsultaSitio } from "./consultaSitio";
import { enviarConBrevo, type EmailSaliente, type ResultadoEnvio } from "./brevo";
import { emailConfirmacionContacto, emailNuevoInteresado } from "./contactos";
import { emailSimplePorVencer } from "./simplePorVencer";

/**
 * Vacía la cola de emails (pgmq `emails`) por la API de Brevo (D-11). La usan el cron de Vercel
 * (/api/v1/emails/enviar, una vez por día) y, para que las consultas y postulaciones no esperen al
 * cron, las acciones que las crean (con `after()`, ya respondido el pedido).
 *
 * - La cola solo guarda el tipo y el id: el destinatario y los datos los arma la base al leer
 *   (`email_cola_leer`); si ya no corresponde (aviso renovado, contacto borrado) el mensaje se
 *   descarta sin enviar.
 * - Enviado o descartado: se borra. Error definitivo o muchos intentos: se archiva. Error
 *   transitorio (Brevo caído, límite): queda en la cola y se reintenta en la próxima corrida.
 * - En los logs solo van cantidades: nunca emails, nombres ni títulos.
 */

/** Mensajes por lectura de la cola y tope por corrida (Brevo gratis: 300 emails por día en total). */
const LOTE = 50;
export const TOPE_POR_CORRIDA = 250;
/** Segundos que un mensaje leído queda oculto: si la corrida se corta, vuelve a la cola. */
const OCULTO_SEGUNDOS = 300;
/** Pasados estos intentos, el mensaje se archiva (pgmq.a_emails) y no se reintenta más. */
export const INTENTOS_MAXIMOS = 5;

export interface CuentaCola {
  enviados: number;
  descartados: number;
  archivados: number;
  pendientes: number;
}

export type ResultadoCola =
  | { ok: true; cuenta: CuentaCola }
  | { ok: false; error: "sin_proveedor" | "sin_base" | "cola"; cuenta: CuentaCola };

const texto = (v: unknown): string | null => (typeof v === "string" ? v : null);
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null);
const correo = (v: unknown): string | null => {
  const t = texto(v);
  return t && /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(t) ? t : null;
};
const medioDe = (v: unknown): "formulario" | "postulacion" | null => (v === "formulario" || v === "postulacion" ? v : null);

/** Arma el email de un mensaje de la cola, o null si los datos no sirven (se descarta). */
export function armarEmail(tipo: string | null, datos: unknown, origen: string): EmailSaliente | null {
  const d = obj(datos);
  if (!d) return null;
  if (tipo === "simple_por_vencer") {
    const para = correo(d.email);
    if (!para || typeof d.aviso_id !== "number" || typeof d.vence_en !== "string") return null;
    const nombre = texto(d.nombre);
    const armado = emailSimplePorVencer(
      { avisoId: d.aviso_id, codigo: texto(d.codigo), titulo: texto(d.titulo), venceEn: d.vence_en, nombre },
      origen,
    );
    return { para: { email: para, nombre }, ...armado, etiqueta: "simple_por_vencer" };
  }
  if (tipo === "contacto_nuevo") {
    const para = correo(d.destinatario);
    const interesado = correo(d.email);
    const medio = medioDe(d.medio);
    const nombre = texto(d.nombre);
    if (!para || !interesado || !medio || !nombre) return null;
    const respuestas = (Array.isArray(d.respuestas) ? d.respuestas : []).flatMap((r) => {
      const o = obj(r);
      return o && typeof o.pregunta === "string" && typeof o.respuesta === "boolean" ? [{ pregunta: o.pregunta, respuesta: o.respuesta }] : [];
    });
    const anunciante = texto(d.anunciante);
    const armado = emailNuevoInteresado(
      {
        contactoId: typeof d.contacto_id === "number" ? d.contacto_id : null,
        anunciante,
        titulo: texto(d.titulo),
        codigo: texto(d.codigo),
        medio,
        nombre,
        email: interesado,
        telefono: texto(d.telefono),
        mensaje: texto(d.mensaje),
        conCv: d.con_cv === true,
        respuestas,
      },
      origen,
    );
    // Reply-To = correo de quien contactó: «Responder» en el correo le escribe directo.
    return { para: { email: para, nombre: anunciante }, ...armado, responderA: { email: interesado, nombre }, etiqueta: "contacto_nuevo" };
  }
  if (tipo === "consulta_sitio") {
    const email = correo(d.email);
    const codigo = texto(d.codigo);
    const motivo = texto(d.motivo);
    const nombre = texto(d.nombre);
    const mensaje = texto(d.mensaje);
    if (!email || !codigo || !motivo || !nombre || !mensaje) return null;
    const armado = emailConsultaSitio({ codigo, motivo, codigoAviso: texto(d.codigo_aviso), nombre, email, mensaje }, origen);
    // Reply-To = quien consultó: «Responder» en la casilla le escribe directo.
    return { para: { email: EMAIL_CONTACTO }, ...armado, responderA: { email, nombre }, etiqueta: "consulta_sitio" };
  }
  if (tipo === "contacto_confirmacion") {
    const para = correo(d.destinatario);
    const medio = medioDe(d.medio);
    if (!para || !medio) return null;
    const rutaFicha =
      medio === "postulacion" && typeof d.aviso_id === "number" ? rutaFichaEmpleo({ slug: texto(d.slug), id: d.aviso_id }) : null;
    // Sin nombre: ni la base lo entrega, ni se arma con él (cuerpo, destinatario de Brevo). Aunque un
    // mensaje trajera `nombre`, acá se ignora.
    const armado = emailConfirmacionContacto({ titulo: texto(d.titulo), codigo: texto(d.codigo), medio, rutaFicha }, origen);
    return { para: { email: para }, ...armado, etiqueta: "contacto_confirmacion" };
  }
  return null;
}

export function remitenteDeEmails(): { email: string; nombre: string } {
  return { email: process.env.EMAIL_REMITENTE?.trim() || "no-responder@vacamuerta.co", nombre: "vacamuerta.co" };
}

export async function procesarCola(tope: number = TOPE_POR_CORRIDA): Promise<ResultadoCola> {
  const cuenta: CuentaCola = { enviados: 0, descartados: 0, archivados: 0, pendientes: 0 };
  const clave = process.env.BREVO_API_KEY ?? "";
  if (!clave) {
    // Sin clave no se lee la cola: los mensajes esperan (no se gastan intentos).
    console.error("emails: BREVO_API_KEY no está configurada; la cola queda sin enviar");
    return { ok: false, error: "sin_proveedor", cuenta };
  }
  let db: ReturnType<typeof crearClienteServicio>;
  try {
    db = crearClienteServicio();
  } catch {
    console.error("emails: falta la conexión de servicio a la base");
    return { ok: false, error: "sin_base", cuenta };
  }
  const remitente = remitenteDeEmails();
  const origen = origenSitio();
  let leidos = 0;
  let cortar = false;

  while (!cortar && leidos < tope) {
    const { data, error } = await db.rpc("email_cola_leer", {
      p_cantidad: Math.min(LOTE, tope - leidos),
      p_segundos: OCULTO_SEGUNDOS,
    });
    if (error) {
      console.error("emails: no se pudo leer la cola");
      return { ok: false, error: "cola", cuenta };
    }
    if (!data || data.length === 0) break;
    leidos += data.length;

    for (const fila of data) {
      const email = armarEmail(fila.tipo, fila.datos, origen);
      if (!email) {
        // Ya no corresponde (o tipo desconocido): no se manda.
        await db.rpc("email_cola_borrar", { p_msg_id: fila.msg_id });
        cuenta.descartados++;
        continue;
      }
      const r: ResultadoEnvio = await enviarConBrevo(email, { clave, remitente });
      if (r.ok) {
        await db.rpc("email_cola_borrar", { p_msg_id: fila.msg_id });
        cuenta.enviados++;
      } else if (!r.reintentar || fila.intentos >= INTENTOS_MAXIMOS) {
        await db.rpc("email_cola_archivar", { p_msg_id: fila.msg_id });
        cuenta.archivados++;
      } else {
        // Queda en la cola: vuelve a estar visible pasado el tiempo oculto.
        cuenta.pendientes++;
        // Límite, Brevo caído o clave rechazada: no tiene sentido seguir probando en esta corrida.
        cortar = true;
        break;
      }
    }
  }
  return { ok: true, cuenta };
}
