import type { Metadata } from "next";
import { PaginaLegal, metadatosLegal } from "../_vistas/DocumentoLegal";

export const metadata: Metadata = metadatosLegal("terminos");

/** docs/design/vacamuerta-diseno/pantallas/Terminos.dc.html (Legal con doc="terminos"). */
export default function Terminos() {
  return <PaginaLegal doc="terminos" />;
}
