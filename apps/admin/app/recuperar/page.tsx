import type { Metadata } from "next";
import { FormRecuperar } from "../_vistas/FormRecuperar";
import { PantallaBo } from "../_vistas/piezas";

export const metadata: Metadata = { title: "Recuperá tu contraseña" };

export default function Recuperar() {
  return (
    <PantallaBo>
      <FormRecuperar rutaIngresar="/bo/ingresar" />
    </PantallaBo>
  );
}
