"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor, rolBackoffice } from "@vm/db/next";
import { esquemaIngresoBo, validar } from "@vm/validacion";
import { claveLimite, consumirTodos, ipCliente, reiniciarLimite } from "@/lib/limitador";
import { OPCIONES_SESION_BO, puedeEntrar } from "@/lib/roles";
import { RUTA_DENEGADO, destinoBo } from "@/lib/rutas";
import type { EstadoIngreso } from "./tipos";

function texto(fd: FormData, campo: string): string {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
}

/** Errores de red o del servidor de Auth (no dependen de si la cuenta existe). */
function esFallaDeServicio(error: { status?: number } | null): boolean {
  if (!error) return false;
  return !error.status || error.status >= 500;
}

/**
 * Ingreso al BackOffice con email y contraseña (Supabase Auth). No hay registro en esta app.
 * - Mensajes genéricos: nunca dicen si el email existe ni si la contraseña o el email fallaron.
 * - Límite de intentos por IP, por email y por IP + email (mismo mecanismo que apps/web).
 * - Con credenciales válidas pero sin rol de BackOffice, la sesión queda abierta solo para mostrar
 *   «acceso denegado» (con «Salir»): ninguna ruta del BackOffice la acepta.
 */
export async function ingresar(_: EstadoIngreso, fd: FormData): Promise<EstadoIngreso> {
  const destino = destinoBo(texto(fd, "next"));
  const entrada = { email: texto(fd, "email"), contrasena: texto(fd, "contrasena") };
  const v = validar(esquemaIngresoBo, entrada);
  if (!v.ok) return { estado: "inicial", errores: v.errores, email: entrada.email };
  const { email, contrasena } = v.datos;

  const ip = await ipCliente();
  const claveIpEmail = claveLimite(ip, email);
  const limite = await consumirTodos([
    ["bo_ingreso_ip", claveLimite(ip)],
    ["bo_ingreso_email", claveLimite(email)],
    ["bo_ingreso_ip_email", claveIpEmail],
  ]);
  if (!limite.permitido) return { estado: "inicial", error: "limite", email };

  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (!db) return { estado: "inicial", error: "servidor", email };
  const { data, error } = await db.auth.signInWithPassword({ email, password: contrasena });
  if (error || !data.user) {
    if (error?.status === 429) return { estado: "inicial", error: "limite", email };
    if (esFallaDeServicio(error)) {
      console.error("bo.ingresar", error?.code ?? error?.status);
      return { estado: "inicial", error: "servidor", email };
    }
    return { estado: "inicial", error: "credenciales", email };
  }

  const { rol, error: errorRol } = await rolBackoffice(db);
  if (errorRol) {
    await db.auth.signOut({ scope: "local" });
    console.error("bo.ingresar: no se pudo verificar el rol");
    return { estado: "inicial", error: "servidor", email };
  }
  if (!puedeEntrar(rol)) redirect(RUTA_DENEGADO);

  await reiniciarLimite("bo_ingreso_ip_email", claveIpEmail);
  return { estado: "exito", email, nombre: await primerNombre(db, data.user.id), destino };
}

/** Primer nombre de la persona (de su ficha de anunciante), solo para el saludo. */
async function primerNombre(db: NonNullable<Awaited<ReturnType<typeof crearClienteServidor>>>, id: string) {
  const { data } = await db.from("anunciante").select("nombre_visible").eq("id", id).maybeSingle();
  const nombre = data?.nombre_visible?.trim().split(/\s+/)[0];
  return nombre ? nombre : null;
}
