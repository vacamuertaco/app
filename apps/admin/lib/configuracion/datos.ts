import "server-only";
import { crearClienteServicio } from "@vm/db/admin";

/** Lo que muestra BackOffice › Configuración sobre la vigencia del aviso Simple. */
export interface VigenciaSimple {
  dias: number;
  minimo: number;
  maximo: number;
  porDefecto: number;
  /** Avisos Simple publicados (activos o pausados) que siguen esta duración. */
  simplesVigentes: number;
  ultimoCambio: { en: string; por: string; antes: number | null; despues: number | null } | null;
}

const entero = (v: unknown): number | null => (typeof v === "number" && Number.isInteger(v) ? v : null);

/**
 * Lee el valor y el último cambio auditado. La función SQL exige que `actorId` sea SuperAdmin
 * activo; acá no se confía en nada que venga del navegador (el actor sale de `exigirBackoffice()`).
 */
export async function leerVigenciaSimple(actorId: string): Promise<VigenciaSimple> {
  const { data, error } = await crearClienteServicio().rpc("bo_vigencia_simple", { p_actor: actorId });
  if (error) throw new Error(`bo_vigencia_simple: ${error.code ?? "error"}`);
  const o = (data ?? {}) as Record<string, unknown>;
  const dias = entero(o.dias);
  const minimo = entero(o.minimo);
  const maximo = entero(o.maximo);
  const porDefecto = entero(o.por_defecto);
  if (dias === null || minimo === null || maximo === null || porDefecto === null) {
    throw new Error("bo_vigencia_simple: respuesta inesperada");
  }
  const c = o.ultimo_cambio && typeof o.ultimo_cambio === "object" ? (o.ultimo_cambio as Record<string, unknown>) : null;
  return {
    dias,
    minimo,
    maximo,
    porDefecto,
    simplesVigentes: entero(o.simples_vigentes) ?? 0,
    ultimoCambio:
      c && typeof c.en === "string" && typeof c.por === "string"
        ? { en: c.en, por: c.por, antes: entero(c.antes), despues: entero(c.despues) }
        : null,
  };
}
