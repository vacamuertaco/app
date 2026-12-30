import "server-only";
import type { ClienteDb } from "@vm/db";
import {
  POR_PAGINA_INTERESADOS,
  codificarCursor,
  esEstadoInteresado,
  type CursorInteresados,
  type EstadoInteresado,
  type FiltrosInteresados,
} from "./interesados-filtros";

/**
 * Lectura de la bandeja de Interesados (T63). Todo se consulta **con la sesión de la persona** (cliente
 * del navegador con cookies, nunca el de servicio): la vista `interesado` y las funciones corren con la
 * RLS de quien llama, así que un anunciante solo puede traer lo suyo aunque se le pase el id de otro.
 */

export interface Interesado {
  id: number;
  avisoId: number;
  avisoCodigo: string;
  avisoTitulo: string;
  seccionId: number;
  medio: "formulario" | "postulacion";
  nombre: string;
  email: string;
  telefono: string | null;
  mensaje: string | null;
  estado: EstadoInteresado;
  tieneCv: boolean;
  cvNombre: string | null;
  cvBytes: number | null;
  /** Tal como lo devuelve la base (con microsegundos): sirve para el cursor y para formatear la fecha. */
  creadoEn: string;
}

export interface RespuestaInteresado {
  pregunta: string;
  respuesta: boolean;
}

export interface PaginaInteresados {
  filas: Interesado[];
  /** Total con los mismos filtros (sin cursor). */
  total: number;
  /** Cursor de la página que sigue, o null si ya no hay más. */
  siguiente: string | null;
}

interface FilaVista {
  id: number | null;
  aviso_id: number | null;
  aviso_codigo: string | null;
  aviso_titulo: string | null;
  seccion_id: number | null;
  medio: string | null;
  nombre: string | null;
  email: string | null;
  telefono: string | null;
  mensaje: string | null;
  estado: string | null;
  tiene_cv: boolean | null;
  cv_nombre: string | null;
  cv_bytes: number | null;
  creado_en: string | null;
}

/** Una fila de la vista a su forma de la app; null si le falta algo imprescindible (no debería pasar). */
export function aInteresado(f: FilaVista): Interesado | null {
  if (
    f.id === null ||
    f.aviso_id === null ||
    f.seccion_id === null ||
    f.nombre === null ||
    f.email === null ||
    f.creado_en === null ||
    !esEstadoInteresado(f.estado) ||
    (f.medio !== "formulario" && f.medio !== "postulacion")
  )
    return null;
  return {
    id: f.id,
    avisoId: f.aviso_id,
    avisoCodigo: f.aviso_codigo ?? "",
    avisoTitulo: f.aviso_titulo ?? "",
    seccionId: f.seccion_id,
    medio: f.medio,
    nombre: f.nombre,
    email: f.email,
    telefono: f.telefono,
    mensaje: f.mensaje,
    estado: f.estado,
    tieneCv: f.tiene_cv === true,
    cvNombre: f.cv_nombre,
    cvBytes: f.cv_bytes,
    creadoEn: f.creado_en,
  };
}

const COLUMNAS =
  "id, aviso_id, aviso_codigo, aviso_titulo, seccion_id, medio, nombre, email, telefono, mensaje, estado, tiene_cv, cv_nombre, cv_bytes, creado_en";

/**
 * Una página de la bandeja, los más nuevos primero. Pide uno de más para saber si hay otra página sin
 * contar de nuevo. `null` si la base falla (la pantalla muestra «No pudimos cargar tus interesados»).
 */
export async function listarInteresados(
  db: ClienteDb,
  filtros: FiltrosInteresados,
  seccionId: number | undefined,
  cursor: CursorInteresados | undefined,
): Promise<PaginaInteresados | null> {
  const comunes = {
    p_seccion: seccionId ?? null,
    p_aviso: filtros.aviso ?? null,
    p_estado: filtros.estado ?? null,
    p_q: filtros.q ?? null,
  };
  const [pagina, total] = await Promise.all([
    db.rpc("interesados_buscar", {
      ...comunes,
      p_cursor_creado: cursor?.creado ?? null,
      p_cursor_id: cursor?.id ?? null,
      p_limite: POR_PAGINA_INTERESADOS + 1,
    }),
    db.rpc("interesados_contar", comunes),
  ]);
  if (pagina.error || total.error) return null;
  const todas = (pagina.data ?? []).map(aInteresado).filter((x): x is Interesado => x !== null);
  const hayMas = todas.length > POR_PAGINA_INTERESADOS;
  const filas = hayMas ? todas.slice(0, POR_PAGINA_INTERESADOS) : todas;
  const ultima = filas[filas.length - 1];
  return {
    filas,
    total: Number(total.data ?? 0),
    siguiente: hayMas && ultima ? codificarCursor({ creado: ultima.creadoEn, id: ultima.id }) : null,
  };
}

/** Cantidad de interesados nuevos (contador del menú y del Panel). 0 si la base falla: no rompe la página. */
export async function contarNuevos(db: ClienteDb): Promise<number> {
  const { count, error } = await db.from("interesado").select("id", { count: "exact", head: true }).eq("estado", "nuevo");
  return error ? 0 : (count ?? 0);
}

/** Los últimos contactos recibidos (bloque «Últimos interesados» del Panel). */
export async function ultimosInteresados(db: ClienteDb, cantidad = 4): Promise<Interesado[]> {
  const { data, error } = await db
    .from("interesado")
    .select(COLUMNAS)
    .order("creado_en", { ascending: false })
    .order("id", { ascending: false })
    .limit(cantidad);
  if (error) return [];
  return (data ?? []).map(aInteresado).filter((x): x is Interesado => x !== null);
}

/** Un interesado y sus respuestas a las preguntas del aviso; null si no existe o no es de esta persona. */
export async function detalleInteresado(
  db: ClienteDb,
  id: number,
): Promise<{ interesado: Interesado; respuestas: RespuestaInteresado[] } | null> {
  const { data, error } = await db.from("interesado").select(COLUMNAS).eq("id", id).maybeSingle();
  if (error || !data) return null;
  const interesado = aInteresado(data);
  if (!interesado) return null;
  const { data: filas } = await db
    .from("contacto_respuesta")
    .select("orden, pregunta, respuesta")
    .eq("contacto_id", id)
    .order("orden");
  return { interesado, respuestas: (filas ?? []).map((r) => ({ pregunta: r.pregunta, respuesta: r.respuesta })) };
}
