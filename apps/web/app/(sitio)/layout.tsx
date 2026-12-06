import type { ReactNode } from "react";
import { Cabecera, Pie } from "@vm/ui";
import { obtenerUsuario } from "@vm/db/next";
import { ENLACES_PIE } from "../cuenta/_componentes/enlaces";

export default async function LayoutSitio({ children }: { children: ReactNode }) {
  // La sesión se resuelve en servidor: el HTML inicial ya trae el estado correcto.
  const usuario = await obtenerUsuario();
  return (
    <div className="vm-pagina">
      <Cabecera
        enlaces={[]}
        sesion={usuario ? { email: usuario.email } : null}
        cuenta={usuario ? { href: "/cuenta", etiqueta: "Mi panel" } : { href: "/cuenta/ingresar", etiqueta: "Ingresar" }}
      />
      <main id="contenido">{children}</main>
      <Pie anio={new Date().getFullYear()} enlaces={ENLACES_PIE} />
    </div>
  );
}
