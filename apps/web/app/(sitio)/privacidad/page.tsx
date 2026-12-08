import type { Metadata } from "next";
import { PaginaLegal, metadatosLegal } from "../_vistas/DocumentoLegal";

export const metadata: Metadata = metadatosLegal("privacidad");

/** docs/design/vacamuerta-diseno/pantallas/Privacidad.dc.html (Legal con doc="privacidad"). */
export default function Privacidad() {
  return <PaginaLegal doc="privacidad" />;
}
