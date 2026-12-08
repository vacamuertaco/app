import "server-only";
import { unstable_cache } from "next/cache";
import { crearClientePublico, type Json } from "@vm/db";
import { filtrosBase, POR_PAGINA, type FiltrosEmpleo } from "./filtros";

/**
 * Lecturas del sitio público de Empleos. Todo con el cliente anónimo (sin sesión) sobre
 * `aviso_publico` y las funciones del listado (security invoker: RLS y permisos de anon), nunca con
 * la clave de servicio. Las páginas son dinámicas (CSP con nonce por request), así que la caché es
 * de datos: `unstable_cache` con etiquetas que invalidan publicar, pausar, editar y eliminar.
 */

export const ETIQUETA_AVISOS = "avisos-publicos";
export const ETIQUETA_CATALOGO = "catalogo-publico";
/** El vencimiento automático no avisa a la app: el tope de la caché del listado es corto. */
const SEGUNDOS_LISTADO = 120;
const SEGUNDOS_FICHA = 300;
const SEGUNDOS_CATALOGO = 3600;

export interface OpcionCatalogo {
  clave: string;
  etiqueta: string;
}

export interface LocalidadPublica {
  id: number;
  slug: string;
  /** «Añelo (NQ)». */
  etiqueta: string;
}

export interface CatalogoPublico {
  seccionId: number;
  rubros: { id: number; slug: string; nombre: string }[];
  provincias: { nombre: string; sigla: string; localidades: LocalidadPublica[] }[];
  listas: Record<"experiencia" | "jornada" | "regimen" | "presencialidad", OpcionCatalogo[]>;
  tipos: { id: number; codigo: string; nombre: string }[];
}

const SIGLAS: Record<string, string> = { neuquen: "NQ", "rio-negro": "RN", mendoza: "MZ", "la-pampa": "LP" };

/**
 * Las funciones cacheadas lanzan ante un error de la base (unstable_cache no guarda lo que falla):
 * si devolvieran null, un corte de un segundo quedaría guardado como «no hay datos» o «no existe».
 */
class ErrorLectura extends Error {}

function cliente() {
  const db = crearClientePublico();
  if (!db) throw new ErrorLectura("Falta la configuración de Supabase.");
  return db;
}

async function catalogoSinCache(): Promise<CatalogoPublico> {
  const db = cliente();
  const { data: seccion, error } = await db.from("seccion").select("id").eq("slug", "empleos").maybeSingle();
  if (error || !seccion) throw new ErrorLectura("No se pudo leer la sección Empleos.");
  const [rubros, items, provincias, localidades, tipos] = await Promise.all([
    db.from("categoria").select("id, slug, nombre").eq("seccion_id", seccion.id).eq("activo", true).order("orden"),
    db
      .from("lista_item")
      .select("lista, clave, etiqueta")
      .in("lista", ["empleo_experiencia", "empleo_jornada", "empleo_regimen", "empleo_presencialidad"])
      .eq("activo", true)
      .order("orden"),
    db.from("provincia").select("id, slug, nombre").order("id"),
    db.from("localidad").select("id, slug, nombre, provincia_id").eq("activo", true).order("orden").order("nombre"),
    db.from("tipo_aviso").select("id, codigo, nombre").eq("activo", true).order("orden"),
  ]);
  if (rubros.error || items.error || provincias.error || localidades.error || tipos.error) {
    throw new ErrorLectura("No se pudo leer el catálogo de Empleos.");
  }
  const listas: CatalogoPublico["listas"] = { experiencia: [], jornada: [], regimen: [], presencialidad: [] };
  for (const i of items.data) {
    const clave = i.lista.replace("empleo_", "") as keyof CatalogoPublico["listas"];
    listas[clave]?.push({ clave: i.clave, etiqueta: i.etiqueta });
  }
  return {
    seccionId: seccion.id,
    rubros: rubros.data,
    provincias: provincias.data
      .map((p) => {
        const sigla = SIGLAS[p.slug] ?? p.nombre.slice(0, 2).toUpperCase();
        return {
          nombre: p.nombre,
          sigla,
          localidades: localidades.data
            .filter((l) => l.provincia_id === p.id)
            .map((l) => ({ id: l.id, slug: l.slug, etiqueta: `${l.nombre} (${sigla})` })),
        };
      })
      .filter((p) => p.localidades.length > 0),
    listas,
    tipos: tipos.data,
  };
}

