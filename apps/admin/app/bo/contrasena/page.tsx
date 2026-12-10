import type { Metadata } from "next";
import { exigirBackoffice } from "@/lib/acceso";
import { FormContrasena } from "../../_vistas/FormContrasena";

export const metadata: Metadata = { title: "Cambiar contraseña" };

export default async function CambiarContrasena() {
  await exigirBackoffice();
  return (
    <div style={{ display: "flex", justifyContent: "center", padding: "48px 20px" }}>
      <FormContrasena modo="cambiar" rutaIngresar="/ingresar" rutaPedir="/recuperar" />
    </div>
  );
}
