"use client";

import { AlertaError, estiloReintentar } from "@vm/ui/diseno";
import { EncabezadoConfiguracion } from "../../../_vistas/configuracion/EstadoCargando";

/** Error de servidor de BOConfiguracion: «No pudimos cargar los datos» con «Reintentar». */
export default function ErrorConfiguracion({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <EncabezadoConfiguracion />
      <AlertaError
        titulo="No pudimos cargar los datos"
        texto="Puede ser un problema de conexión. Probá de nuevo en unos segundos."
        accion={
          <button type="button" onClick={reset} style={estiloReintentar}>
            Reintentar
          </button>
        }
      />
    </>
  );
}
