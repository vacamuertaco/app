"use client";

import { useInteresados } from "./ProveedorInteresados";

/** Aviso de «hecho» con «Deshacer» (Interesados.dc.html, `hasToast`): tarjeta oscura sobre la lista. */
export function ToastInteresados() {
  const { aviso, cerrarAviso } = useInteresados();
  if (!aviso) return null;
  return (
    <div
      role="status"
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "8px 14px",
        padding: "12px 16px",
        borderRadius: "12px",
        background: "var(--vm-deep-teal)",
        color: "var(--vm-on-dark)",
        fontSize: "15px",
      }}
    >
      <span
        aria-hidden="true"
        style={{
          width: "26px",
          height: "26px",
          borderRadius: "50%",
          background: "var(--vm-mint)",
          color: "var(--vm-deep-teal)",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: "800",
        }}
      >
        ✓
      </span>
      <span style={{ flex: "1 1 240px", fontWeight: "600" }}>{aviso.texto}</span>
      {aviso.deshacer && (
        <button
          type="button"
          onClick={() => {
            const f = aviso.deshacer;
            cerrarAviso();
            f?.();
          }}
          style={{
            minHeight: "40px",
            padding: "0 14px",
            borderRadius: "8px",
            border: "1px solid rgba(255,255,255,.5)",
            background: "transparent",
            color: "var(--vm-on-dark)",
            font: "inherit",
            fontSize: "14px",
            fontWeight: "700",
            cursor: "pointer",
          }}
        >
          Deshacer
        </button>
      )}
      <button
        type="button"
        onClick={cerrarAviso}
        aria-label="Cerrar aviso"
        style={{
          width: "40px",
          height: "40px",
          border: "0",
          borderRadius: "8px",
          background: "transparent",
          color: "var(--vm-on-dark)",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18"></path>
        </svg>
      </button>
    </div>
  );
}
