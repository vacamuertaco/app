import type { ReactNode } from "react";

/**
 * Piezas repetidas en las pantallas del diseño (bloque Cuenta), con los mismos estilos que el
 * prototipo. Fuente: RecuperarContrasena.dc.html / Activacion.dc.html y COMPONENTES.md.
 */

/** Ícono de alerta (círculo con signo de exclamación) que usan los errores del diseño. */
export function IconoAlerta({ tamano = 18 }: { tamano?: number }) {
  return (
    <svg
      width={tamano}
      height={tamano}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9"></circle>
      <path d="M12 7v6M12 16.5v.5"></path>
    </svg>
  );
}

/** Mensaje de error debajo de un campo (.ferr), enlazado con aria-describedby. */
export function ErrorCampo({ id, mensaje }: { id: string; mensaje?: string }) {
  if (!mensaje) return null;
  return (
    <p id={id} className="ferr">
      <IconoAlerta />
      <span>{mensaje}</span>
    </p>
  );
}

/**
 * Error general (bloque «No pudimos enviar el link» del diseño): borde --vm-danger-border, fondo
 * --vm-danger-soft, ícono de 24 px. `accion` es el botón «Reintentar» cuando corresponde.
 */
export function AlertaError({ titulo, texto, accion }: { titulo: string; texto?: ReactNode; accion?: ReactNode }) {
  return (
    <div
      role="alert"
      tabIndex={-1}
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: "10px 14px",
        padding: "14px 16px",
        borderRadius: "12px",
        border: "1px solid var(--vm-danger-border)",
        background: "var(--vm-danger-soft)",
      }}
    >
      {" "}
      <span style={{ color: "var(--vm-danger)", display: "inline-flex" }}>
        <IconoAlerta tamano={24} />
      </span>{" "}
      <div style={{ flex: "1 1 220px", minWidth: "0" }}>
        <p
          style={{
            fontSize: "15px",
            fontWeight: "700",
            color: "var(--vm-ink)",
          }}
        >
          {titulo}
        </p>
        {texto && (
          <p
            style={{
              fontSize: "14px",
              lineHeight: "1.5",
              color: "var(--vm-slate)",
              marginTop: "2px",
            }}
          >
            {texto}
          </p>
        )}
      </div>{" "}
      {accion}
    </div>
  );
}

/** Estilo del botón «Reintentar» dentro de AlertaError (botón secundario en rojo). */
export const estiloReintentar = {
  minHeight: "44px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "8px",
  padding: "0 22px",
  borderRadius: "8px",
  border: "1.5px solid var(--vm-danger)",
  background: "var(--vm-on-dark)",
  font: "inherit",
  color: "var(--vm-danger)",
  fontSize: "15px",
  fontWeight: "700",
  textDecoration: "none",
  cursor: "pointer",
} as const;

/** Aviso en amarillo (bloque «Para publicar necesitás una cuenta validada» de Acceso). */
export function AlertaAviso({ titulo, texto }: { titulo: string; texto?: ReactNode }) {
  return (
    <div
      role="status"
      style={{
        display: "flex",
        gap: "12px",
        padding: "14px 16px",
        borderRadius: "10px",
        background: "var(--vm-warning-bg)",
        color: "var(--vm-ink)",
      }}
    >
      <svg
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="var(--vm-warning)"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        style={{ flex: "0 0 auto", marginTop: "1px" }}
      >
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M12 8v5M12 16h.01"></path>
      </svg>{" "}
      <p style={{ fontSize: "14px", lineHeight: "1.5" }}>
        <strong>{titulo}</strong>
        {texto && <> {texto}</>}
      </p>
    </div>
  );
}
