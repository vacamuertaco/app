import { Contenedor } from "@vm/ui";

export const metadata = { title: "Backoffice" };

// Esqueleto: la lógica de moderación, rubros y pagos llega en fases posteriores.
export default function Backoffice() {
  return (
    <Contenedor como="section">
      <h1 style={{ marginBlock: "var(--vm-espacio-8) var(--vm-espacio-2)" }}>Backoffice</h1>
      <p style={{ color: "var(--vm-color-texto-suave)" }}>Todavía no hay herramientas disponibles.</p>
    </Contenedor>
  );
}
