import "server-only";
import { unstable_cache } from "next/cache";
import { crearClientePublico } from "@vm/db";
import { VIGENCIA_SIMPLE } from "@vm/validacion";
import { ETIQUETA_CONFIGURACION } from "./etiqueta-configuracion";


/** Una hora: si el aviso del BackOffice no llega, el valor nuevo se ve igual a más tardar en 1 h. */
const SEGUNDOS = 3600;

const diasCacheados = unstable_cache(
  async (): Promise<number | null> => {
    const db = crearClientePublico();
    if (!db) return null;
    // `configuracion` es de lectura pública (RLS); el valor lo cambia solo el SuperAdmin.
    const { data, error } = await db.from("configuracion").select("simple_duracion_dias").maybeSingle();
    if (error || !data) return null;
    return data.simple_duracion_dias;
  },
  ["configuracion-simple-dias"],
  { revalidate: SEGUNDOS, tags: [ETIQUETA_CONFIGURACION] },
);

/**
 * Días que dura un aviso Simple (BackOffice › Configuración). Solo para mostrarlo: la fecha real
 * la calcula la base. Sin base (modo sin conexión o build) se muestra el valor por defecto.
 */
export async function leerDiasSimple(): Promise<number> {
  try {
    return (await diasCacheados()) ?? VIGENCIA_SIMPLE.porDefecto;
  } catch {
    return VIGENCIA_SIMPLE.porDefecto;
  }
}
