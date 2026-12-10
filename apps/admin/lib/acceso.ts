import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { crearClienteServidor, rolBackoffice, type UsuarioServidor } from "@vm/db/next";
import { RUTA_DENEGADO, RUTA_INGRESAR } from "./rutas";
import { OPCIONES_SESION_BO, puedeEntrar } from "./roles";

export type EstadoAcceso =
  | { tipo: "sin_sesion" }
  | { tipo: "sin_rol"; usuario: UsuarioServidor }
  | { tipo: "error" }
  | { tipo: "ok"; usuario: UsuarioServidor; rol: string };

/**
 * Quién es y qué puede hacer quien hace la request, resuelto SIEMPRE en el servidor:
 * 1. `getUser()` valida el token contra Supabase Auth (nunca `getSession()`).
 * 2. `public.mi_rol_bo()` lee `privado.rol_bo` con el id de ese token. Nunca user_metadata.
 * `cache` evita repetir las dos consultas dentro de una misma request.
 */
export const resolverAcceso = cache(async (): Promise<EstadoAcceso> => {
  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (!db) return { tipo: "sin_sesion" };
  const { data, error } = await db.auth.getUser();
  if (error || !data.user) return { tipo: "sin_sesion" };
  const usuario: UsuarioServidor = {
    id: data.user.id,
    email: data.user.email ?? null,
    activado: Boolean(data.user.email_confirmed_at),
  };
  const r = await rolBackoffice(db);
  if (r.error) return { tipo: "error" };
  if (!puedeEntrar(r.rol)) return { tipo: "sin_rol", usuario };
  return { tipo: "ok", usuario, rol: r.rol as string };
});

/**
 * Para layouts, páginas y server actions del BackOffice: devuelve la persona autorizada o
 * redirige. Una action NO queda protegida por el layout (se invoca por su cuenta): cada una la llama.
 */
export async function exigirBackoffice(): Promise<{ usuario: UsuarioServidor; rol: string }> {
  const acceso = await resolverAcceso();
  if (acceso.tipo === "ok") return { usuario: acceso.usuario, rol: acceso.rol };
  if (acceso.tipo === "sin_rol") redirect(RUTA_DENEGADO);
  if (acceso.tipo === "error") throw new Error("No se pudo verificar el acceso al BackOffice.");
  redirect(RUTA_INGRESAR);
}
