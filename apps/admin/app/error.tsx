"use client";

import { PantallaBo, Parrafo, TarjetaBo, estiloBotonPrimario } from "./_vistas/piezas";

export default function Error({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <PantallaBo>
      <TarjetaBo id="t-error" titulo="Algo salió mal">
        <Parrafo>Ocurrió un error inesperado. Probá de nuevo en unos instantes.</Parrafo>
        <button type="button" onClick={() => reset()} style={estiloBotonPrimario}>
          Reintentar
        </button>
      </TarjetaBo>
    </PantallaBo>
  );
}
