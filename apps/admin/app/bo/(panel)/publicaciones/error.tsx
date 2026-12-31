"use client";

import { ErrorListado } from "../../../_vistas/moderacion/Encabezado";

/** Error de servidor de BOPublicaciones. */
export default function ErrorPublicaciones({ reset }: { error: Error; reset: () => void }) {
  return <ErrorListado de="publicaciones" reintentar={reset} />;
}
