"use server";

import { revalidatePath } from "next/cache";
import { crearClienteServicio } from "@vm/db/admin";
import { msg, validarVigenciaSimple } from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { revalidarSitio } from "@/lib/notas/revalidar";
import type { ResultadoGuardarVigencia, ResultadoVistaPreviaVigencia } from "./tipos";

/*
 * Server actions de BackOffice › Configuración. Una action se invoca por su cuenta (no la protege el
 * layout): las dos empiezan con exigirBackoffice() (sesión + rol + aal2). El valor se valida de nuevo
 * acá y la base lo valida otra vez (restricción CHECK y la función SQL, que además exige SuperAdmin,
 * hace el cambio, el recálculo y la auditoría en una sola transacción; sin IP ni user agent).
 */

const URL_CONFIGURACION = "/bo/configuracion";

function codigoDe(error: { message?: string; code?: string } | null): string {
  const m = /config_[a-z_]+/.exec(error?.message ?? "");
  return m ? m[0] : (error?.code ?? "");
}

function efecto(v: unknown): { dias: number; recalculados: number; pasanAVencer: number } | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const n = (x: unknown) => (typeof x === "number" && Number.isInteger(x) && x >= 0 ? x : null);
  const dias = n(o.dias);
  const recalculados = n(o.recalculados);
  const pasan = n(o.pasan_a_vencer);
  return dias === null || recalculados === null || pasan === null ? null : { dias, recalculados, pasanAVencer: pasan };
}

/** Cuántos Simple cambiarían de fecha y cuántos pasarían a vencido con `dias`. No escribe nada. */
export async function vistaPreviaVigencia(dias: unknown): Promise<ResultadoVistaPreviaVigencia> {
  const { usuario } = await exigirBackoffice();
  const v = validarVigenciaSimple(dias);
  if (!v.ok) return { tipo: "validacion", mensaje: v.mensaje };
  try {
    const { data, error } = await crearClienteServicio().rpc("bo_vista_previa_vigencia_simple", {
      p_actor: usuario.id,
      p_dias: v.dias,
    });
    const e = efecto(data);
    if (error || !e) {
      console.error("vistaPreviaVigencia: la base rechazó el pedido", codigoDe(error));
      return { tipo: "servidor" };
    }
    return { tipo: "ok", ...e };
  } catch (err) {
    console.error("vistaPreviaVigencia falló", err instanceof Error ? err.name : "error");
    return { tipo: "servidor" };
  }
}

/** Cambia la vigencia del Simple, recalcula los ya publicados y deja la auditoría. */
export async function guardarVigencia(dias: unknown): Promise<ResultadoGuardarVigencia> {
  const { usuario } = await exigirBackoffice();
  const v = validarVigenciaSimple(dias);
  if (!v.ok) return { tipo: "validacion", mensaje: v.mensaje };
  try {
    const { data, error } = await crearClienteServicio().rpc("bo_cambiar_vigencia_simple", {
      p_actor: usuario.id,
      p_dias: v.dias,
    });
    if (error) {
      const codigo = codigoDe(error);
      if (codigo === "config_fuera_de_rango") return { tipo: "validacion", mensaje: msg("configVigenciaRango") };
      // Sin permiso en la base = alguien con sesión pero sin rol de SuperAdmin: no revelamos más.
      if (codigo === "config_sin_permiso" || error.code === "42501") return { tipo: "validacion", mensaje: msg("configSinPermiso") };
      console.error("guardarVigencia: la base rechazó el cambio", codigo);
      return { tipo: "servidor" };
    }
    const e = efecto(data);
    const antes = typeof (data as Record<string, unknown> | null)?.antes === "number" ? ((data as Record<string, number>).antes as number) : null;
    const cambio = (data as Record<string, unknown> | null)?.cambio === true;
    if (!e || antes === null) {
      console.error("guardarVigencia: respuesta inesperada");
      return { tipo: "servidor" };
    }
    revalidatePath(URL_CONFIGURACION);
    // El sitio público muestra los días del Simple (Mis avisos, Publicar, Cómo funciona): se le
    // avisa que los vuelva a leer. Si el aviso no llega, los toma solo en menos de una hora.
    if (cambio) await revalidarSitio();
    return { tipo: "ok", antes, cambio, ...e };
  } catch (err) {
    console.error("guardarVigencia falló", err instanceof Error ? err.name : "error");
    return { tipo: "servidor" };
  }
}
