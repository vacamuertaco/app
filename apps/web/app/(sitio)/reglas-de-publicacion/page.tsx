import type { Metadata } from "next";
import { PaginaLegal, metadatosLegal } from "../_vistas/DocumentoLegal";

export const metadata: Metadata = metadatosLegal("reglas");

/** docs/design/vacamuerta-diseno/pantallas/ReglasPublicacion.dc.html (Legal con doc="reglas"). */
export default function ReglasPublicacion() {
  return <PaginaLegal doc="reglas" />;
}
