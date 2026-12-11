"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor, rolBackofficeSinMfa } from "@vm/db/next";
import { esquemaCodigoBo, esquemaIngresoBo, validar } from "@vm/validacion";
import { COOKIE_ACTIVIDAD, opcionesCookieActividad, valorActividad } from "@/lib/actividad";
import { resolverAcceso } from "@/lib/acceso";
import { claveLimite, consumirLimite, consumirTodos, intentosRestantes, ipCliente, reiniciarLimite } from "@/lib/limitador";
import { factorVerificado, iniciarAlta, verificarCodigo } from "@/lib/mfa";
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
 * Ingreso al BackOffice (BOLogin). No hay registro en esta app. Una sola action con tres pasos
 * (campo oculto `paso`); cada uno vuelve a comprobar todo en el servidor:
 *
 * 1. `credenciales`: email y contraseña con Supabase Auth. Mensajes genéricos (nunca dicen si el
 *    email existe), límite de intentos por IP, por email y por IP + email, y «Te quedan N
 *    intentos…». Con la contraseña bien y rol de BackOffice sigue el código (o el alta del segundo
 *    factor la primera vez). Sin rol: «acceso denegado». Hasta confirmar el código la sesión es
 *    aal1 y ninguna ruta del BackOffice la acepta.
 * 2. `verificacion`: código de 6 dígitos de la app de autenticación (TOTP). Con éxito la sesión
 *    pasa a aal2, el nivel que exige `public.mi_rol_bo()`.
 * 3. `alta`: la primera vez, escanear el QR y confirmar con un código.
 */
export async function ingresar(previo: EstadoIngreso, fd: FormData): Promise<EstadoIngreso> {
  const destino = destinoBo(texto(fd, "next"));
  const paso = texto(fd, "paso");
  if (paso === "verificacion" || paso === "alta") return confirmarCodigo(paso, previo, fd, destino);
  return credenciales(fd, destino);
}

async function credenciales(fd: FormData, destino: string): Promise<EstadoIngreso> {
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
    // «Te quedan N intentos»: sale del contador de IP + email, igual exista o no la cuenta.
    const restantes = await intentosRestantes("bo_ingreso_ip_email", claveIpEmail);
    if (restantes === 0) return { estado: "inicial", error: "limite", email };
    return { estado: "inicial", error: "credenciales", email, restantes: restantes ?? undefined };
  }

  // La sesión recién abierta ya cuenta como actividad.
  (await cookies()).set(COOKIE_ACTIVIDAD, valorActividad(), opcionesCookieActividad());

  const { rol, error: errorRol } = await rolBackofficeSinMfa(db);
  if (errorRol) {
    await db.auth.signOut({ scope: "local" });
    console.error("bo.ingresar: no se pudo verificar el rol");
    return { estado: "inicial", error: "servidor", email };
  }
  if (!puedeEntrar(rol)) redirect(RUTA_DENEGADO);

  const factor = await factorVerificado(db);
  if (factor.error) {
    await db.auth.signOut({ scope: "local" });
    return { estado: "inicial", error: "servidor", email };
  }
  if (factor.id) return { estado: "verificacion", email, destino };
  const alta = await iniciarAlta(db, data.user.email ?? null);
  if (!alta) {
    await db.auth.signOut({ scope: "local" });
    return { estado: "inicial", error: "servidor", email };
  }
  return { estado: "alta", email, destino, alta };
}

async function confirmarCodigo(
  paso: "verificacion" | "alta",
  previo: EstadoIngreso,
  fd: FormData,
  destino: string,
): Promise<EstadoIngreso> {
  // Cada paso conserva lo que el anterior dejó para volver a mostrarse si algo falla.
  const sigue = (extra: Partial<EstadoIngreso>): EstadoIngreso => ({
    estado: paso,
    destino,
    email: previo.email,
    ...(paso === "alta" ? { alta: previo.alta } : {}),
    ...extra,
  });

  const acceso = await resolverAcceso();
  // La sesión se perdió (vencida, otra pestaña): se vuelve a pedir la contraseña.
  if (acceso.tipo === "sin_sesion") return { estado: "inicial", destino };
  if (acceso.tipo === "sin_rol") redirect(RUTA_DENEGADO);
  if (acceso.tipo === "error") return sigue({ error: "servidor" });
  if (acceso.tipo === "ok") return exito(paso, destino);

  const v = validar(esquemaCodigoBo, { codigo: texto(fd, "codigo") });
  if (!v.ok) return sigue({ errores: v.errores });

  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (!db) return sigue({ error: "servidor" });

  // El segundo factor solo tiene 1.000.000 de combinaciones: se limita por persona.
  const claveUsuario = claveLimite(acceso.usuario.id);
  const limite = await consumirLimite("bo_codigo_usuario", claveUsuario);
  if (!limite.permitido) return sigue({ error: "limite" });

  let factorId: string | null;
  if (paso === "verificacion") {
    if (!acceso.tieneFactor) return { estado: "inicial", destino };
    const f = await factorVerificado(db);
    if (f.error) return sigue({ error: "servidor" });
    factorId = f.id;
  } else {
    // Alta: solo mientras no haya un factor verificado. Que el factor sea de esta persona lo comprueba
    // Auth al verificarlo (con el de otra responde que no existe y se muestra como error del servidor).
    const pedido = texto(fd, "factorId");
    if (acceso.tieneFactor || !pedido) return sigue({ error: "servidor" });
    factorId = pedido;
  }
  if (!factorId) return sigue({ error: "servidor" });

  const r = await verificarCodigo(db, factorId, v.datos.codigo);
  if (r === "limite") return sigue({ error: "limite" });
  if (r === "servidor") return sigue({ error: "servidor" });
  if (r === "incorrecto") return sigue({ error: "codigo" });

  // Entró: los contadores arrancan de cero.
  const ip = await ipCliente();
  if (previo.email) await reiniciarLimite("bo_ingreso_ip_email", claveLimite(ip, previo.email));
  await reiniciarLimite("bo_codigo_usuario", claveUsuario);
  return exito(paso, destino, await primerNombre(db, acceso.usuario.id));
}

function exito(desde: "verificacion" | "alta", destino: string, nombre: string | null = null): EstadoIngreso {
  return { estado: "exito", destino, nombre, desde };
}

/** Primer nombre de la persona (de su ficha de anunciante), solo para el saludo. */
async function primerNombre(db: NonNullable<Awaited<ReturnType<typeof crearClienteServidor>>>, id: string) {
  const { data } = await db.from("anunciante").select("nombre_visible").eq("id", id).maybeSingle();
  const nombre = data?.nombre_visible?.trim().split(/\s+/)[0];
  return nombre ? nombre : null;
}
