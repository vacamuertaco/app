import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import {
  crearClienteServidor,
  rolBackoffice,
  rolBackofficeSinMfa,
  type UsuarioServidor,
} from "@vm/db/next";
import { RUTA_DENEGADO, RUTA_INGRESAR } from "./rutas";
import { OPCIONES_SESION_BO, puedeEntrar } from "./roles";

export type EstadoAcceso =
  | { tipo: "sin_sesion" }
  | { tipo: "sin_rol"; usuario: UsuarioServidor }
  /**
   * Contraseña correcta y rol permitido, pero la sesión todavía no pasó la verificación en dos
   * pasos (aal1): falta confirmar el código (`tieneFactor`) o dar de alta la app de autenticación.
   * No da acceso a nada del BackOffice.
   */
  | { tipo: "mfa"; usuario: UsuarioServidor; tieneFactor: boolean }
  | { tipo: "error" }
  | { tipo: "ok"; usuario: UsuarioServidor; rol: string };

/**
 * Quién es y qué puede hacer quien hace la request, resuelto SIEMPRE en el servidor:
 * 1. `getUser()` valida el token contra Supabase Auth (nunca `getSession()`).
 * 2. `public.mi_rol_bo()` lee `privado.rol_bo` con el id de ese token y SOLO responde si la sesión
 *    es aal2 (pasó el código TOTP). Nunca user_metadata.
 * 3. Si no responde, `public.mi_rol_bo_sin_mfa()` distingue «falta el segundo factor» de «no tiene rol».
 * `cache` evita repetir las consultas dentro de una misma request.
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
  if (puedeEntrar(r.rol)) return { tipo: "ok", usuario, rol: r.rol as string };
  // Con rol pero sin permiso (otro rol, aal2): no hay nada más que averiguar.
  if (r.rol !== null) return { tipo: "sin_rol", usuario };

  const s = await rolBackofficeSinMfa(db);
  if (s.error) return { tipo: "error" };
  if (!puedeEntrar(s.rol)) return { tipo: "sin_rol", usuario };
  const { data: factores, error: errorFactores } = await db.auth.mfa.listFactors();
  if (errorFactores || !factores) return { tipo: "error" };
  return { tipo: "mfa", usuario, tieneFactor: factores.totp.length > 0 };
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
  // Sin sesión o con la verificación en dos pasos pendiente: al ingreso (que sabe qué paso sigue).
  redirect(RUTA_INGRESAR);
}
