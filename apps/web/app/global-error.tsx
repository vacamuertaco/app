"use client";

// Último recurso: se renderiza si falla el layout raíz, por eso trae su propio <html>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR">
      <body style={{ fontFamily: "system-ui, sans-serif", padding: "3rem 1rem", textAlign: "center" }}>
        <h1>Algo salió mal</h1>
        <p>Ocurrió un error inesperado. Probá de nuevo en unos instantes.</p>
        <button type="button" onClick={() => reset()}>
          Reintentar
        </button>
      </body>
    </html>
  );
}
