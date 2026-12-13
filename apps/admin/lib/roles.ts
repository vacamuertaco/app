import type { OpcionesSesion } from "@vm/db/next";

/**
 * Roles de `privado.rol_bo` que pueden entrar al BackOffice. Hoy solo el SuperAdmin (dos personas).
 * Sumar un rol es una decisión de producto: se agrega acá, no en la base.
 */
export const ROLES_CON_ACCESO: readonly string[] = ["superadmin"];

export function puedeEntrar(rol: string | null | undefined): boolean {
  return typeof rol === "string" && ROLES_CON_ACCESO.includes(rol);
}

/**
 * Inactividad máxima de la sesión del BackOffice: 8 horas (PRD §10: «expiración de sesión (8 h
 * inactividad)»). La controla el proxy con la cookie de actividad (`lib/actividad.ts`); las cookies
 * de sesión de Supabase duran lo mismo, y cada request las renueva cuando se refresca el token.
 */
export const INACTIVIDAD_SEGUNDOS = 8 * 60 * 60;
export const OPCIONES_SESION_BO: OpcionesSesion = { maxAge: INACTIVIDAD_SEGUNDOS };

/** Cómo se nombra cada rol en el menú del BackOffice (BONotas: «SuperAdmin»). */
const ETIQUETA_ROL: Record<string, string> = { superadmin: "SuperAdmin" };

export function etiquetaRol(rol: string): string {
  return ETIQUETA_ROL[rol] ?? rol;
}
