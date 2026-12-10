import type { Metadata } from "next";
import { resolverAcceso } from "@/lib/acceso";
import { leerRecuperacion } from "@/lib/cookies";
import { FormContrasena } from "../_vistas/FormContrasena";
import { PantallaBo } from "../_vistas/piezas";

export const metadata: Metadata = { title: "Creá una contraseña nueva" };

/** Solo con una recuperación vigente (cookie firmada de /auth/callback, ligada a la persona) y con rol. */
export default async function NuevaContrasena() {
  const acceso = await resolverAcceso();
  const recuperacion = await leerRecuperacion();
  const conSesion = acceso.tipo === "ok" || acceso.tipo === "mfa";
  const vigente = conSesion && recuperacion === acceso.usuario.id;
  return (
    <PantallaBo>
      <FormContrasena
        modo="nueva"
        email={vigente && conSesion ? acceso.usuario.email : undefined}
        rutaIngresar="/bo/ingresar"
        rutaPedir="/recuperar"
        vencido={!vigente}
        requiereCodigo={acceso.tipo === "mfa" && acceso.tieneFactor}
      />
    </PantallaBo>
  );
}
