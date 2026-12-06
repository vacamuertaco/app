"use server";

import { redirect } from "next/navigation";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import {
  destinoSeguro,
  esquemaIngreso,
  esquemaNuevaContrasena,
  esquemaRecuperar,
  esquemaRegistro,
  esquemaReenvio,
  msg,
  validar,
} from "@vm/validacion";
import {
  borrarPendiente,
  borrarRecuperacion,
  guardarPendiente,
  leerPendiente,
  leerRecuperacion,
} from "@/lib/cuenta/cookies";
import { ESPERA_REENVIO_SEGUNDOS, googleHabilitado } from "@/lib/cuenta/config";
import { claveLimite, consumirLimite, consumirTodos, ipCliente, reiniciarLimite } from "@/lib/cuenta/limitador";
import { urlRetorno } from "@/lib/cuenta/origen";
import type { EstadoEnvio, EstadoFormulario, EstadoNuevaContrasena } from "./tipos";

/*
 * Reglas comunes a todas las acciones:
 * - Validan con los mismos esquemas que el cliente (@vm/validacion); el servidor manda.
 * - Mensajes genéricos: nunca dicen si un email tiene cuenta (sin enumeración de usuarios).
 * - Limitador por IP y por email antes de llamar a Supabase Auth.
 */

function texto(fd: FormData, campo: string): string {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
}

/** Errores de red o del servidor de Auth (no dependen de si la cuenta existe). */
function esFallaDeServicio(error: { status?: number } | null): boolean {
  if (!error) return false;
  return !error.status || error.status >= 500;
}

// ------------------------------------------------------------------------------- crear cuenta
export async function registrar(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const entrada = {
    tipo: texto(fd, "tipo"),
    nombre: texto(fd, "nombre"),
    razonSocial: texto(fd, "razonSocial"),
    cuit: texto(fd, "cuit"),
    email: texto(fd, "email"),
    contrasena: texto(fd, "contrasena"),
    aceptaTerminos: fd.get("aceptaTerminos") === "on",
  };
  const valores = {
    tipo: entrada.tipo,
    nombre: entrada.nombre,
    razonSocial: entrada.razonSocial,
    cuit: entrada.cuit,
    email: entrada.email,
    aceptaTerminos: entrada.aceptaTerminos ? "on" : "",
  };
  const v = validar(esquemaRegistro, entrada);
  if (!v.ok) return { errores: v.errores, error: msg("revisarCampos"), valores };
  const d = v.datos;

  const ip = await ipCliente();
  const limite = await consumirTodos([
    ["registro_ip", claveLimite(ip)],
    ["registro_email", claveLimite(d.email)],
  ]);
  if (!limite.permitido) return { error: msg("demasiadosIntentos"), valores };

  const db = await crearClienteServidor();
  if (!db) return { error: msg("errorServidor"), valores };
  const { data, error } = await db.auth.signUp({
    email: d.email,
    password: d.contrasena,
    options: {
      emailRedirectTo: urlRetorno("/cuenta/activada"),
      // Datos de perfil para el trigger de alta (no son autorización; el trigger los valida).
      data: {
        tipo: d.tipo,
        nombre_visible: d.nombre,
        // Solo para el saludo de los emails («Hola Martín»): las plantillas no pueden partir el nombre.
        nombre: d.nombre.split(" ")[0],
        razon_social: d.razonSocial,
        cuit: d.cuit,
        acepta_terminos: "true",
      },
    },
  });
  if (error) {
    if (error.code === "weak_password") return { errores: { contrasena: msg("contrasenaReglas") }, valores };
    if (error.status === 429) return { error: msg("demasiadosIntentos"), valores };
    console.error("cuenta.registrar", error.code ?? error.status);
    return { error: msg("errorServidor"), valores };
  }
  // Si el email ya tenía cuenta, Supabase responde igual (sin sesión y con un id ficticio): la
  // pantalla siguiente es la misma y nunca se activa. No se revela nada.
  await guardarPendiente({ email: d.email, id: data.user?.id ?? null });
  redirect("/cuenta/activar");
}

// ------------------------------------------------------------------------------- ingresar
export async function ingresar(_: EstadoFormulario, fd: FormData): Promise<EstadoFormulario> {
  const destino = destinoSeguro(texto(fd, "next"));
  const entrada = {
    email: texto(fd, "email"),
    contrasena: texto(fd, "contrasena"),
  };
  const valores = { email: entrada.email };
  const v = validar(esquemaIngreso, entrada);
  if (!v.ok) return { errores: v.errores, error: msg("revisarCampos"), valores };
  const { email, contrasena } = v.datos;

  const ip = await ipCliente();
  const claveIpEmail = claveLimite(ip, email);
  const limite = await consumirTodos([
    ["ingreso_ip", claveLimite(ip)],
    ["ingreso_email", claveLimite(email)],
    ["ingreso_ip_email", claveIpEmail],
  ]);
  if (!limite.permitido) return { error: msg("demasiadosIntentos"), valores };

  const db = await crearClienteServidor();
  if (!db) return { error: msg("errorServidor"), valores };
  const { error } = await db.auth.signInWithPassword({
    email,
    password: contrasena,
  });
  if (error) {
    // Supabase solo informa "sin confirmar" si la contraseña es correcta: no enumera.
    if (error.code === "email_not_confirmed") {
      await guardarPendiente({ email, id: null });
      redirect("/cuenta/activar");
    }
    if (error.status === 429) return { error: msg("demasiadosIntentos"), valores };
    if (esFallaDeServicio(error)) {
      console.error("cuenta.ingresar", error.code ?? error.status);
      return { error: msg("errorServidor"), valores };
    }
    return { error: msg("credencialesInvalidas"), valores };
  }
  await reiniciarLimite("ingreso_ip_email", claveIpEmail);
  await borrarPendiente();
  redirect(destino);
}

