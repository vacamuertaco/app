"use server";

import { redirect } from "next/navigation";
import { crearClientePublico } from "@vm/db";
import { crearClienteServidor } from "@vm/db/next";
import { esquemaCambiarContrasena, msg, validar } from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { claveLimite, consumirLimite } from "@/lib/limitador";
import { OPCIONES_SESION_BO } from "@/lib/roles";
import type { EstadoContrasena } from "./tipos";

function texto(fd: FormData, campo: string): string {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
}

/**
 * «Cambiar contraseña» con la sesión abierta. Pide la actual (se comprueba con un cliente aparte,
 * sin tocar las cookies de la sesión) y deja una nueva distinta. Al terminar cierra la sesión en
 * todos los dispositivos: hay que ingresar de nuevo con la contraseña nueva.
 */
export async function cambiarContrasena(_: EstadoContrasena, fd: FormData): Promise<EstadoContrasena> {
  // Una action se invoca por su cuenta: no la protege el layout.
  const { usuario } = await exigirBackoffice();
  if (!usuario.email) return { estado: "error" };

  const v = validar(esquemaCambiarContrasena, {
    actual: texto(fd, "actual"),
    contrasena: texto(fd, "contrasena"),
    repetir: texto(fd, "repetir"),
  });
  if (!v.ok) return { estado: "inicial", errores: v.errores, error: msg("revisarCampos") };

  const limite = await consumirLimite("bo_contrasena_usuario", claveLimite(usuario.id));
  if (!limite.permitido) return { estado: "inicial", error: msg("demasiadosIntentos") };

  const verificador = crearClientePublico();
  const db = await crearClienteServidor(OPCIONES_SESION_BO);
  if (!verificador || !db) return { estado: "error" };
  const { error: errorActual } = await verificador.auth.signInWithPassword({
    email: usuario.email,
    password: v.datos.actual,
  });
  if (errorActual) {
    if (errorActual.status === 400 || errorActual.status === 401 || errorActual.code === "invalid_credentials") {
      return {
        estado: "inicial",
        errores: { actual: msg("boContrasenaActualIncorrecta") },
        error: msg("revisarCampos"),
      };
    }
    console.error("bo.cambiarContrasena", errorActual.code ?? errorActual.status);
    return { estado: "error" };
  }
  // Esa verificación abrió una sesión aparte: se cierra enseguida (la de la persona sigue).
  await verificador.auth.signOut({ scope: "local" });

  const { error } = await db.auth.updateUser({ password: v.datos.contrasena });
  if (error) {
    if (error.code === "same_password") {
      return { estado: "inicial", errores: { contrasena: msg("contrasenaIgualAnterior") }, error: msg("revisarCampos") };
    }
    if (error.code === "weak_password") {
      return { estado: "inicial", errores: { contrasena: msg("contrasenaReglas") }, error: msg("revisarCampos") };
    }
    console.error("bo.cambiarContrasena", error.code ?? error.status);
    return { estado: "error" };
  }
  await db.auth.signOut({ scope: "global" });
  redirect("/bo/ingresar?aviso=contrasena");
}
