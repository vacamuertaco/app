import "server-only";
import { cache } from "react";
import { crearClienteServidor } from "@vm/db/next";
import { OPCIONES_SESION_BO } from "../roles";
import { ESTADOS_AVISO, ESTADOS_REPORTE } from "./estados";

/*
 * Lecturas de BackOffice › Publicaciones y Reportes. Van con la sesión de la persona (nunca con la
 * clave de servicio): las funciones `bo_*` exigen adentro rol de SuperAdmin y verificación en dos
 * pasos, así que la base decide aunque falle el control de la app.
 */

export const FILAS_POR_PAGINA = 20;

export interface ConsultaListado {
  /** Vacío = todos. */
  estado: string;
  q: string;
  /** Id de la última (o la primera) fila de la página de la que se viene. */
  despues: number | null;
  antes: number | null;
}

export interface Pagina<F> {
  filas: F[];
  total: number;
  antes: number;
  siguiente: number | null;
  anterior: number | null;
}

/** El cursor de la URL: un id positivo. */
export function leerCursorId(v: string): number | null {
  if (!/^[1-9]\d{0,14}$/.test(v)) return null;
  return Number(v);
}

async function sesion() {
  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (!db) throw new Error("Falta la conexión con la base.");
  return db;
}

function paginar<F extends { id: number; total: number; antes: number }>(filas: F[]): Pagina<F> {
  const total = Number(filas[0]?.total ?? 0);
  const antes = Number(filas[0]?.antes ?? 0);
  return {
    filas,
    total,
    antes,
    siguiente: filas.length > 0 && antes + filas.length < total ? filas[filas.length - 1]!.id : null,
    anterior: filas.length > 0 && antes > 0 ? filas[0]!.id : null,
  };
}

const comunes = (c: ConsultaListado, estados: readonly string[]) => ({
  p_estado: estados.includes(c.estado) ? c.estado : undefined,
  p_q: c.q || undefined,
  p_cursor_id: c.antes ?? c.despues ?? undefined,
  p_sentido: c.antes !== null ? "antes" : "despues",
  p_limite: FILAS_POR_PAGINA,
});

export async function listarAvisos(c: ConsultaListado) {
  const { data, error } = await (await sesion()).rpc("bo_listar_avisos", comunes(c, ESTADOS_AVISO));
  if (error) throw new Error("No se pudieron leer las publicaciones.");
  return paginar(data ?? []);
}

export async function listarReportes(c: ConsultaListado & { motivo: string }) {
  const { data, error } = await (
    await sesion()
  ).rpc("bo_listar_reportes", { ...comunes(c, ESTADOS_REPORTE), p_motivo: c.motivo || undefined });
  if (error) throw new Error("No se pudieron leer los reportes.");
  return paginar(data ?? []);
}

/** El número del menú. Si falla, el menú se muestra sin número: no tira abajo todo el BackOffice. */
export const contarReportesAbiertos = cache(async (): Promise<number> => {
  try {
    const { data, error } = await (await sesion()).rpc("bo_contar_reportes_abiertos");
    if (error) {
      console.error("contarReportesAbiertos: la base rechazó el pedido", error.code);
      return 0;
    }
    return typeof data === "number" ? data : 0;
  } catch (e) {
    console.error("contarReportesAbiertos falló", e instanceof Error ? e.name : "error");
    return 0;
  }
});
