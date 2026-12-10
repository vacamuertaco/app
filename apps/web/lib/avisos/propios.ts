import "server-only";
import type { ClienteDb } from "@vm/db";
import { COLUMNAS_AVISO, type AvisoPropio } from "./formulario";

/**
 * Lecturas de los avisos del usuario, SIEMPRE con el cliente de su sesión. RLS ya limita a sus
 * filas; el filtro por `anunciante_id` se repite como segunda barrera (si una política cambiara,
 * esto no empezaría a mostrar avisos ajenos). El id del usuario sale de getUser() en el servidor,
 * nunca del cliente.
 */

export interface AvisoConPreguntas {
  aviso: AvisoPropio;
  preguntas: string[];
}

export async function leerAvisoPropio(
  db: ClienteDb,
  usuarioId: string,
  avisoId: number,
): Promise<AvisoConPreguntas | null> {
  if (!Number.isSafeInteger(avisoId) || avisoId < 1) return null;
  const { data: aviso, error } = await db
    .from("aviso")
    .select(COLUMNAS_AVISO)
    .eq("id", avisoId)
    .eq("anunciante_id", usuarioId)
    .maybeSingle();
  if (error || !aviso) return null;
  const { data: preguntas } = await db
    .from("aviso_pregunta")
    .select("texto, orden")
    .eq("aviso_id", avisoId)
    .order("orden");
  return { aviso: aviso as AvisoPropio, preguntas: (preguntas ?? []).map((p) => p.texto) };
}

export async function listarAvisosPropios(db: ClienteDb, usuarioId: string): Promise<AvisoPropio[] | null> {
  const { data, error } = await db
    .from("aviso")
    .select(COLUMNAS_AVISO)
    .eq("anunciante_id", usuarioId)
    .order("actualizado_en", { ascending: false })
    .limit(500);
  if (error) return null;
  return data as AvisoPropio[];
}

/**
 * Nombre que se publica como anunciante: el nombre comercial de «Mi empresa»; si todavía no lo
 * cargó, la razón social (empresa) o el nombre visible. Al cambiarlo en «Mi empresa», la base lo
 * copia a todos sus avisos (trigger empresa_nombre_a_avisos).
 */
export async function nombreDeLaCuenta(db: ClienteDb, usuarioId: string): Promise<string | null> {
  const [a, e] = await Promise.all([
    db.from("anunciante").select("nombre_visible, tipo, razon_social").eq("id", usuarioId).maybeSingle(),
    db.from("empresa").select("nombre").eq("anunciante_id", usuarioId).maybeSingle(),
  ]);
  if (e.data?.nombre) return e.data.nombre;
  const data = a.data;
  if (!data) return null;
  return (data.tipo === "empresa" && data.razon_social) || data.nombre_visible || null;
}

/** «Email para consultas» de «Mi empresa»: se completa solo en cada aviso nuevo (diseño MiEmpresa). */
export async function emailDeConsultas(db: ClienteDb, usuarioId: string): Promise<string | null> {
  const { data } = await db.from("anunciante").select("email_consultas").eq("id", usuarioId).maybeSingle();
  return data?.email_consultas ?? null;
}

/** id de la ruta (`/cuenta/publicar/[id]`): solo dígitos. */
export function idDeRuta(v: string | undefined | null): number | null {
  if (!v || !/^\d{1,12}$/.test(v)) return null;
  const n = Number(v);
  return n >= 1 ? n : null;
}
