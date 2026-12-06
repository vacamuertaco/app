import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { clasesFuentes } from "./fuentes";
import "@vm/ui/diseno/tokens.css";
import "@vm/ui/diseno/estilos.css";
import "./globales.css";

export const metadata: Metadata = {
  title: { default: "vacamuerta.co", template: "%s · vacamuerta.co" },
  description: "Marketplace regional de Vaca Muerta: empleos, inmuebles, vehículos y servicios.",
};

export const viewport: Viewport = {
  themeColor: "#042f34",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Leer los encabezados vuelve dinámicas todas las páginas: es lo que permite el nonce de la CSP
  // (una página prerenderizada no tendría el nonce de la request y sus scripts se bloquearían).
  await headers();
  return (
    <html lang="es-AR" className={clasesFuentes}>
      <body>{children}</body>
    </html>
  );
}