export async function ingresarConGoogle(fd: FormData): Promise<void> {
  const destino = destinoSeguro(texto(fd, "next"));
  if (!googleHabilitado()) redirect("/cuenta/ingresar");
  const db = await crearClienteServidor();
  if (!db) redirect("/cuenta/ingresar");
  const { data, error } = await db.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: urlRetorno(destino) },
  });
  if (error || !data.url) redirect("/cuenta/ingresar?aviso=enlace");
  redirect(data.url);
}

// ------------------------------------------------------------------------------- activación
export async function reenviarActivacion(_: EstadoEnvio, fd: FormData): Promise<EstadoEnvio> {
  // Desde /cuenta/activar el email sale de la cookie firmada; desde "link vencido", del formulario.
  const pendiente = await leerPendiente();
  const v = validar(esquemaReenvio, {
    email: texto(fd, "email") || pendiente?.email || "",
  });
  if (!v.ok) return { estado: "inicial", errores: v.errores };
  const { email } = v.datos;

  const espera = await consumirLimite("reenvio_espera", claveLimite(email));
  if (!espera.permitido) return { estado: "enviado", email, espera: espera.reintentarEn };
  const ip = await ipCliente();
  const limite = await consumirTodos([
    ["reenvio_email", claveLimite(email)],
    ["reenvio_ip", claveLimite(ip)],
  ]);
  if (!limite.permitido) return { estado: "error", email, error: msg("demasiadosIntentos") };

  const db = await crearClienteServidor();
  if (!db) return { estado: "error", email };
  const { error } = await db.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: urlRetorno("/cuenta/activada") },
  });
  // Un 429 o "ya activada" de Supabase depende de que la cuenta exista: se responde como enviado.
  if (esFallaDeServicio(error)) {
    console.error("cuenta.reenviarActivacion", error?.code ?? error?.status);
    return { estado: "error", email };
  }
  return { estado: "enviado", email, espera: ESPERA_REENVIO_SEGUNDOS };
}

// ------------------------------------------------------------------------------- recuperación
export async function recuperar(_: EstadoEnvio, fd: FormData): Promise<EstadoEnvio> {
  const v = validar(esquemaRecuperar, { email: texto(fd, "email") });
  if (!v.ok) return { estado: "inicial", errores: v.errores };
  const { email } = v.datos;

  const espera = await consumirLimite("recupero_espera", claveLimite(email));
  if (!espera.permitido) return { estado: "enviado", email, espera: espera.reintentarEn };
  const ip = await ipCliente();
  const limite = await consumirTodos([
    ["recupero_email", claveLimite(email)],
    ["recupero_ip", claveLimite(ip)],
  ]);
  if (!limite.permitido) return { estado: "error", email, error: msg("demasiadosIntentos") };

  const db = await crearClienteServidor();
  if (!db) return { estado: "error", email };
  const { error } = await db.auth.resetPasswordForEmail(email, {
    redirectTo: urlRetorno("/cuenta/nueva-contrasena"),
  });
  // Misma respuesta exista o no la cuenta. Solo una caída del servicio se muestra como error.
  if (esFallaDeServicio(error)) {
    console.error("cuenta.recuperar", error?.code ?? error?.status);
    return { estado: "error", email };
  }
  return { estado: "enviado", email, espera: ESPERA_REENVIO_SEGUNDOS };
}

export async function guardarNuevaContrasena(_: EstadoNuevaContrasena, fd: FormData): Promise<EstadoNuevaContrasena> {
  const usuario = await obtenerUsuario();
  const recuperacion = await leerRecuperacion();
  if (!usuario || !recuperacion || recuperacion !== usuario.id) return { estado: "vencido" };

  const v = validar(esquemaNuevaContrasena, {
    contrasena: texto(fd, "contrasena"),
    repetir: texto(fd, "repetir"),
  });
  if (!v.ok)
    return {
      estado: "inicial",
      errores: v.errores,
      error: msg("revisarCampos"),
    };

  const limite = await consumirLimite("contrasena_usuario", claveLimite(usuario.id));
  if (!limite.permitido) return { estado: "inicial", error: msg("demasiadosIntentos") };

  const db = await crearClienteServidor();
  if (!db) return { estado: "error" };
  const { error } = await db.auth.updateUser({ password: v.datos.contrasena });
  if (error) {
    if (error.code === "same_password") {
      return {
        estado: "inicial",
        errores: { contrasena: msg("contrasenaIgualAnterior") },
        error: msg("revisarCampos"),
      };
    }
    if (error.code === "weak_password") {
      return {
        estado: "inicial",
        errores: { contrasena: msg("contrasenaReglas") },
        error: msg("revisarCampos"),
      };
    }
    console.error("cuenta.guardarNuevaContrasena", error.code ?? error.status);
    return { estado: "error" };
  }
  // Cierra la sesión en todos los dispositivos (también en este) y consume la recuperación.
  await db.auth.signOut({ scope: "global" });
  await borrarRecuperacion();
  return { estado: "exito" };
}
