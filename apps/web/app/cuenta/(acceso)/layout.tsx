import type { Metadata } from "next";
import type { ReactNode } from "react";
import { CabeceraSimple } from "@vm/ui";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Pantallas de acceso: cabecera mínima (logo + «Volver al sitio»), sin pie. */
export default function LayoutAcceso({ children }: { children: ReactNode }) {
  return (
    <div className="vm-pagina">
      <CabeceraSimple />
      <main id="contenido">{children}</main>
    </div>
  );
}
