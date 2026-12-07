import type { Metadata } from "next";
import { VistaContacto } from "./VistaContacto";

export const metadata: Metadata = {
  title: "Contacto",
  description: "Escribinos por consultas, problemas con tu cuenta o pagos.",
};

/** Contacto (docs/design/vacamuerta-diseno/pantallas/Contacto.dc.html). */
export default function Contacto() {
  return <VistaContacto />;
}
