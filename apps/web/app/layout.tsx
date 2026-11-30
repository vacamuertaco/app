import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cabecera, Pie } from "@vm/ui";
import { obtenerSesion } from "@vm/db/next";
import "@vm/ui/tokens.css";

export const metadata: Metadata = {
  title: { default: "vacamuerta.co", template: "%s · vacamuerta.co" },
  description: "Marketplace regional de Vaca Muerta: empleos, inmuebles, vehículos y servicios.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // La sesión se resuelve en servidor: el HTML inicial ya trae el estado correcto.
  const sesion = await obtenerSesion();

  return (
    <html lang="es-AR">
      <body>
        <Cabecera enlaces={[]} sesion={sesion} />
        <main>{children}</main>
        <Pie anio={new Date().getFullYear()} />
      </body>
    </html>
  );
}
