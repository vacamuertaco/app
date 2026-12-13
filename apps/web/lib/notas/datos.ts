import "server-only";
import { unstable_cache } from "next/cache";
import { crearClientePublico } from "@vm/db";
import { ETIQUETA_NOTAS } from "./etiqueta";
import { NOTAS_POR_PAGINA, type FiltrosNotas } from "./filtros";

/**
 * Lecturas públicas de notas (Notas.dc.html, FichaNota.dc.html y el bloque de la Home). Cliente
 * anónimo: la RLS de `nota` deja ver solo las publicadas con fecha cumplida y solo las columnas
 * públicas (nunca `estado`, `autor` ni `creado_en`). Caché de datos con etiqueta: el BackOffice
 * (apps/admin, otro proyecto de Vercel) la invalida con `POST /api/v1/revalidar` después de cada
 * cambio; si esa llamada falla, la nota se ve igual en ≤ 5 minutos (`SEGUNDOS_NOTAS`), y lo mismo
 * pasa con un cambio por SQL.
 */

export { ETIQUETA_NOTAS };
const SEGUNDOS_NOTAS = 300;

const COLUMNAS_RESUMEN =
  "id, slug, titulo, bajada, imagen_url, imagen_alt, fuente_nombre, fuente_url, destacada, orden_home, publicada_en, actualizado_en, seccion:seccion_id(slug, nombre), localidad:localidad_id(nombre, provincia:provincia_id(slug))" as const;
const COLUMNAS_NOTA = `${COLUMNAS_RESUMEN}, cuerpo_html, imagen_credito, seccion_id` as const;

export interface FilaNota {
  id: number;
  slug: string;
  titulo: string;
  bajada: string | null;
  imagen_url: string | null;
  imagen_alt: string | null;
  fuente_nombre: string | null;
  fuente_url: string | null;
  destacada: boolean;
  orden_home: number | null;
  publicada_en: string;
  actualizado_en: string;
  seccion: { slug: string; nombre: string } | null;
  localidad: { nombre: string; provincia: { slug: string } | null } | null;
}

export interface NotaCompleta extends FilaNota {
  cuerpo_html: string | null;
  imagen_credito: string | null;
  seccion_id: number | null;
}

class ErrorLectura extends Error {}

function cliente() {
  const db = crearClientePublico();
  if (!db) throw new ErrorLectura("Falta la configuración de Supabase.");
  return db;
}

async function seccionId(slug: string): Promise<number | null> {
  const { data, error } = await cliente().from("seccion").select("id").eq("slug", slug).maybeSingle();
  if (error) throw new ErrorLectura(`seccion: ${error.code}`);
  return data?.id ?? null;
}

export interface ResultadoNotas {
  notas: FilaNota[];
  total: number;
  hayMas: boolean;
}

/**
 * Notas de las páginas 1..n, más recientes primero. Lee las primeras n × 6 (+1 para saber si hay
 * más) con el índice `nota_publicadas_idx`: nunca OFFSET. `pagina` está acotada (MAX_PAGINA_NOTAS).
 */
async function notasSinCache(seccion: string, pagina: number): Promise<ResultadoNotas> {
  const db = cliente();
  let consulta = db.from("nota").select(COLUMNAS_RESUMEN, { count: "exact" });
  if (seccion) {
    const id = await seccionId(seccion);
    if (id === null) return { notas: [], total: 0, hayMas: false };
    consulta = consulta.eq("seccion_id", id);
  }
  const limite = pagina * NOTAS_POR_PAGINA;
  const { data, error, count } = await consulta
    .order("publicada_en", { ascending: false })
    .order("id", { ascending: false })
    .limit(limite + 1);
  if (error) throw new ErrorLectura(`nota: ${error.code}`);
  const filas = (data ?? []) as unknown as FilaNota[];
  return { notas: filas.slice(0, limite), total: count ?? filas.length, hayMas: filas.length > limite };
}

const notasCacheadas = unstable_cache(notasSinCache, ["notas-listado"], {
  revalidate: SEGUNDOS_NOTAS,
  tags: [ETIQUETA_NOTAS],
});

