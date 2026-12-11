import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { resolverAcceso } from "@/lib/acceso";
import { RUTA_BO, RUTA_INGRESAR } from "@/lib/rutas";
import { PantallaBo } from "../_vistas/piezas";
import { VistaDenegado } from "../_vistas/VistaDenegado";

export const metadata: Metadata = { title: { absolute: "Acceso denegado" } };

/** Sesión válida sin rol de BackOffice. No muestra nada del BackOffice: solo permite salir. */
export default async function AccesoDenegado() {
  const acceso = await resolverAcceso();
  if (acceso.tipo === "ok") redirect(RUTA_BO);
  if (acceso.tipo === "sin_sesion" || acceso.tipo === "mfa") redirect(RUTA_INGRESAR);
  return (
    <PantallaBo>
      <VistaDenegado email={acceso.tipo === "sin_rol" ? acceso.usuario.email : null} accionSalir="/auth/salir" />
    </PantallaBo>
  );
}
