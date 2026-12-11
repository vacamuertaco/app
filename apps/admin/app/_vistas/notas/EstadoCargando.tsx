import type { CSSProperties } from "react";

const estiloFila: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "2fr 1fr 1fr 1fr",
  gap: "16px",
  padding: "14px 12px",
  borderBottom: "1px solid var(--vm-line-soft)",
};

/** Estado «cargando» del listado de BONotas: seis filas de esqueleto. */
export function EsqueletoListado() {
  return (
    <div
      aria-busy="true"
      style={{
        background: "var(--vm-on-dark)",
        border: "1px solid var(--vm-on-dark-muted)",
        borderRadius: "10px",
        overflow: "hidden",
      }}
    >
      <p className="sr" role="status">
        Cargando…
      </p>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={estiloFila}>
          <span className="sk" style={{ height: "14px" }}></span>
          <span className="sk" style={{ height: "14px" }}></span>
          <span className="sk" style={{ height: "14px", width: "60%" }}></span>
          <span className="sk" style={{ height: "14px", width: "40%" }}></span>
        </div>
      ))}
    </div>
  );
}

/** Estado «cargando» del editor (BONotaEditor): tres campos y el cuerpo. */
export function EsqueletoEditor() {
  return (
    <div
      aria-busy="true"
      style={{
        background: "var(--vm-on-dark)",
        border: "1px solid var(--vm-on-dark-muted)",
        borderRadius: "10px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <p className="sr" role="status">
        Cargando la nota…
      </p>
      <span className="sk" style={{ height: "44px" }}></span>
      <span className="sk" style={{ height: "44px" }}></span>
      <span className="sk" style={{ height: "44px" }}></span>
      <span className="sk" style={{ height: "220px" }}></span>
    </div>
  );
}
