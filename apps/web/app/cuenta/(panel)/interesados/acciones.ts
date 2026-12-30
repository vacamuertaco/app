"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { msg } from "@vm/validacion";
import {
  decodificarCursor,
  enteroPositivo,
  esEstadoInteresado,
  leerFiltros,
  type EstadoInteresado,
} from "@/lib/contactos/interesados-filtros";
import { detalleInteresado, listarInteresados } from "@/lib/contactos/interesados";
import { aDetalle, aFila, type DetalleDto, type FilaDto } from "@/lib/contactos/interesados-vista";

/*
 * Cambio de estado de un interesado (nuevo / respondido / archivado). El navegador manda solo el id y el
 * estado que quiere: quién es lo saca el servidor de getUser() y **la base vuelve a decidir** si el contacto es de
 * un aviso suyo (`contacto_cambiar_estado`, SECURITY DEFINER). Si no lo es, o no existe, devuelve null y
 * acá no se distingue un caso del otro.
 */

export interface ResultadoEstado {
  ok: boolean;
  /** Estado que quedó guardado (solo si ok). */
  estado?: EstadoInteresado;
  /** Texto del error (solo si no ok). */
  error?: string;
}

export async function cambiarEstadoInteresado(id: number, estado: string): Promise<ResultadoEstado> {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/cuenta/ingresar?next=/cuenta/interesados");
  const contacto = enteroPositivo(String(id));
  if (!contacto || !esEstadoInteresado(estado)) return { ok: false, error: msg("errorServidor") };
  const db = await crearClienteServidor();
  if (!db) return { ok: false, error: msg("errorServidor") };
  const { data, error } = await db.rpc("contacto_cambiar_estado", { p_contacto_id: contacto, p_estado: estado });
  if (error || !esEstadoInteresado(data)) return { ok: false, error: msg("errorServidor") };
  return { ok: true, estado: data };
}

/* ------------------------------------------------------------------ leer más y abrir un interesado */

/** Siempre con la sesión de quien llama y con la RLS de la base: lo que no es suyo no vuelve. */
async function sesion() {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/cuenta/ingresar?next=/cuenta/interesados");
  return crearClienteServidor();
}

export interface PaginaDto {
  filas: FilaDto[];
  total: number;
  siguiente: string | null;
}

/**
 * «Ver más»: la página que sigue al cursor, con los mismos filtros. Los filtros y el cursor vienen del navegador, así que
 * se vuelven a leer con las mismas reglas que la URL (lo inválido se ignora).
 */
export async function masInteresados(filtros: Record<string, string>, cursor: string): Promise<PaginaDto | null> {
  const db = await sesion();
  if (!db) return null;
  const f = leerFiltros(filtros);
  const c = decodificarCursor(cursor);
  if (!c) return null;
  let seccionId: number | undefined;
  if (f.categoria) {
    const { data } = await db.from("seccion").select("id").eq("slug", f.categoria).maybeSingle();
    if (!data) return { filas: [], total: 0, siguiente: null };
    seccionId = data.id;
  }
  const pagina = await listarInteresados(db, f, seccionId, c);
  if (!pagina) return null;
  const ahora = new Date();
  return { filas: pagina.filas.map((i) => aFila(i, ahora)), total: pagina.total, siguiente: pagina.siguiente };
}

/** El panel de detalle de un interesado (null si no existe o no es suyo: no se distingue). */
export async function abrirInteresado(id: number): Promise<DetalleDto | null> {
  const db = await sesion();
  const n = enteroPositivo(String(id));
  if (!db || !n) return null;
  const d = await detalleInteresado(db, n);
  return d ? aDetalle(d.interesado, d.respuestas, new Date()) : null;
}
