/** Estado «cargando» de BOConfiguracion: tres pares de etiqueta y campo en esqueleto (igual que el diseño). */
export function EsqueletoConfiguracion() {
  return (
    <div
      aria-busy="true"
      style={{
        background: "var(--vm-on-dark)",
        border: "1px solid var(--vm-line)",
        borderRadius: "10px",
        padding: "20px",
        display: "flex",
        flexDirection: "column",
        gap: "14px",
      }}
    >
      <p className="sr" role="status">
        Cargando…
      </p>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: "contents" }}>
          <span className="sk" style={{ height: "16px", width: "40%" }}></span>
          <span className="sk" style={{ height: "44px", width: "160px" }}></span>
        </div>
      ))}
    </div>
  );
}

/** Título y bajada de la pantalla (los mismos en la vista, en «cargando» y en el error del servidor). */
export function EncabezadoConfiguracion() {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
      <div style={{ minWidth: "0" }}>
        <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.01em", margin: "0" }}>
          Configuración
        </h1>
        <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "2px 0 0" }}>
          Parámetros del sitio. Los cambios se aplican al instante, sin tareas manuales.
        </p>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}></div>
    </div>
  );
}
