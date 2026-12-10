import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { headers } from "next/headers";
import { clasesFuentes } from "./fuentes";
import "@vm/ui/diseno/tokens.css";
import "@vm/ui/diseno/estilos-bo.css";
import "./globales.css";

export const metadata: Metadata = {
  title: { default: "BackOffice · vacamuerta.co", template: "%s · BackOffice · vacamuerta.co" },
  // Nada del BackOffice se indexa (también va en el encabezado X-Robots-Tag y en robots.txt).
  robots: { index: false, follow: false, nocache: true, noarchive: true, nosnippet: true, noimageindex: true },
};

export const viewport: Viewport = { themeColor: "#16232b", width: "device-width", initialScale: 1 };

export default async function RootLayout({ children }: { children: ReactNode }) {
  // Leer los encabezados vuelve dinámicas todas las páginas: permite el nonce de la CSP y evita que
  // se prerenderice (y se cachee) algo que depende de la sesión.
  await headers();
  return (
    <html lang="es-AR" className={clasesFuentes}>
      <body>{children}</body>
    </html>
  );
}
