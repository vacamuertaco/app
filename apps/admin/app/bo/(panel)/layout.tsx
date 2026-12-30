import type { ReactNode } from "react";
import { exigirBackoffice } from "@/lib/acceso";
import { contarReportesAbiertos } from "@/lib/moderacion/datos";
import { etiquetaRol } from "@/lib/roles";
import { ShellBo } from "@/app/_vistas/ShellBo";

/**
 * Todo `/bo` exige sesión y rol, comprobados acá en el servidor además de en proxy.ts. Un layout no
 * se vuelve a ejecutar en las navegaciones del cliente: por eso cada página y cada server action
 * llaman también a `exigirBackoffice()`.
 */
export default async function LayoutBo({ children }: { children: ReactNode }) {
  const { usuario, rol } = await exigirBackoffice();
  const reportesAbiertos = await contarReportesAbiertos();
  return (
    <ShellBo email={usuario.email ?? null} rolEtiqueta={etiquetaRol(rol)} reportesAbiertos={reportesAbiertos}>
      {children}
    </ShellBo>
  );
}
