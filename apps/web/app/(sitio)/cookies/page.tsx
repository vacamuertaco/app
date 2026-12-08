import type { Metadata } from "next";
import { PaginaLegal, metadatosLegal } from "../_vistas/DocumentoLegal";

export const metadata: Metadata = metadatosLegal("cookies");

/** docs/design/vacamuerta-diseno/pantallas/Cookies.dc.html (Legal con doc="cookies"). */
export default function Cookies() {
  return <PaginaLegal doc="cookies" />;
}
