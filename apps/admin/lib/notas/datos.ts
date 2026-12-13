import "server-only";
import { crearClienteServicio } from "@vm/db/admin";
import type { EstadoNota, DestacadaHome } from "@vm/validacion";
import { etiquetaTema, type Tema } from "./temas";

/** Notas por página del listado. */
export const NOTAS_POR_PAGINA = 20;

export interface FiltrosNotas {
  estado: "" | EstadoNota;
  /** Slug de la sección; vacío = todos. */
  tema: string;
  q: string;
  /** Cursor opaco de la página siguiente / anterior. */
  despues: string;
  antes: string;
}

export interface FilaNota {
  id: number;
  slug: string;
  titulo: string;
  estado: EstadoNota;
  /** Slug de la sección (el tema). */
  tema: string;
  destacada: boolean;
  orden: number | null;
  publicadaEn: string | null;
  creadoEn: string;
  actualizadoEn: string;
  fuente: string | null;
}

export interface PaginaNotas {
  filas: FilaNota[];
  /** Notas que cumplen los filtros (todas las páginas). */
  total: number;
  /** Cuántas hay antes de la primera de esta página (para «Mostrando 1–20»). */
  antes: number;
  /** Cursores para los botones; null si no hay más en ese sentido. */
  siguiente: string | null;
  anterior: string | null;
}

/** `2026-12-10T12:00:00.123456+00:00|42`: lo que devuelve la base, validado antes de usarlo. */
const RE_CURSOR = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?(?:Z|[+-]\d{2}:\d{2}))\|(\d{1,15})$/;

export function leerCursor(c: string): { actualizado: string; id: number } | null {
  const m = RE_CURSOR.exec(c);
  if (!m || !m[1] || !m[2]) return null;
  if (Number.isNaN(Date.parse(m[1]))) return null;
  return { actualizado: m[1], id: Number(m[2]) };
}

const cursorDe = (f: { actualizadoEn: string; id: number }): string => `${f.actualizadoEn}|${f.id}`;

/** Secciones activas con la etiqueta del BackOffice (Empleo, Vivienda…). */
export async function listarTemas(): Promise<Tema[]> {
  const { data, error } = await crearClienteServicio()
    .from("seccion")
    .select("id, slug, nombre, orden")
    .eq("activo", true)
    .order("orden", { ascending: true })
    .order("id", { ascending: true });
  if (error) throw new Error("No se pudieron leer los temas.");
  return (data ?? []).map((s) => ({ id: s.id, slug: s.slug, etiqueta: etiquetaTema(s.slug, s.nombre) }));
}

/** Una página del listado. Búsqueda, filtros y paginación por cursor se resuelven en la base. */
export async function listarNotas(actor: string, filtros: FiltrosNotas, temas: readonly Tema[]): Promise<PaginaNotas> {
  const tema = filtros.tema ? temas.find((t) => t.slug === filtros.tema) : undefined;
  const cursorAntes = filtros.antes ? leerCursor(filtros.antes) : null;
  const cursorDespues = filtros.despues ? leerCursor(filtros.despues) : null;
  const cursor = cursorAntes ?? cursorDespues;
  const sentido = cursorAntes ? "antes" : "despues";
  const { data, error } = await crearClienteServicio().rpc("bo_listar_notas", {
    p_actor: actor,
    // El tipo generado no admite null en los parámetros opcionales de la función.
    p_estado: (filtros.estado || null) as string,
    p_seccion_id: (tema?.id ?? null) as number,
    p_q: (filtros.q || null) as string,
    p_cursor_actualizado: (cursor?.actualizado ?? null) as string,
    p_cursor_id: (cursor?.id ?? null) as number,
    p_sentido: sentido,
    p_limite: NOTAS_POR_PAGINA,
  });
  if (error) throw new Error("No se pudieron leer las notas.");
  const porId = new Map(temas.map((t) => [t.id, t.slug]));
  const filas: FilaNota[] = (data ?? []).map((n) => ({
    id: Number(n.id),
    slug: n.slug,
    titulo: n.titulo,
    estado: n.estado === "publicada" ? "publicada" : "borrador",
    tema: porId.get(n.seccion_id) ?? "",
    destacada: n.destacada,
    orden: n.orden_home ?? null,
    publicadaEn: n.publicada_en ?? null,
    creadoEn: n.creado_en,
    actualizadoEn: n.actualizado_en,
    fuente: n.fuente_nombre ?? null,
  }));
  const total = Number(data?.[0]?.total ?? 0);
  const antes = Number(data?.[0]?.antes ?? 0);
  const primera = filas[0];
  const ultima = filas[filas.length - 1];
  return {
    filas,
    total,
    antes,
    siguiente: ultima && antes + filas.length < total ? cursorDe(ultima) : null,
    anterior: primera && antes > 0 ? cursorDe(primera) : null,
  };
}

