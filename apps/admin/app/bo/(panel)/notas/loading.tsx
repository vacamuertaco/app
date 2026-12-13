import Link from "next/link";
import { BS } from "../../../_vistas/notas/estilos";
import { EsqueletoListado } from "../../../_vistas/notas/EstadoCargando";

/** Estado «cargando» de BONotas: título, botón y esqueleto de la tabla. */
export default function CargandoNotas() {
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
      <EsqueletoListado />
    </>
  );
}
