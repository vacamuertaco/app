import type { Metadata } from "next";
import { MAILTO_SOPORTE } from "./cuenta/_lib/enlaces";
import { PantallaError } from "./_vistas/PantallaError";

export const metadata: Metadata = {
  title: "Página no encontrada",
  robots: { index: false },
};

/** Error 404 (Error.dc.html, tipo 404). */
export default function NoEncontrada() {
  return (
    <PantallaError tipo="404" mailtoEnlaceRoto={`${MAILTO_SOPORTE}?subject=${encodeURIComponent("Enlace roto")}`} />
  );
}
