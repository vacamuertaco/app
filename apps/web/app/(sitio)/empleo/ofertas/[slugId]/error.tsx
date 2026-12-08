"use client";

import { useEffect } from "react";
import { ErrorFicha } from "./Interacciones";

/** La base no respondió al leer el aviso: estado «error» del diseño, con «Reintentar». */
export default function ErrorAviso({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Sin datos personales: solo el identificador del error.
    console.error("ficha: no se pudo cargar el aviso", error.digest ?? "");
  }, [error]);
  return <ErrorFicha reintentar={reset} />;
}
