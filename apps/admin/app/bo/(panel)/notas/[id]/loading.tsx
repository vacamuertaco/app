import Link from "next/link";
import { BS } from "../../../../_vistas/notas/estilos";
import { EsqueletoEditor } from "../../../../_vistas/notas/EstadoCargando";

/** Estado «cargando» de BONotaEditor: título, botón y esqueleto del formulario. */
export default function CargandoEditor() {
  return (
    <>
      <p style={{ margin: "0" }}>
        <Link className="lnk" href="/bo/notas">
          ← Volver a Notas
        </Link>
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
        <div style={{ minWidth: "0" }}>
          <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.01em", margin: "0" }}>Editar nota</h1>
          <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "2px 0 0" }}>
            Los campos con <span className="req">*</span> son obligatorios para publicar. Para guardar como borrador alcanza con el título.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <button type="button" disabled style={BS.d}>
            Guardar y publicar
          </button>
        </div>
      </div>
      <EsqueletoEditor />
    </>
  );
}
