import "server-only";

/**
 * Avisa al sitio público (otro proyecto de Vercel) que las notas cambiaron: `POST /api/v1/revalidar`
 * con `Authorization: Bearer <REVALIDAR_SECRETO>`. `updateTag` de este proyecto no alcanza a la web.
 *
 * Nunca lanza: si el aviso falla (sin variables, sin red, el sitio rechaza), la nota ya está guardada y
 * el sitio la toma solo cuando vence su caché (5 minutos). Devuelve si el aviso llegó.
 */
export async function revalidarSitio(): Promise<boolean> {
  const secreto = process.env.REVALIDAR_SECRETO;
  const base = process.env.WEB_URL;
  if (!secreto || !base) return false;
  let url: URL;
  try {
    url = new URL("/api/v1/revalidar", base);
  } catch {
    return false;
  }
  if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") return false;
  try {
    const r = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${secreto}` },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(5000),
    });
    return r.ok;
  } catch {
    return false;
  }
}

/** Dirección pública de una nota (para «Ver en el sitio»); null si no está configurada `WEB_URL`. */
export function urlNotaPublica(nota: { slug: string; id: number }): string | null {
  const base = process.env.WEB_URL;
  if (!base) return null;
  try {
    return new URL(`/notas/${nota.slug}-${nota.id}/`, base).href;
  } catch {
    return null;
  }
}
