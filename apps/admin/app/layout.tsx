import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Cabecera, Pie } from "@vm/ui";
import { obtenerSesion } from "@vm/db/next";
import "@vm/ui/tokens.css";

export const metadata: Metadata = {
  title: { default: "Administración · vacamuerta.co", template: "%s · Administración" },
  robots: { index: false, follow: false },
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  const sesion = await obtenerSesion();

  return (
    <html lang="es-AR">
      <body>
        <Cabecera enlaces={[{ href: "/bo", etiqueta: "Backoffice" }]} sesion={sesion} />
        <main>{children}</main>
        <Pie anio={new Date().getFullYear()} />
      </body>
    </html>
  );
}
