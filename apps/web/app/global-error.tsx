"use client";

import "@vm/ui/diseno/tokens.css";
import "@vm/ui/diseno/estilos.css";
import "./globales.css";
import { clasesFuentes } from "./fuentes";
import { Acciones500 } from "./_vistas/Acciones500";
import { PantallaError } from "./_vistas/PantallaError";

// Último recurso: se renderiza si falla el layout raíz, por eso trae su propio <html>.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="es-AR" className={clasesFuentes}>
      <body>
        <PantallaError tipo="500" acciones500={<Acciones500 reintentar={reset} />} />
      </body>
    </html>
  );
}