const catalogoCacheado = unstable_cache(catalogoSinCache, ["catalogo-publico-empleos"], {
  revalidate: SEGUNDOS_CATALOGO,
  tags: [ETIQUETA_CATALOGO],
});

/** Catálogo de Empleos (rubros, localidades, listas, tipos) o null si la base no responde. */
export async function leerCatalogoPublico(): Promise<CatalogoPublico | null> {
  try {
    return await catalogoCacheado();
  } catch (e) {
    console.error("listados: catálogo no disponible", (e as Error).message);
    return null;
  }
}

export interface FilaListado {
  id: number;
  codigo: string;
  slug: string;
  titulo: string;
  categoria_id: number | null;
  localidad_id: number | null;
  precio_moneda: string;
  precio_desde: number | null;
  precio_hasta: number | null;
  precio_oculto: boolean;
  nombre_publico: string | null;
  ocultar_anunciante: boolean;
  atributos: Record<string, unknown>;
  tipo_aviso_id: number;
  publicado_en: string;
  actualizado_en: string;
  cursor: string;
}

export interface Faceta {
  faceta: string;
  valor: string;
  cantidad: number;
}

export interface ResultadoListado {
  filas: FilaListado[];
  facetas: Faceta[];
  total: number;
  /** Hay más avisos después de los mostrados. */
  hayMas: boolean;
}

/**
 * Avisos de las páginas 1..n (keyset: cada página sigue desde el cursor de la anterior, nunca
 * OFFSET) y las facetas. `?pagina=n` muestra lo acumulado, como «Mostrar más avisos».
 */
async function listadoSinCache(clave: string): Promise<ResultadoListado> {
  const f = JSON.parse(clave) as Pick<FiltrosEmpleo, "q" | "orden" | "pagina"> & {
    filtros: Record<string, string[] | string>;
  };
  const db = cliente();
  const q = f.q || undefined;
  const facetas = db.rpc("facetas_avisos", { p_seccion: "empleos", p_filtros: f.filtros, p_q: q });
  const filas: FilaListado[] = [];
  let cursor: string | undefined;
  let hayMas = false;
  for (let i = 0; i < f.pagina; i++) {
    const { data, error } = await db.rpc("listar_avisos", {
      p_seccion: "empleos",
      p_filtros: f.filtros,
      p_q: q,
      p_orden: f.orden,
      p_cursor: cursor,
      p_limite: POR_PAGINA + 1,
    });
    if (error) throw new ErrorLectura(`listar_avisos: ${error.code}`);
    const pagina = (data ?? []) as unknown as FilaListado[];
    hayMas = pagina.length > POR_PAGINA;
    filas.push(...pagina.slice(0, POR_PAGINA));
    if (!hayMas) break;
    cursor = pagina[POR_PAGINA - 1]!.cursor;
  }
  const { data: conteos, error } = await facetas;
  if (error) throw new ErrorLectura(`facetas_avisos: ${error.code}`);
  const lista = (conteos ?? []).map((c) => ({ faceta: c.faceta, valor: c.valor, cantidad: Number(c.cantidad) }));
  return {
    filas,
    facetas: lista,
    total: lista.find((c) => c.faceta === "total")?.cantidad ?? filas.length,
    hayMas,
  };
}

const listadoCacheado = unstable_cache(listadoSinCache, ["listado-empleos"], {
  revalidate: SEGUNDOS_LISTADO,
  tags: [ETIQUETA_AVISOS],
});

/** Resultado del listado, o null si la base no responde (la pantalla muestra el estado de error). */
export async function leerListadoEmpleos(f: FiltrosEmpleo): Promise<ResultadoListado | null> {
  try {
    return await listadoCacheado(JSON.stringify({ q: f.q, orden: f.orden, pagina: f.pagina, filtros: filtrosBase(f) }));
  } catch (e) {
    console.error("listados: listado no disponible", (e as Error).message);
    return null;
  }
}

