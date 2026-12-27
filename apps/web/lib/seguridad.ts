/**
 * Content-Security-Policy con nonce por request (la arma proxy.ts). 'strict-dynamic' deja cargar
 * solo los scripts con el nonce y los que ellos agreguen; los estilos admiten inline porque los
 * componentes usan atributos style.
 */
export function politicaContenido(nonce: string, opciones: { desarrollo: boolean; https?: boolean; supabaseUrl?: string; google?: boolean; recaptcha?: boolean }): string {
  const supabase = opciones.supabaseUrl ? new URL(opciones.supabaseUrl).origin : "";
  const supabaseWs = supabase.replace(/^http/, "ws");
  // reCAPTCHA v3 (formularios de contacto y postulación): el script, su iframe invisible y sus llamadas.
  const recaptcha = opciones.recaptcha ? ["https://www.google.com", "https://www.gstatic.com"] : [];
  const directivas: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...recaptcha, ...(opciones.desarrollo ? ["'unsafe-eval'"] : [])],
    "style-src": ["'self'", "'unsafe-inline'"],
    // Supabase: fotos de las notas y logos de «Mi empresa» en el Storage público (lib/imagenes.ts: imagenPermitida).
    "img-src": ["'self'", "data:", "blob:", supabase, ...recaptcha].filter(Boolean),
    "font-src": ["'self'"],
    "connect-src": ["'self'", supabase, supabaseWs, ...recaptcha.slice(0, 1), ...(opciones.desarrollo ? ["ws:"] : [])].filter(Boolean),
    "frame-ancestors": ["'none'"],
    "frame-src": opciones.recaptcha ? ["https://www.google.com/recaptcha/", "https://recaptcha.google.com/recaptcha/"] : ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'", ...(opciones.google ? [supabase, "https://accounts.google.com"] : [])].filter(Boolean),
  };
  const texto = Object.entries(directivas)
    .map(([k, v]) => `${k} ${v.join(" ")}`)
    .join("; ");
  return opciones.https ? `${texto}; upgrade-insecure-requests` : texto;
}

/** Encabezados fijos (next.config.ts). */
export const ENCABEZADOS_SEGURIDAD = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
] as const;
