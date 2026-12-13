import type { Metadata } from "next";
import { exigirBackoffice } from "@/lib/acceso";

export const metadata: Metadata = { title: "Backoffice" };

// Portada mínima: las herramientas del menú son las que existen (hoy, Notas). El resto del
// BackOffice (panel, publicaciones, pagos…) llega en tareas aparte.
export default async function Backoffice() {
  await exigirBackoffice();
  return (
    <div style={{ minWidth: "0" }}>
      <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.01em", margin: "0" }}>
        Backoffice
      </h1>
      <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "2px 0 0" }}>Elegí una sección en el menú.</p>
    </div>
  );
}
