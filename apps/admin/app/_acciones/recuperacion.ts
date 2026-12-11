"use server";

import { crearClienteServidor } from "@vm/db/next";
import { crearClienteServicio } from "@vm/db/admin";
import { esquemaCodigoBo, esquemaNuevaContrasena, esquemaRecuperar, msg, validar } from "@vm/validacion";
import { resolverAcceso } from "@/lib/acceso";
import { borrarRecuperacion, leerRecuperacion } from "@/lib/cookies";
import { claveLimite, consumirLimite, consumirTodos, ipCliente } from "@/lib/limitador";
import { urlRetorno } from "@/lib/origen";
import { factorVerificado, verificarCodigo } from "@/lib/mfa";
import { OPCIONES_SESION_BO } from "@/lib/roles";
import type { EstadoContrasena, EstadoRecuperar } from "./tipos";

const ESPERA_REENVIO_SEGUNDOS = 60;
/** Tiempo mínimo de respuesta del pedido: igual con o sin cuenta, para que no se note la diferencia. */
const RESPUESTA_MINIMA_MS = 900;

function texto(fd: FormData, campo: string): string {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
}

function esFallaDeServicio(error: { status?: number } | null): boolean {
  if (!error) return false;
  return !error.status || error.status >= 500;
}

async function conDemora<T>(inicio: number, valor: T): Promise<T> {
  const falta = RESPUESTA_MINIMA_MS - (Date.now() - inicio);
  if (falta > 0) await new Promise((r) => setTimeout(r, falta));
  return valor;
}

/**
 * «Olvidé mi contraseña». La respuesta es idéntica exista o no la cuenta, y el link solo se manda
 * si el email pertenece a una persona con rol de BackOffice (`public.email_con_rol_bo`): este
 * formulario no sirve para escribirle a cualquier cuenta de anunciante.
 */
export async function recuperar(_: EstadoRecuperar, fd: FormData): Promise<EstadoRecuperar> {
  const inicio = Date.now();
  const v = validar(esquemaRecuperar, { email: texto(fd, "email") });
  if (!v.ok) return { estado: "inicial", errores: v.errores, email: texto(fd, "email") };
  const { email } = v.datos;

  const espera = await consumirLimite("bo_recupero_espera", claveLimite(email));
  if (!espera.permitido) return conDemora(inicio, { estado: "enviado", email, espera: espera.reintentarEn });
  const ip = await ipCliente();
  const limite = await consumirTodos([
    ["bo_recupero_email", claveLimite(email)],
    ["bo_recupero_ip", claveLimite(ip)],
  ]);
  if (!limite.permitido) return { estado: "error", email, error: msg("demasiadosIntentos") };

  let conRol = false;
  try {
    const { data, error } = await crearClienteServicio().rpc("email_con_rol_bo", { p_email: email });
    if (error) throw error;
    conRol = data === true;
  } catch (e) {
    console.error("bo.recuperar: no se pudo consultar", (e as { code?: string }).code);
    return { estado: "error", email };
  }

  if (conRol) {
    const db = await crearClienteServidor(OPCIONES_SESION_BO);
    if (!db) return { estado: "error", email };
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: urlRetorno("/nueva-contrasena") });
    // Un 429 de Supabase solo ocurre si la cuenta existe: se responde como enviado.
    if (esFallaDeServicio(error)) {
      console.error("bo.recuperar", error?.code ?? error?.status);
      return { estado: "error", email };
    }
  }
  return conDemora(inicio, { estado: "enviado", email, espera: ESPERA_REENVIO_SEGUNDOS });
}

/**
 * Contraseña nueva después de abrir el link del email: pide la recuperación vigente (cookie firmada
 * de /auth/callback, ligada a la persona) y que siga teniendo rol de BackOffice. El link solo abre
 * una sesión aal1: si la persona ya tiene la verificación en dos pasos, el link NO alcanza para
 * cambiar la contraseña, hay que confirmar también el código (Auth lo exige: pide aal2).
 */
export async function guardarNuevaContrasena(_: EstadoContrasena, fd: FormData): Promise<EstadoContrasena> {
  const acceso = await resolverAcceso();
  const recuperacion = await leerRecuperacion();
  if ((acceso.tipo !== "ok" && acceso.tipo !== "mfa") || !recuperacion || recuperacion !== acceso.usuario.id) {
    return { estado: "vencido" };
  }
  const requiereCodigo = acceso.tipo === "mfa" && acceso.tieneFactor;

  const v = validar(esquemaNuevaContrasena, { contrasena: texto(fd, "contrasena"), repetir: texto(fd, "repetir") });
  const c = requiereCodigo ? validar(esquemaCodigoBo, { codigo: texto(fd, "codigo") }) : null;
  if (!v.ok || (c && !c.ok)) {
    return {
      estado: "inicial",
      errores: { ...(v.ok ? {} : v.errores), ...(c && !c.ok ? c.errores : {}) },
      error: msg("revisarCampos"),
    };
  }

  const limite = await consumirLimite("bo_contrasena_usuario", claveLimite(acceso.usuario.id));
  if (!limite.permitido) return { estado: "inicial", error: msg("demasiadosIntentos") };

  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (!db) return { estado: "error" };

  let codigoOk = false;
  if (requiereCodigo && c?.ok) {
    const claveUsuario = claveLimite(acceso.usuario.id);
    const intento = await consumirLimite("bo_codigo_usuario", claveUsuario);
    if (!intento.permitido) return { estado: "inicial", error: msg("demasiadosIntentos") };
    const factor = await factorVerificado(db);
    if (factor.error || !factor.id) return { estado: "error" };
    const r = await verificarCodigo(db, factor.id, c.datos.codigo);
    if (r === "limite") return { estado: "inicial", error: msg("demasiadosIntentos") };
    if (r === "servidor") return { estado: "error" };
    if (r === "incorrecto") {
      return { estado: "inicial", errores: { codigo: msg("boCodigoIncorrecto") }, error: msg("revisarCampos") };
    }
    codigoOk = true;
  }

  const { error } = await db.auth.updateUser({ password: v.datos.contrasena });
  if (error) {
    if (error.code === "same_password") {
      return { estado: "inicial", errores: { contrasena: msg("contrasenaIgualAnterior") }, error: msg("revisarCampos"), codigoOk };
    }
    if (error.code === "weak_password") {
      return { estado: "inicial", errores: { contrasena: msg("contrasenaReglas") }, error: msg("revisarCampos"), codigoOk };
    }
    console.error("bo.guardarNuevaContrasena", error.code ?? error.status);
    return { estado: "error", codigoOk };
  }
  // Cierra la sesión en todos los dispositivos (también en este) y consume la recuperación.
  await db.auth.signOut({ scope: "global" });
  await borrarRecuperacion();
  return { estado: "exito" };
}
