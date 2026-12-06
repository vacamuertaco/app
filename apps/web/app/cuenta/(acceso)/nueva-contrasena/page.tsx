import type { Metadata } from "next";
import { obtenerUsuario } from "@vm/db/next";
import { leerRecuperacion } from "@/lib/cuenta/cookies";
import { MAILTO_SOPORTE, URL_GMAIL } from "../../_lib/enlaces";
import { RecuperarContrasena } from "../../_vistas/RecuperarContrasena";

export const metadata: Metadata = { title: "Creá una contraseña nueva" };

/** Solo con una recuperación vigente (cookie firmada de /auth/callback, ligada al usuario). */
export default async function NuevaContrasenaPagina() {
  const usuario = await obtenerUsuario();
  const recuperacion = await leerRecuperacion();
  const vigente = Boolean(usuario && recuperacion === usuario.id);
  return (
    <RecuperarContrasena
      vista={vigente ? "nueva" : "vencido"}
      emailCuenta={vigente ? (usuario?.email ?? "") : undefined}
      urlGmail={URL_GMAIL}
      mailtoAyuda={MAILTO_SOPORTE}
    />
  );
}
