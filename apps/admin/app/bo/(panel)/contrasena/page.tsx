import type { Metadata } from "next";
import { exigirBackoffice } from "@/lib/acceso";
import { FormContrasena } from "@/app/_vistas/FormContrasena";

export const metadata: Metadata = { title: "Cambiar contraseña" };

export default async function CambiarContrasena() {
  await exigirBackoffice();
  // La tarjeta es de las pantallas de acceso (BOLogin): lleva su propio ámbito de estilos.
  return (
    <div className="vm p-bo" style={{ display: "flex", justifyContent: "center", padding: "24px 0" }}>
      <FormContrasena modo="cambiar" rutaIngresar="/bo/ingresar" rutaPedir="/recuperar" />
    </div>
  );
}
