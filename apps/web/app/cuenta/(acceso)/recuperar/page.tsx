import type { Metadata } from "next";
import { MAILTO_SOPORTE, URL_GMAIL } from "../../_lib/enlaces";
import { RecuperarContrasena } from "../../_vistas/RecuperarContrasena";

export const metadata: Metadata = { title: "Recuperá tu contraseña" };

export default function Recuperar() {
  return <RecuperarContrasena vista="pedir" urlGmail={URL_GMAIL} mailtoAyuda={MAILTO_SOPORTE} />;
}
