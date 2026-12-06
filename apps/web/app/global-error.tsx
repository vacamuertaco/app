"use client";

import "@vm/ui/tokens.css";

// Último recurso: se renderiza si falla el layout raíz, por eso trae su propio <html>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR">
      <body>
        <main className="vm-estado">
          <section className="vm-estado__columna" aria-labelledby="t-500">
            <p className="vm-estado__codigo">Error 500</p>
            <h1 id="t-500" className="vm-titulo">
              Algo falló de nuestro lado
            </h1>
            <p>No es tu culpa. Ya nos llegó el aviso del error. Probá de nuevo en unos segundos.</p>
            <div className="vm-acciones">
              <button type="button" className="vm-boton vm-boton--primario vm-boton--grande" onClick={() => reset()}>
                Reintentar
              </button>
            </div>
          </section>
        </main>
      </body>
    </html>
  );
}
