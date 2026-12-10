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
