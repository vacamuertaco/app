"use server";

import { revalidatePath } from "next/cache";
import { crearClienteServidor } from "@vm/db/next";
import { esAccionModeracion, msg, validarMotivoModeracion } from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { OPCIONES_SESION_BO } from "@/lib/roles";
import { revalidarSitio } from "@/lib/notas/revalidar";
import type { ResultadoModeracion } from "./tipos";

/*
 * Moderación de avisos y reportes (T76). Las actions empiezan con exigirBackoffice() (sesión + rol +
 * aal2) y llaman a la base con la sesión de la persona: la función SQL vuelve a exigir SuperAdmin con
 * verificación en dos pasos, valida el estado y el motivo, y escribe la auditoría en la misma
 * transacción. Sin IP, user agent ni datos de quien denunció en los registros.
 */

const esId = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v > 0;

/** Lo que rechaza la base, en palabras. Lo que no está acá es una falla (se puede reintentar). */
const RECHAZOS = {
  moderacion_sin_permiso: "modSinPermiso",
  moderacion_estado: "modCambio",
  aviso_no_existe: "modCambio",
  reporte_no_existe: "modCambio",
  aviso_vigencia_terminada: "modVigencia",
  aviso_requiere_pago: "modRequierePago",
  aviso_incompleto: "modIncompleto",
} as const;

function traducir(donde: string, error: { message?: string; code?: string }): ResultadoModeracion {
  const codigo = /(?:moderacion|aviso|reporte)_[a-z_]+/.exec(error.message ?? "")?.[0] ?? "";
  if (codigo === "moderacion_motivo") return { tipo: "motivo", mensaje: msg("modMotivo") };
  if (codigo === "moderacion_motivo_datos") return { tipo: "motivo", mensaje: msg("modMotivoDatos") };
  if (codigo in RECHAZOS) return { tipo: "rechazo", mensaje: msg(RECHAZOS[codigo as keyof typeof RECHAZOS]) };
  console.error(`${donde}: la base rechazó el pedido`, codigo || error.code);
  return { tipo: "servidor" };
}

function refrescar(): void {
  revalidatePath("/bo/publicaciones");
  revalidatePath("/bo/reportes");
}

/**
 * Pausa, reactiva o elimina (borrado lógico) un aviso. `reporteId`: el reporte desde el que se decidió.
 * Después le avisa al sitio público para que el cambio se vea enseguida.
 */
export async function moderarAviso(avisoId: unknown, accion: unknown, motivo: unknown, reporteId?: unknown): Promise<ResultadoModeracion> {
  await exigirBackoffice();
  if (!esId(avisoId) || !esAccionModeracion(accion) || (reporteId !== undefined && !esId(reporteId))) {
    return { tipo: "rechazo", mensaje: msg("modCambio") };
  }
  const m = validarMotivoModeracion(motivo);
  if (!m.ok) return { tipo: "motivo", mensaje: m.mensaje };
  try {
    const db = await crearClienteServidor(OPCIONES_SESION_BO);
    if (!db) return { tipo: "servidor" };
    const { data, error } = await db.rpc("bo_moderar_aviso", {
      p_aviso_id: avisoId,
      p_accion: accion,
      p_motivo: m.motivo,
      p_reporte_id: reporteId,
    });
    if (error) return traducir("moderarAviso", error);
    const estado = (data as Record<string, unknown> | null)?.estado;
    const sitio = await revalidarSitio();
    refrescar();
    return { tipo: "ok", avisoEstado: typeof estado === "string" ? estado : "", sitio };
  } catch (e) {
    console.error("moderarAviso falló", e instanceof Error ? e.name : "error");
    return { tipo: "servidor" };
  }
}

/** Descarta un reporte abierto. El aviso no cambia. */
export async function descartarReporte(reporteId: unknown): Promise<ResultadoModeracion> {
  await exigirBackoffice();
  if (!esId(reporteId)) return { tipo: "rechazo", mensaje: msg("modReporteCerrado") };
  try {
    const db = await crearClienteServidor(OPCIONES_SESION_BO);
    if (!db) return { tipo: "servidor" };
    const { data, error } = await db.rpc("bo_descartar_reporte", { p_reporte_id: reporteId });
    if (error) {
      const r = traducir("descartarReporte", error);
      return r.tipo === "rechazo" && error.code !== "42501" ? { tipo: "rechazo", mensaje: msg("modReporteCerrado") } : r;
    }
    refrescar();
    const estado = (data as Record<string, unknown> | null)?.aviso_estado;
    return { tipo: "ok", avisoEstado: typeof estado === "string" ? estado : "", sitio: true };
  } catch (e) {
    console.error("descartarReporte falló", e instanceof Error ? e.name : "error");
    return { tipo: "servidor" };
  }
}
