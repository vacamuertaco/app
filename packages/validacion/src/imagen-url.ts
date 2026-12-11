/**
 * Solo imágenes del Storage público de este Supabase (notas que sube el BackOffice y logos de
 * «Mi empresa»): es el único origen externo que la CSP deja cargar (img-src). Cualquier otra URL
 * se trata como «sin imagen».
 */
export function imagenPermitida(url: string | null, supabaseUrl: string | undefined): string | null {
  if (!url || !supabaseUrl) return null;
  let u: URL;
  let base: URL;
  try {
    u = new URL(url);
    base = new URL(supabaseUrl);
  } catch {
    return null;
  }
  // https siempre; http solo con el Supabase local de desarrollo y E2E (127.0.0.1 o localhost).
  const local = base.protocol === "http:" && (base.hostname === "127.0.0.1" || base.hostname === "localhost");
  if ((u.protocol !== "https:" && !local) || u.origin !== base.origin || !u.pathname.startsWith("/storage/v1/object/public/")) {
    return null;
  }
  return u.href;
}

/**
 * Imagen principal de una nota (BONotaEditor: «JPG o PNG · mínimo 1200 px de ancho · hasta 5 MB»).
 * El navegador sube el original a un bucket privado; el servidor verifica estos límites sobre los
 * bytes reales (nunca sobre lo que declara el navegador) y guarda una versión WebP en `notas`.
 */
export const IMAGEN_NOTA = {
  maximoBytes: 5 * 1024 * 1024,
  anchoMinimo: 1200,
  /** Tipos que se aceptan de origen; el servidor los detecta por los bytes. */
  tipos: ["image/jpeg", "image/png"] as const,
  bucketPublico: "notas",
  bucketOriginales: "notas-originales",
} as const;

/** El nombre del archivo final: 24 hex + .webp, siempre generado por el servidor. */
export const RE_ARCHIVO_IMAGEN_NOTA = /^[0-9a-f]{24}\.webp$/;

/**
 * Ruta (dentro del bucket `notas`) de una URL pública que generó el BackOffice, o null si la URL no
 * es una de esas (las imágenes de ejemplo en `ejemplos/` o cualquier otra no se tocan al borrar).
 */
export function archivoImagenNota(url: string | null, supabaseUrl: string | undefined): string | null {
  const permitida = imagenPermitida(url, supabaseUrl);
  if (!permitida) return null;
  const prefijo = `/storage/v1/object/public/${IMAGEN_NOTA.bucketPublico}/`;
  const ruta = new URL(permitida).pathname;
  if (!ruta.startsWith(prefijo)) return null;
  const archivo = ruta.slice(prefijo.length);
  return RE_ARCHIVO_IMAGEN_NOTA.test(archivo) ? archivo : null;
}