/** Listado de notas o null si la base no responde. */
export async function leerNotas(f: FiltrosNotas): Promise<ResultadoNotas | null> {
  try {
    return await notasCacheadas(f.seccion, f.pagina);
  } catch (e) {
    console.error("notas: listado no disponible", (e as Error).message);
    return null;
  }
}

export interface NotasInicio {
  /** Carrusel: las destacadas por `orden_home` (hasta 5). */
  destacadas: FilaNota[];
  /** «Últimas notas»: las 6 más recientes. */
  ultimas: FilaNota[];
}

async function notasInicioSinCache(): Promise<NotasInicio> {
  const db = cliente();
  const [destacadas, ultimas] = await Promise.all([
    db.from("nota").select(COLUMNAS_RESUMEN).eq("destacada", true).order("orden_home").order("id").limit(5),
    db
      .from("nota")
      .select(COLUMNAS_RESUMEN)
      .order("publicada_en", { ascending: false })
      .order("id", { ascending: false })
      .limit(NOTAS_POR_PAGINA),
  ]);
  if (destacadas.error || ultimas.error) throw new ErrorLectura("nota: no se pudo leer el bloque de la Home");
  return {
    destacadas: (destacadas.data ?? []) as unknown as FilaNota[],
    ultimas: (ultimas.data ?? []) as unknown as FilaNota[],
  };
}

const notasInicioCacheadas = unstable_cache(notasInicioSinCache, ["notas-inicio"], {
  revalidate: SEGUNDOS_NOTAS,
  tags: [ETIQUETA_NOTAS],
});

/** Bloque de notas de la Home. Si la base no responde, sin bloque (como cuando no hay notas). */
export async function leerNotasInicio(): Promise<NotasInicio> {
  try {
    return await notasInicioCacheadas();
  } catch (e) {
    console.error("notas: bloque de la Home no disponible", (e as Error).message);
    return { destacadas: [], ultimas: [] };
  }
}

async function notaSinCache(id: number): Promise<NotaCompleta | null> {
  const { data, error } = await cliente().from("nota").select(COLUMNAS_NOTA).eq("id", id).maybeSingle();
  if (error) throw new ErrorLectura(`nota: ${error.code}`);
  return (data as unknown as NotaCompleta | null) ?? null;
}

const notaCacheada = unstable_cache(notaSinCache, ["nota"], { revalidate: SEGUNDOS_NOTAS, tags: [ETIQUETA_NOTAS] });

/** Nota publicada por id; null si no existe o no es pública. Si la base no responde, lanza. */
export async function leerNota(id: number): Promise<NotaCompleta | null> {
  return notaCacheada(id);
}

async function relacionadasSinCache(id: number, seccion: number | null): Promise<FilaNota[]> {
  const db = cliente();
  const pedir = async (misma: boolean) => {
    let q = db.from("nota").select(COLUMNAS_RESUMEN).neq("id", id);
    if (seccion !== null) q = misma ? q.eq("seccion_id", seccion) : q.neq("seccion_id", seccion);
    const { data, error } = await q
      .order("publicada_en", { ascending: false })
      .order("id", { ascending: false })
      .limit(3);
    if (error) throw new ErrorLectura(`nota: ${error.code}`);
    return (data ?? []) as unknown as FilaNota[];
  };
  const misma = await pedir(true);
  if (misma.length >= 3 || seccion === null) return misma.slice(0, 3);
  return [...misma, ...(await pedir(false))].slice(0, 3);
}

const relacionadasCacheadas = unstable_cache(relacionadasSinCache, ["notas-relacionadas"], {
  revalidate: SEGUNDOS_NOTAS,
  tags: [ETIQUETA_NOTAS],
});

/** Hasta 3: primero las de la misma sección, después las más recientes de las otras. */
export async function leerRelacionadas(id: number, seccion: number | null): Promise<FilaNota[]> {
  try {
    return await relacionadasCacheadas(id, seccion);
  } catch (e) {
    console.error("notas: relacionadas no disponibles", (e as Error).message);
    return [];
  }
}
