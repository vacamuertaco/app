"use client";

import { Contenedor } from "@vm/ui";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <Contenedor como="section">
      <h1 style={{ marginBlockStart: "var(--vm-espacio-12)" }}>Algo salió mal</h1>
      <p>Ocurrió un error inesperado. Probá de nuevo en unos instantes.</p>
      <button type="button" className="vm-boton vm-boton--primario" onClick={() => reset()}>
        Reintentar
      </button>
    </Contenedor>
  );
}
