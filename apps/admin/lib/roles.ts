import type { OpcionesSesion } from "@vm/db/next";

/**
 * Roles de `privado.rol_bo` que pueden entrar al BackOffice. Hoy solo el SuperAdmin (dos personas).
 * Sumar un rol es una decisión de producto: se agrega acá, no en la base.
 */
export const ROLES_CON_ACCESO: readonly string[] = ["superadmin"];

export function puedeEntrar(rol: string | null | undefined): boolean {
  return typeof rol === "string" && ROLES_CON_ACCESO.includes(rol);
}

/** Cookies de sesión del BackOffice: vencen a las 12 horas (la sesión se pide de nuevo cada día). */
export const OPCIONES_SESION_BO: OpcionesSesion = { maxAge: 12 * 60 * 60 };
