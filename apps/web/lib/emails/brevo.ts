import "server-only";

/**
 * Envío de emails transaccionales por la API de Brevo (D-11). Solo servidor: la clave
 * (`BREVO_API_KEY`) vive en las variables de entorno de Vercel y nunca se loguea ni se devuelve.
 *
 * El resultado separa lo que conviene reintentar (Brevo caído, límite de envíos, red) de lo que no
 * (pedido rechazado: dirección inválida, remitente no autorizado): la ruta de la cola decide con
 * eso si deja el mensaje para la próxima corrida o lo archiva.
 */

export const URL_BREVO = "https://api.brevo.com/v3/smtp/email";

export interface EmailSaliente {
  para: { email: string; nombre?: string | null };
  asunto: string;
  html: string;
  texto: string;
  /** Etiqueta para las estadísticas de Brevo (sin datos personales). */
  etiqueta: string;
}

export type ResultadoEnvio = { ok: true } | { ok: false; reintentar: boolean; estado: number | null };

export interface OpcionesBrevo {
  clave: string;
  remitente: { email: string; nombre: string };
  /** Inyectable para las pruebas. */
  fetch?: typeof fetch;
  /** Corte del pedido (ms). */
  espera?: number;
}

export async function enviarConBrevo(email: EmailSaliente, o: OpcionesBrevo): Promise<ResultadoEnvio> {
  const pedir = o.fetch ?? fetch;
  let r: Response;
  try {
    r = await pedir(URL_BREVO, {
      method: "POST",
      headers: { "api-key": o.clave, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        sender: { name: o.remitente.nombre, email: o.remitente.email },
        to: [{ email: email.para.email, ...(email.para.nombre ? { name: email.para.nombre } : {}) }],
        subject: email.asunto,
        htmlContent: email.html,
        textContent: email.texto,
        tags: [email.etiqueta],
      }),
      signal: AbortSignal.timeout(o.espera ?? 10_000),
      cache: "no-store",
    });
  } catch {
    // Red caída o corte por tiempo: se reintenta en la próxima corrida.
    return { ok: false, reintentar: true, estado: null };
  }
  if (r.ok) return { ok: true };
  // 429 (límite) y 5xx: transitorios. 401/403: la clave o el remitente están mal; reintentar no
  // sirve hasta que alguien lo corrija, pero tampoco hay que perder el email: se reintenta.
  const reintentar = r.status === 429 || r.status >= 500 || r.status === 401 || r.status === 403;
  return { ok: false, reintentar, estado: r.status };
}
