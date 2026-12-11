import { firmar, verificar } from "./firma";
import { INACTIVIDAD_SEGUNDOS } from "./roles";

/**
 * Inactividad de la sesión del BackOffice (PRD: 8 h). Una cookie firmada con la hora de la última
 * actividad: el proxy la renueva (como mucho una vez por minuto) en cada request con sesión, y si
 * falta o venció, cierra la sesión. Firmada para que no se pueda alargar a mano. Se pone al
 * ingresar y al volver del link de recuperación (que también abre una sesión).
 */
export const COOKIE_ACTIVIDAD = "vm_bo_act";
const PROPOSITO = "actividad-bo";
/** No se reescribe la cookie en cada request: alcanza con renovarla cada minuto. */
export const RENOVAR_CADA_SEGUNDOS = 60;

export function valorActividad(ahoraMs: number = Date.now()): string {
  return firmar(PROPOSITO, { t: Math.floor(ahoraMs / 1000) }, INACTIVIDAD_SEGUNDOS);
}

export type LecturaActividad = { vigente: false } | { vigente: true; renovar: boolean };

export function leerActividad(valor: string | undefined, ahoraMs: number = Date.now()): LecturaActividad {
  const datos = verificar<{ t?: unknown }>(PROPOSITO, valor);
  if (!datos || typeof datos.t !== "number") return { vigente: false };
  const ahora = Math.floor(ahoraMs / 1000);
  if (ahora - datos.t > INACTIVIDAD_SEGUNDOS) return { vigente: false };
  return { vigente: true, renovar: ahora - datos.t >= RENOVAR_CADA_SEGUNDOS };
}

export const opcionesCookieActividad = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: INACTIVIDAD_SEGUNDOS,
});
