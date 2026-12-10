/**
 * Content-Security-Policy con nonce por request (la arma proxy.ts) y encabezados fijos
 * (next.config.ts). El navegador del BackOffice no habla con Supabase: toda la autenticación pasa
 * por server actions y route handlers, así que no hay ningún origen externo permitido.
 */
export function politicaContenido(nonce: string, opciones: { desarrollo: boolean; https?: boolean }): string {
  const directivas: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'", ...(opciones.desarrollo ? ["'unsafe-eval'"] : [])],
    // Los componentes del diseño usan atributos style.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'"],
    "connect-src": ["'self'", ...(opciones.desarrollo ? ["ws:"] : [])],
    "frame-ancestors": ["'none'"],
    "frame-src": ["'none'"],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
  };
  const texto = Object.entries(directivas)
    .map(([k, v]) => `${k} ${v.join(" ")}`)
    .join("; ");
  return opciones.https ? `${texto}; upgrade-insecure-requests` : texto;
}

/** Que ningún buscador ni archivo indexe nada del BackOffice, en todos los entornos. */
export const ENCABEZADO_NOINDEX = { key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" } as const;

/** Las páginas dependen de la sesión: ni el navegador ni un intermediario las guardan. */
export const ENCABEZADO_SIN_CACHE = { key: "Cache-Control", value: "no-store, max-age=0" } as const;

/** Encabezados fijos de todas las respuestas. */
export const ENCABEZADOS_SEGURIDAD = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  // same-origin (no no-referrer): con no-referrer el navegador manda «Origin: null» en los formularios POST.
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
  },
  ENCABEZADO_NOINDEX,
] as const;
