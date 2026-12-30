import "server-only";

/** Dónde vive la ficha pública de cada sección. Una sección nueva se suma acá. */
const RUTA_FICHA: Record<string, string> = { empleos: "/empleo/ofertas/" };

/** Dirección pública de un aviso; null si la sección todavía no tiene ficha o falta `WEB_URL`. */
export function urlFichaPublica(seccionSlug: string, slug: string | null): string | null {
  const ruta = RUTA_FICHA[seccionSlug];
  const base = process.env.WEB_URL;
  if (!ruta || !slug || !base) return null;
  try {
    return new URL(`${ruta}${slug}/`, base).href;
  } catch {
    return null;
  }
}

/** «Vence en 26 días» (BOPublicaciones, columna «Tipo»). */
export function venceEn(vence: string | null, ahora: Date = new Date()): string {
  if (!vence) return "";
  const dias = Math.ceil((new Date(vence).getTime() - ahora.getTime()) / 86_400_000);
  if (!Number.isFinite(dias) || dias < 1) return "";
  return `Vence en ${dias} ${dias === 1 ? "día" : "días"}`;
}
