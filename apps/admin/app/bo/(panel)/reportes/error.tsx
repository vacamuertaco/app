"use client";

import { ErrorListado } from "../../../_vistas/moderacion/Encabezado";

/** Error de servidor de BOReportes. */
export default function ErrorReportes({ reset }: { error: Error; reset: () => void }) {
  return <ErrorListado de="reportes" reintentar={reset} />;
}
