import "server-only";
import { unstable_cache } from "next/cache";
import { crearClientePublico } from "@vm/db";
import { conteoPorCategoria, type ConteoPorCategoria } from "@vm/db/catalogo";
import { ETIQUETA_AVISOS, sumarLogos, type FilaListado } from "./listados/datos";

/**
 * Datos de la Home (Main.dc.html): conteo de avisos públicos por sección y los últimos Empleos.
 * Cliente anónimo sobre `aviso_publico` (security invoker), caché de datos con la etiqueta de los
 * avisos: publicar, pausar, editar y eliminar la invalidan al instante.
 */

const SEGUNDOS_INICIO = 120;
/** Tarjetas de «Oportunidades laborales destacadas» (una fila de 4 en escritorio). */
export const EMPLEOS_INICIO = 4;

class ErrorLectura extends Error {}

function cliente() {
  const db = crearClientePublico();
  if (!db) throw new ErrorLectura("Falta la configuración de Supabase.");
  return db;
}

const conteoCacheado = unstable_cache(
  async (): Promise<ConteoPorCategoria> => {
    const { data, error } = await cliente().rpc("contar_avisos_publicos");
    if (error) throw new ErrorLectura(`contar_avisos_publicos: ${error.code}`);
    return conteoPorCategoria(data ?? []);
  },
  ["inicio-conteo"],
  { revalidate: SEGUNDOS_INICIO, tags: [ETIQUETA_AVISOS] },
);

/** Avisos públicos por sección; null si la base no responde (la Home no inventa un número). */
export async function leerConteoInicio(): Promise<ConteoPorCategoria | null> {
  try {
    return await conteoCacheado();
  } catch (e) {
    console.error("inicio: conteo no disponible", (e as Error).message);
    return null;
  }
}

const empleosCacheados = unstable_cache(
  async (): Promise<FilaListado[]> => {
    const db = cliente();
    const { data, error } = await db.rpc("listar_avisos", {
      p_seccion: "empleos",
      p_filtros: {},
      p_orden: "recientes",
      p_limite: EMPLEOS_INICIO,
    });
    if (error) throw new ErrorLectura(`listar_avisos: ${error.code}`);
    return sumarLogos(db, (data ?? []) as unknown as FilaListado[]);
  },
  ["inicio-empleos"],
  { revalidate: SEGUNDOS_INICIO, tags: [ETIQUETA_AVISOS] },
);

/** Los últimos Empleos publicados; [] si no hay o si la base no responde (sin bloque). */
export async function leerEmpleosInicio(): Promise<FilaListado[]> {
  try {
    return await empleosCacheados();
  } catch (e) {
    console.error("inicio: empleos no disponibles", (e as Error).message);
    return [];
  }
}
