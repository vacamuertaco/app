"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Aviso, Boton, CabeceraSimple } from "@vm/ui";

export default function ErrorDelServidor({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  const [reintentando, iniciar] = useTransition();
  const [intentos, setIntentos] = useState(0);

  return (
    <div className="vm-pagina">
      <CabeceraSimple />
      <main id="contenido" className="vm-estado">
        <section className="vm-estado__columna" aria-labelledby="t-500">
          <p className="vm-estado__codigo">Error 500</p>
          <h1 id="t-500" className="vm-titulo">
            Algo falló de nuestro lado
          </h1>
          <p>No es tu culpa. Ya nos llegó el aviso del error. Probá de nuevo en unos segundos.</p>
          <div aria-live="polite">
            {intentos > 0 && !reintentando && (
              <Aviso tipo="advertencia">Sigue sin responder. Esperá un minuto y probá otra vez.</Aviso>
            )}
          </div>
          <div className="vm-acciones">
            <Boton
              grande
              disabled={reintentando}
              aria-busy={reintentando || undefined}
              onClick={() =>
                iniciar(() => {
                  setIntentos((n) => n + 1);
                  router.refresh();
                  reset();
                })
              }
            >
              {reintentando ? "Reintentando…" : "Reintentar"}
            </Boton>
            <Boton href="/" variante="contorno" grande>
              Ir al inicio
            </Boton>
          </div>
        </section>
      </main>
    </div>
  );
}
