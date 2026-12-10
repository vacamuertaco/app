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
  const vigente = acceso.tipo === "ok" && recuperacion === acceso.usuario.id;
  return (
    <PantallaBo>
      <FormContrasena
        modo="nueva"
        email={vigente ? acceso.usuario.email : undefined}
        rutaIngresar="/ingresar"
        rutaPedir="/recuperar"
        vencido={!vigente}
      />
    </PantallaBo>
  );
}
