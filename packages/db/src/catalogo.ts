/**
 * Lecturas del catálogo público para la home (conteos, destacados y notas).
 *
 * La tabla de avisos todavía no existe (Fase 3). Estas funciones son el único punto de lectura
 * que usa la home: hoy devuelven 0 y listas vacías, y la Fase 3 las reemplaza por consultas reales
 * (con el cliente anónimo y RLS) sin tocar las pantallas. No inventan datos.
 */

export const CATEGORIAS_AVISO = ["empleos", "inmuebles", "vehiculos", "servicios"] as const;
export type CategoriaAviso = (typeof CATEGORIAS_AVISO)[number];

export type ConteoPorCategoria = Record<CategoriaAviso, number>;

/** Aviso destacado para las tarjetas de la home (forma mínima; la define la Fase 3). */
export interface AvisoDestacado {
  codigo: string;
  categoria: CategoriaAviso;
  titulo: string;
}

/** Nota publicada para el bloque de notas de la home. */
export interface NotaResumen {
  slug: string;
  titulo: string;
}

/** Avisos activos por categoría. Hoy: 0 en todas (no hay tabla de avisos). */
export async function contarAvisosActivos(): Promise<ConteoPorCategoria> {
  return { empleos: 0, inmuebles: 0, vehiculos: 0, servicios: 0 };
}

/** Avisos Premium y Destacados para la home. Hoy: ninguno. */
export async function avisosDestacados(_categoria: CategoriaAviso): Promise<AvisoDestacado[]> {
  return [];
}

/** Notas publicadas para la home. Hoy: ninguna (las notas se cargan desde el BackOffice, fase posterior). */
export async function notasRecientes(): Promise<NotaResumen[]> {
  return [];
}

/** «280 avisos activos» / «1 aviso activo» (texto del diseño, Main.dc.html). */
export function textoAvisosActivos(n: number): string {
  return `${n.toLocaleString("es-AR")} ${n === 1 ? "aviso activo" : "avisos activos"}`;
}
