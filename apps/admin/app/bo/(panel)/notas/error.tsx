"use client";

import Link from "next/link";
import { AlertaError, estiloReintentar } from "@vm/ui/diseno";
import { BS } from "../../../_vistas/notas/estilos";

/** Error de servidor de BONotas / BONotaEditor: «No pudimos cargar los datos» con «Reintentar». */
export default function ErrorNotas({ reset }: { error: Error; reset: () => void }) {
  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
        <div style={{ minWidth: "0" }}>
          <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.01em", margin: "0" }}>Notas</h1>
          <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "2px 0 0" }}>
            Artículos de la sección Notas. Las destacadas se muestran en la Home por orden.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <Link href="/bo/notas/nueva" style={BS.y}>
            Nueva nota
          </Link>
        </div>
      </div>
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