/** Una nota completa para el editor. */
export interface NotaCompleta {
  id: number;
  slug: string;
  titulo: string;
  bajada: string | null;
  cuerpoHtml: string | null;
  tema: string;
  imagenUrl: string | null;
  imagenAlt: string | null;
  imagenCredito: string | null;
  imagenMeta: { nombre: string; ancho: number; alto: number; bytes: number } | null;
  fuente: string | null;
  fuenteUrl: string | null;
  estado: EstadoNota;
  destacada: boolean;
  orden: number | null;
  publicadaEn: string | null;
  primeraPublicacionEn: string | null;
}

const COLUMNAS_NOTA =
  "id, slug, titulo, bajada, cuerpo_html, imagen_url, imagen_alt, imagen_credito, imagen_meta, fuente_nombre, fuente_url, estado, destacada, orden_home, publicada_en, primera_publicacion_en, seccion:seccion_id(slug)" as const;

function metaImagen(v: unknown): NotaCompleta["imagenMeta"] {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, unknown>;
  if (typeof m.nombre !== "string" || typeof m.ancho !== "number" || typeof m.alto !== "number" || typeof m.bytes !== "number") {
    return null;
  }
  return { nombre: m.nombre, ancho: m.ancho, alto: m.alto, bytes: m.bytes };
}

/** null si no existe. Lanza si la base falla (la página muestra el estado de error). */
export async function leerNota(id: number): Promise<NotaCompleta | null> {
  const { data, error } = await crearClienteServicio().from("nota").select(COLUMNAS_NOTA).eq("id", id).maybeSingle();
  if (error) throw new Error("No se pudo leer la nota.");
  if (!data) return null;
  const seccion = Array.isArray(data.seccion) ? data.seccion[0] : data.seccion;
  return {
    id: Number(data.id),
    slug: data.slug,
    titulo: data.titulo,
    bajada: data.bajada,
    cuerpoHtml: data.cuerpo_html,
    tema: seccion?.slug ?? "",
    imagenUrl: data.imagen_url,
    imagenAlt: data.imagen_alt,
    imagenCredito: data.imagen_credito,
    imagenMeta: metaImagen(data.imagen_meta),
    fuente: data.fuente_nombre,
    fuenteUrl: data.fuente_url,
    estado: data.estado === "publicada" ? "publicada" : "borrador",
    destacada: data.destacada,
    orden: data.orden_home,
    publicadaEn: data.publicada_en,
    primeraPublicacionEn: data.primera_publicacion_en,
  };
}

/** Las destacadas de la Home (para avisar a quién corre el orden). */
export async function destacadasHome(): Promise<DestacadaHome[]> {
  const { data, error } = await crearClienteServicio()
    .from("nota")
    .select("id, titulo, orden_home")
    .eq("destacada", true)
    .not("orden_home", "is", null)
    .order("orden_home", { ascending: true });
  if (error) throw new Error("No se pudieron leer las destacadas.");
  return (data ?? []).map((n) => ({ id: Number(n.id), titulo: n.titulo, orden: Number(n.orden_home) }));
}
