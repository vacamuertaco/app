import type { Metadata } from "next";
import { obtenerUsuario } from "@vm/db/next";
import { leerRecuperacion } from "@/lib/cuenta/cookies";
import { LinkVencido, NuevaContrasena } from "../../_componentes/NuevaContrasena";
import { MAILTO_SOPORTE } from "../../_componentes/enlaces";

export const metadata: Metadata = { title: "Creá una contraseña nueva" };

/** Solo con una recuperación vigente (cookie firmada de /auth/callback, ligada al usuario). */
export default async function NuevaContrasenaPagina() {
  const usuario = await obtenerUsuario();
  const recuperacion = await leerRecuperacion();
  const vigente = Boolean(usuario && recuperacion === usuario.id);
  return (
    <div className="vm-estado">
      <div className="vm-estado__columna">
        {vigente && usuario ? <NuevaContrasena email={usuario.email ?? ""} /> : <LinkVencido />}
        <p>
          ¿Necesitás ayuda?{" "}
          <a className="vm-enlace" href={MAILTO_SOPORTE}>
            Escribinos
          </a>
        </p>
      </div>
    </div>
  );
}
