/**
 * Piezas puras del catálogo público de la home (Main.dc.html). Las lecturas viven en la app
 * (apps/web/lib/inicio), con el cliente anónimo y caché de datos; acá solo la forma y los textos.
 */

export const CATEGORIAS_AVISO = ["empleos", "inmuebles", "vehiculos", "servicios"] as const;
export type CategoriaAviso = (typeof CATEGORIAS_AVISO)[number];

export type ConteoPorCategoria = Record<CategoriaAviso, number>;

/** Sigla de la provincia para «Añelo (NQ)» (slug de `provincia`). */
const SIGLAS_PROVINCIA: Record<string, string> = { neuquen: "NQ", "rio-negro": "RN", mendoza: "MZ", "la-pampa": "LP" };

export function siglaProvincia(slug: string, nombre = slug): string {
  return SIGLAS_PROVINCIA[slug] ?? nombre.slice(0, 2).toUpperCase();
}

/**
 * Filas de `contar_avisos_publicos()` (sección, cantidad) a un conteo por categoría. Una sección
 * que no vino cuenta 0: nunca se inventan números.
 */
export function conteoPorCategoria(filas: ReadonlyArray<{ seccion: string; cantidad: number | string }>): ConteoPorCategoria {
  const conteo: ConteoPorCategoria = { empleos: 0, inmuebles: 0, vehiculos: 0, servicios: 0 };
  for (const f of filas) {
    if ((CATEGORIAS_AVISO as readonly string[]).includes(f.seccion)) {
      const n = Number(f.cantidad);
      conteo[f.seccion as CategoriaAviso] = Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
    }
  }
  return conteo;
}

/** «280 avisos activos» / «1 aviso activo» (texto del diseño, Main.dc.html). */
export function textoAvisosActivos(n: number): string {
  return `${n.toLocaleString("es-AR")} ${n === 1 ? "aviso activo" : "avisos activos"}`;
}