/** Columnas públicas de la ficha (nunca contacto: anon no las puede leer, DA-25). */
const COLUMNAS_FICHA =
  "id, codigo, slug, seccion_id, categoria_id, localidad_id, titulo, descripcion_html, descripcion_texto, precio_moneda, precio_desde, precio_hasta, precio_oculto, nombre_publico, ocultar_anunciante, redireccion_url, atributos, tipo_aviso_id, publicado_en, vence_en, actualizado_en" as const;

export interface AvisoPublico {
  id: number;
  codigo: string;
  slug: string;
  seccion_id: number;
  categoria_id: number | null;
  localidad_id: number | null;
  titulo: string;
  descripcion_html: string | null;
  descripcion_texto: string | null;
  precio_moneda: string;
  precio_desde: number | null;
  precio_hasta: number | null;
  precio_oculto: boolean;
  nombre_publico: string | null;
  ocultar_anunciante: boolean;
  redireccion_url: string | null;
  atributos: Record<string, unknown>;
  tipo_aviso_id: number;
  publicado_en: string;
  vence_en: string | null;
  actualizado_en: string;
  preguntas: string[];
}

async function fichaSinCache(id: number): Promise<AvisoPublico | null> {
  const db = cliente();
  const { data, error } = await db.from("aviso_publico").select(COLUMNAS_FICHA).eq("id", id).maybeSingle();
  if (error) throw new ErrorLectura(`aviso_publico: ${error.code}`);
  // No existe o no es público (pausado, vencido, eliminado): para anon es lo mismo.
  if (!data) return null;
  const { data: preguntas, error: errorPreguntas } = await db
    .from("aviso_pregunta")
    .select("texto, orden")
    .eq("aviso_id", id)
    .order("orden");
  if (errorPreguntas) throw new ErrorLectura(`aviso_pregunta: ${errorPreguntas.code}`);
  return { ...(data as unknown as Omit<AvisoPublico, "preguntas">), preguntas: (preguntas ?? []).map((p) => p.texto) };
}

const fichaCacheada = unstable_cache(fichaSinCache, ["ficha-aviso"], {
  revalidate: SEGUNDOS_FICHA,
  tags: [ETIQUETA_AVISOS],
});

/**
 * Aviso público por id (solo activos y vigentes: la vista y la RLS de anon lo garantizan). null si
 * no existe o no es público; si la base no responde, lanza (la ficha muestra su estado de error).
 */
export async function leerAvisoPublico(id: number): Promise<AvisoPublico | null> {
  const a = await fichaCacheada(id);
  // La caché puede guardar un aviso que venció después: se vuelve a mirar la fecha.
  if (a && a.vence_en && new Date(a.vence_en).getTime() <= Date.now()) return null;
  return a;
}

async function relacionadosSinCache(id: number, rubroSlug: string | null): Promise<FilaListado[]> {
  const db = cliente();
  const pedir = async (filtros: { [clave: string]: Json }) => {
    const { data, error } = await db.rpc("listar_avisos", { p_seccion: "empleos", p_filtros: filtros, p_limite: 5 });
    if (error) throw new ErrorLectura(`listar_avisos: ${error.code}`);
    return ((data ?? []) as unknown as FilaListado[]).filter((f) => f.id !== id);
  };
  const delRubro = rubroSlug ? await pedir({ rubro: [rubroSlug] }) : [];
  if (delRubro.length >= 4) return delRubro.slice(0, 4);
  const recientes = await pedir({});
  const ids = new Set(delRubro.map((f) => f.id));
  return [...delRubro, ...recientes.filter((f) => !ids.has(f.id))].slice(0, 4);
}

/** Hasta 4 avisos del mismo rubro (sin el actual); si faltan, los más recientes. */
const relacionadosCacheados = unstable_cache(relacionadosSinCache, ["relacionados-aviso"], {
  revalidate: SEGUNDOS_LISTADO,
  tags: [ETIQUETA_AVISOS],
});

/** Si fallan, la ficha se muestra igual, sin «Otros empleos». */
export async function leerRelacionados(id: number, rubroSlug: string | null): Promise<FilaListado[]> {
  try {
    return await relacionadosCacheados(id, rubroSlug);
  } catch (e) {
    console.error("listados: relacionados no disponibles", (e as Error).message);
    return [];
  }
}
