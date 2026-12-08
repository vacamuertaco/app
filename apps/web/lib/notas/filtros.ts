/**
 * Filtros del listado de notas en la URL: `/notas/?seccion=empleos&pagina=2`. Compartible y con un
 * solo orden (más recientes primero), como Notas.dc.html.
 */

export const NOTAS_POR_PAGINA = 6;
export const MAX_PAGINA_NOTAS = 20;

/** Chips de Notas.dc.html: «Todas» y una por sección (slug de `seccion`). */
export const SECCIONES_NOTAS = [
  { slug: "", etiqueta: "Todas" },
  { slug: "empleos", etiqueta: "Empleos" },
  { slug: "inmuebles", etiqueta: "Inmuebles" },
  { slug: "vehiculos", etiqueta: "Vehículos" },
  { slug: "servicios", etiqueta: "Servicios" },
] as const;

export interface FiltrosNotas {
  seccion: string;
  pagina: number;
}

type Parametros = Record<string, string | string[] | undefined>;

const uno = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function leerFiltrosNotas(p: Parametros): FiltrosNotas {
  const seccion = uno(p.seccion);
  const pagina = Number.parseInt(uno(p.pagina), 10);
  return {
    seccion: SECCIONES_NOTAS.some((s) => s.slug !== "" && s.slug === seccion) ? seccion : "",
    pagina: Number.isFinite(pagina) && pagina > 1 ? Math.min(pagina, MAX_PAGINA_NOTAS) : 1,
  };
}

/** «?seccion=empleos&pagina=2» o «» (sin parámetros por defecto). */
export function escribirFiltrosNotas(f: FiltrosNotas): string {
  const q = new URLSearchParams();
  if (f.seccion) q.set("seccion", f.seccion);
  if (f.pagina > 1) q.set("pagina", String(f.pagina));
  const s = q.toString();
  return s ? `?${s}` : "";
}
