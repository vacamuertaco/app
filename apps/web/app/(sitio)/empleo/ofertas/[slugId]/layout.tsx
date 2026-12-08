import type { ReactNode } from "react";
import { EstructuraSitio } from "../../../_componentes/EstructuraSitio";

/**
 * Cabecera y pie de la ficha. Van en el layout para que el 404 (not-found.tsx) y el error
 * (error.tsx) del aviso los conserven. Sin loading.tsx a propósito: con streaming, el 404 y la
 * redirección por slug viejo dejarían de ser respuestas HTTP reales (200 blando y redirección en
 * el cliente).
 */
export default function LayoutFicha({ children }: { children: ReactNode }) {
  return (
    <EstructuraSitio pantalla="ficha-empleo" actual="empleos">
      {children}
    </EstructuraSitio>
  );
}
