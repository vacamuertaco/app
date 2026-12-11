import type { Metadata } from "next";
import { exigirBackoffice } from "@/lib/acceso";

export const metadata: Metadata = { title: "Panel" };

// Esqueleto: las herramientas (notas, moderación, pagos) llegan en tareas aparte.
export default async function Backoffice() {
  await exigirBackoffice();
  return (
    <section style={{ maxWidth: "1268px", margin: "0 auto", padding: "40px 24px" }}>
      <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "32px", margin: "0 0 8px" }}>
        Backoffice
      </h1>
      <p style={{ margin: "0", color: "var(--vm-slate)" }}>Todavía no hay herramientas disponibles.</p>
    </section>
  );
}
