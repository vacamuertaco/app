/**
 * URLs públicas de avisos (DA-37, opción A): `/empleo/ofertas/{slug}-{id}/`. Se busca por id; si el
 * slug de la URL no es el del aviso, la ficha redirige a la canónica. Barra final en las secciones
 * con URL amigable (PRD §14: `/seccion/subseccion/pagina/`, máximo 3 niveles).
 */

export const RUTA_EMPLEOS = "/empleo/ofertas/";
export const RUTA_NOTAS = "/notas/";

/** Prefijos que llevan barra final (el resto del sitio, sin barra). */
export const PREFIJOS_CON_BARRA = ["/empleo/", "/notas/"] as const;

export function rutaFichaEmpleo(a: { slug: string | null; id: number }): string {
  return `${RUTA_EMPLEOS}${a.slug ?? `aviso-${a.id}`}/`;
}

/** «operador-equipo-pesado-anelo-4821» → { id: 4821, slug: … }. Nulo si no termina en -{id}. */
export function leerSlugId(segmento: string): { id: number; slug: string } | null {
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(segmento)) return null;
  const m = /(?:^|-)([0-9]{1,18})$/.exec(segmento);
  if (!m) return null;
  const id = Number(m[1]);
  return Number.isSafeInteger(id) && id > 0 ? { id, slug: segmento } : null;
}

/**
 * Normaliza la barra final: agrega la barra en las secciones con URL amigable y la quita en el
 * resto (como hacía Next por defecto). Devuelve la ruta a la que redirigir, o null si ya está bien.
 */
export function rutaConBarraCorrecta(pathname: string): string | null {
  if (pathname === "/") return null;
  const conBarra = pathname.endsWith("/");
  const base = conBarra ? pathname.replace(/\/+$/, "") : pathname;
  const lleva = PREFIJOS_CON_BARRA.some((p) => `${base}/`.startsWith(p));
  if (lleva) return conBarra && !pathname.endsWith("//") ? null : `${base}/`;
  return conBarra ? base || "/" : null;
}
