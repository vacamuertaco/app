import type { CSSProperties, ReactNode } from "react";
import { ErrorCampo } from "@vm/ui/diseno";

/*
 * Piezas de las pantallas de acceso del BackOffice. Portadas de BOLogin.dc.html con
 * scripts/diseno/dc2jsx.py: mismo DOM y mismos estilos (tokens en vez de colores sueltos).
 * Sin imports con alias «@/»: la verificación de píxeles las usa desde otra app.
 */

/** Fondo oscuro de página con la tarjeta centrada (el prototipo mide 900 px de alto en escritorio). */
export function PantallaBo({ children }: { children: ReactNode }) {
  return (
    <div
      className="vm p-bo"
      style={{
        width: "100%",
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--vm-font-body)",
        color: "var(--vm-ink)",
        background: "var(--vm-ink)",
      }}
    >
      <main
        style={{
          flex: "1 1 auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          padding: "48px 20px",
        }}
      >
        {children}
      </main>
    </div>
  );
}

/**
 * Tarjeta blanca de 420 px: marca + «BackOffice», título y contenido. `sinInsignia` quita la
 * insignia «BackOffice» (la pantalla de acceso denegado no nombra el BackOffice).
 */
export function TarjetaBo({
  id,
  titulo,
  sinInsignia = false,
  children,
}: {
  id: string;
  titulo: string;
  sinInsignia?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      style={{
        width: "100%",
        maxWidth: "420px",
        background: "var(--vm-on-dark)",
        border: "1px solid var(--vm-on-dark-muted)",
        borderRadius: "10px",
        padding: "32px 28px",
        display: "flex",
        flexDirection: "column",
        gap: "16px",
        boxShadow: "0 16px 48px rgba(0,0,0,.25)",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
        <span
          style={{
            fontFamily: "var(--vm-font-display)",
            fontWeight: "800",
            fontSize: "22px",
            color: "var(--vm-deep-teal)",
          }}
        >
          vacamuerta<span style={{ color: "var(--vm-yellow-text)" }}>.co</span>
        </span>
        {!sinInsignia && (
          <span
            style={{
              height: "22px",
              padding: "0 8px",
              borderRadius: "4px",
              background: "var(--vm-ink)",
              color: "var(--vm-on-dark)",
              fontSize: "11px",
              fontWeight: "700",
              letterSpacing: ".06em",
              textTransform: "uppercase",
              display: "inline-flex",
              alignItems: "center",
            }}
          >
            BackOffice
          </span>
        )}
      </div>
      <h1 id={id} style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "26px", margin: "0" }}>
        {titulo}
      </h1>
      {children}
    </section>
  );
}

/** Formulario de la tarjeta: sus hijos son los mismos ítems del contenedor del prototipo (gap 16). */
export const estiloFormulario: CSSProperties = { display: "flex", flexDirection: "column", gap: "16px", margin: "0" };

export const estiloBotonPrimario: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px",
  padding: "0 14px",
  borderRadius: "6px",
  font: "inherit",
  fontWeight: "700",
  cursor: "pointer",
  textDecoration: "none",
  whiteSpace: "nowrap",
  border: "0",
  background: "var(--vm-deep-teal)",
  color: "var(--vm-on-dark)",
  minHeight: "48px",
  fontSize: "15px",
};

export function BotonBo({
  children,
  ocupado,
  tipo = "submit",
  deshabilitado,
}: {
  children: ReactNode;
  ocupado?: boolean;
  tipo?: "submit" | "button";
  deshabilitado?: boolean;
}) {
  return (
    <button
      type={tipo}
      aria-busy={ocupado ? "true" : "false"}
      disabled={deshabilitado || ocupado}
      style={estiloBotonPrimario}
    >
      {children}
    </button>
  );
}

/** Campo con etiqueta, «*» + «(obligatorio)» y error enlazado con aria-describedby. */
export function CampoBo({
  id,
  etiqueta,
  nombre,
  tipo = "text",
  autoComplete,
  placeholder,
  valor,
  error,
  autoFocus,
  claseInput,
  estiloInput,
  inputMode,
  maxLength,
}: {
  id: string;
  etiqueta: string;
  nombre: string;
  tipo?: "text" | "email" | "password";
  autoComplete?: string;
  placeholder?: string;
  valor?: string;
  error?: string;
  autoFocus?: boolean;
  /** Clases extra del input (el código de verificación lleva `num`). */
  claseInput?: string;
  estiloInput?: CSSProperties;
  inputMode?: "numeric";
  maxLength?: number;
}) {
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
      <span className="lbl">
        {etiqueta}{" "}
        <span className="req" aria-hidden="true">
          *
        </span>
        <span className="sr"> (obligatorio)</span>
      </span>
      <input
        className={claseInput ? `fld ${claseInput}` : "fld"}
        id={id}
        name={nombre}
        type={tipo}
        autoComplete={autoComplete}
        inputMode={inputMode}
        maxLength={maxLength}
        style={estiloInput}
        placeholder={placeholder}
        defaultValue={valor}
        autoFocus={autoFocus}
        aria-invalid={error ? "true" : "false"}
        aria-describedby={error ? `e-${id}` : undefined}
        spellCheck={false}
        autoCapitalize="none"
      />
      <ErrorCampo id={`e-${id}`} mensaje={error} />
    </label>
  );
}

/** Mensaje de resultado en rojo (credenciales, demasiados intentos): `role="alert"` del prototipo. */
export function MensajeError({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      style={{
        padding: "12px 14px",
        borderRadius: "8px",
        background: "var(--vm-danger-bg)",
        color: "var(--vm-danger)",
        fontSize: "14px",
        fontWeight: "600",
      }}
    >
      {children}
    </div>
  );
}

/** Confirmación en verde (`role="status"` del prototipo). */
export function MensajeExito({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      style={{
        padding: "12px 14px",
        borderRadius: "8px",
        background: "var(--vm-mint)",
        color: "var(--vm-deep-teal)",
        fontSize: "14px",
        fontWeight: "600",
      }}
    >
      {children}
    </div>
  );
}

/** Texto de ayuda (.hint) sin margen, como en el prototipo. */
export function Ayuda({ children }: { children: ReactNode }) {
  return (
    <p className="hint" style={{ margin: "0" }}>
      {children}
    </p>
  );
}

/** Texto corriente de la tarjeta (14 px). */
export function Parrafo({ children }: { children: ReactNode }) {
  return <p style={{ margin: "0", fontSize: "14px", lineHeight: "1.5" }}>{children}</p>;
}
