/** Cargando (Interesados.dc.html, `isLoading`): cinco filas con esqueletos y un texto oculto con role=status. */
export function EsqueletoInteresados() {
  return (
    <div aria-busy="true" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
      {" "}
      <p className="sr" role="status">
        Cargando interesados…
      </p>
      {Array.from({ length: 5 }, (_, i) => (
        <div
          key={i}
          style={{
            padding: "18px",
            border: "1px solid var(--vm-on-dark-muted)",
            borderRadius: "12px",
            background: "var(--vm-on-dark)",
            display: "grid",
            gridTemplateColumns: "56px minmax(0, 1fr)",
            gap: "16px",
          }}
        >
          <span className="sk" style={{ width: "56px", height: "56px", borderRadius: "10px" }}></span>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <span className="sk" style={{ width: "55%", height: "18px" }}></span>
            <span className="sk" style={{ width: "35%", height: "14px" }}></span>
            <span className="sk" style={{ width: "70%", height: "14px" }}></span>
          </div>
        </div>
      ))}
    </div>
  );
}
