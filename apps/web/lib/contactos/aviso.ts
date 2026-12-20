import "server-only";
import { crearClientePublico } from "@vm/db";
import { medioDeSeccion, type MedioContacto } from "@vm/validacion";

/**
 * Lo que hace falta saber de un aviso para recibir un contacto. Se lee con el cliente anónimo sobre
 * `aviso_publico` (solo activos y vigentes; sin mail ni teléfono del anunciante: DA-25) y sin
 * caché: el estado tiene que ser el de este instante. La base vuelve a validarlo al guardar
 * (`contacto_crear`).
 */
export interface AvisoParaContacto {
  id: number;
  codigo: string;
  titulo: string;
  seccion: string;
  /** Empleos se postula; el resto consulta. */
  medio: MedioContacto;
  redireccion: boolean;
  pedirCv: boolean;
  preguntas: { id: number; texto: string }[];
}

export async function leerAvisoParaContacto(id: number): Promise<AvisoParaContacto | null> {
  if (!Number.isSafeInteger(id) || id <= 0) return null;
  const db = crearClientePublico();
  if (!db) throw new Error("Falta la configuración de Supabase.");
  const { data: aviso, error } = await db
    .from("aviso_publico")
    .select("id, codigo, titulo, seccion_id, redireccion_url, pedir_cv")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`aviso_publico: ${error.code}`);
  if (!aviso || aviso.id === null || aviso.seccion_id === null || aviso.codigo === null) return null;
  const [seccion, preguntas] = await Promise.all([
    db.from("seccion").select("slug").eq("id", aviso.seccion_id).maybeSingle(),
    db.from("aviso_pregunta").select("id, texto").eq("aviso_id", id).order("orden"),
  ]);
  if (seccion.error || !seccion.data || preguntas.error) throw new Error("No se pudo leer el aviso.");
  const slug = seccion.data.slug;
  return {
    id: aviso.id,
    codigo: aviso.codigo,
    titulo: aviso.titulo ?? "",
    seccion: slug,
    medio: medioDeSeccion(slug),
    redireccion: aviso.redireccion_url !== null,
    pedirCv: aviso.pedir_cv === true,
    preguntas: preguntas.data ?? [],
  };
}
