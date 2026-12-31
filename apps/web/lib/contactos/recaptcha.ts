import "server-only";

/**
 * reCAPTCHA v3 verificado en el servidor (D-12, PRD §14.6). Las claves salen de las variables de
 * entorno RECAPTCHA_SITE_KEY (pública, se entrega al navegador) y RECAPTCHA_SECRET_KEY (solo
 * servidor). Nunca van en el código.
 *
 * - Producción (VERCEL_ENV=production): hacen falta las dos claves reales. Sin ellas, o con las
 *   claves de prueba de Google, no se atiende ningún envío (falla cerrado).
 * - Local y Preview: sin variables se usan las claves de prueba públicas de Google
 *   (docs/entornos.md). Esas claves aprueban siempre, así que el navegador no carga el script ni
 *   pide un token real: manda `TOKEN_PRUEBA` y el servidor lo acepta solo en este modo.
 * - Con claves reales se llama a siteverify y se exige: éxito, la acción pedida y un puntaje de
 *   0,5 o más. No se manda la IP de la persona a Google ni se guarda.
 */

/** Claves de prueba públicas de Google (https://developers.google.com/recaptcha/docs/faq). */
export const CLAVE_SITIO_PRUEBA = "6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI";
export const CLAVE_SECRETA_PRUEBA = "6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe";
/** Lo que manda el navegador cuando las claves son las de prueba. */
export const TOKEN_PRUEBA = "clave-de-prueba";
export const UMBRAL_PUNTAJE = 0.5;
export const URL_SITEVERIFY = "https://www.google.com/recaptcha/api/siteverify";

export const ACCIONES_RECAPTCHA = ["enviar_contacto", "cv_subida", "denunciar", "contacto_sitio"] as const;
export type AccionRecaptcha = (typeof ACCIONES_RECAPTCHA)[number];

const esProduccion = () => process.env.VERCEL_ENV === "production";

interface Claves {
  sitio: string;
  secreta: string;
  prueba: boolean;
}

/** Las claves vigentes, o null si hay que rechazar todo (producción sin claves reales). */
export function clavesRecaptcha(): Claves | null {
  const sitio = process.env.RECAPTCHA_SITE_KEY?.trim() ?? "";
  const secreta = process.env.RECAPTCHA_SECRET_KEY?.trim() ?? "";
  if (esProduccion()) {
    if (!sitio || !secreta || sitio === CLAVE_SITIO_PRUEBA || secreta === CLAVE_SECRETA_PRUEBA) return null;
    return { sitio, secreta, prueba: false };
  }
  if (!sitio || !secreta) return { sitio: CLAVE_SITIO_PRUEBA, secreta: CLAVE_SECRETA_PRUEBA, prueba: true };
  return { sitio, secreta, prueba: sitio === CLAVE_SITIO_PRUEBA && secreta === CLAVE_SECRETA_PRUEBA };
}

/** Lo que necesita el navegador: la clave pública y si son las de prueba. null = sin formulario posible. */
export function configRecaptchaCliente(): { clave: string; prueba: boolean } | null {
  const c = clavesRecaptcha();
  return c ? { clave: c.sitio, prueba: c.prueba } : null;
}

export async function verificarRecaptcha(
  token: unknown,
  accion: AccionRecaptcha,
  pedir: typeof fetch = fetch,
): Promise<boolean> {
  const claves = clavesRecaptcha();
  if (!claves) {
    console.error("recaptcha: faltan RECAPTCHA_SITE_KEY y RECAPTCHA_SECRET_KEY reales; no se atienden envíos");
    return false;
  }
  if (typeof token !== "string" || token.length === 0 || token.length > 4096) return false;
  if (claves.prueba) return token === TOKEN_PRUEBA;
  try {
    const r = await pedir(URL_SITEVERIFY, {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret: claves.secreta, response: token }),
      signal: AbortSignal.timeout(5000),
      cache: "no-store",
    });
    if (!r.ok) return false;
    const d = (await r.json()) as { success?: boolean; score?: number; action?: string };
    return d.success === true && d.action === accion && typeof d.score === "number" && d.score >= UMBRAL_PUNTAJE;
  } catch {
    // Google no responde: falla cerrado.
    return false;
  }
}
