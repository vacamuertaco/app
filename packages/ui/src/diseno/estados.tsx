import type { CSSProperties, ElementType, ReactNode } from "react";

/**
 * Estados vacío / cargando / error y botones de los listados del sitio, portados de
 * Empleos.dc.html (sc-if isEmpty / isLoading / isError) y Main.dc.html (chips de búsquedas
 * frecuentes). Mismos valores que el diseño; las clases .btn-y, .btn-g, .chip y .sk vienen de los
 * estilos de la pantalla.
 */

const sBotonBase: CSSProperties = {
  height: "48px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "0 22px",
  borderRadius: "8px",
  font: "inherit",
  fontSize: "15px",
  fontWeight: "700",
  textDecoration: "none",
  cursor: "pointer",
};

/** Botón principal amarillo (.btn-y): «Publicar un aviso», «Reintentar». */
export const estiloBotonAmarillo: CSSProperties = {
  ...sBotonBase,
  border: "0",
  background: "var(--vm-yellow)",
  color: "var(--vm-ink)",
};

/** Botón secundario con borde (.btn-g): «Borrar filtros». */
export const estiloBotonContorno: CSSProperties = {
  ...sBotonBase,
  border: "1.5px solid var(--vm-deep-teal)",
  background: "var(--vm-on-dark)",
  color: "var(--vm-deep-teal)",
};

const sCirculo: CSSProperties = {
  width: "56px",
  height: "56px",
  borderRadius: "50%",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
};

const sTitulo: CSSProperties = {
  fontFamily: "var(--vm-font-display)",
  fontWeight: "700",
  fontSize: "22px",
  color: "var(--vm-ink)",
};

/** Vacío / sin resultados: caja con borde punteado, ícono, título, texto y acciones. */
export function EstadoVacio({ titulo, texto, acciones }: { titulo: string; texto?: ReactNode; acciones?: ReactNode }) {
  return (
    <div
      role="status"
      style={{
        padding: "48px 24px",
        border: "1px dashed var(--vm-line-strong)",
        borderRadius: "12px",
        background: "var(--vm-surface-alt)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
        textAlign: "center",
      }}
    >
      {" "}
      <span style={{ ...sCirculo, background: "var(--vm-mist)", color: "var(--vm-deep-teal)" }}>
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="7"></circle>
          <path d="M20 20l-4-4"></path>
          <path d="M8 11h6"></path>
        </svg>
      </span>{" "}
      <h3 style={sTitulo}>{titulo}</h3>{" "}
      {texto && (
        <>
          <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "480px" }}>
            {texto}
          </p>{" "}
        </>
      )}
      {acciones && (
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "4px" }}>
          {acciones}
        </div>
      )}
    </div>
  );
}

/** Cargando: esqueletos con la forma de una fila de aviso y texto oculto con role=status. */
export function EstadoCargando({ texto = "Cargando…", filas = 3 }: { texto?: string; filas?: number }) {
  return (
    <div aria-busy="true" style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {" "}
      <p className="sr" role="status">
        {texto}
      </p>{" "}
      {Array.from({ length: filas }, (_, i) => (
        <div
          key={i}
          style={{
            padding: "24px",
            border: "1px solid var(--vm-line)",
            borderRadius: "12px",
            background: "var(--vm-on-dark)",
            display: "grid",
            gridTemplateColumns: "56px minmax(0, 1fr)",
            gap: "20px",
          }}
        >
          <span className="sk" style={{ width: "56px", height: "56px", borderRadius: "12px" }}></span>
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <span className="sk" style={{ width: "30%", height: "14px" }}></span>
            <span className="sk" style={{ width: "70%", height: "22px" }}></span>
            <span className="sk" style={{ width: "45%", height: "14px" }}></span>
            <span className="sk" style={{ width: "60%", height: "14px" }}></span>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Error de servidor en un bloque de contenido, con acción de reintento. */
export function EstadoError({ titulo, texto, accion }: { titulo: string; texto?: ReactNode; accion?: ReactNode }) {
  return (
    <div
      role="alert"
      style={{
        padding: "40px 24px",
        borderRadius: "12px",
        border: "1px solid var(--vm-danger-border)",
        background: "var(--vm-danger-soft)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "12px",
        textAlign: "center",
      }}
    >
      {" "}
      <span style={{ ...sCirculo, background: "var(--vm-danger-bg)", color: "var(--vm-danger)" }}>
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9"></circle>
          <path d="M12 7v6M12 16.5v.5"></path>
        </svg>
      </span>{" "}
      <h3 style={sTitulo}>{titulo}</h3>{" "}
      {texto && (
        <>
          <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "460px" }}>
            {texto}
          </p>{" "}
        </>
      )}
      {accion}
    </div>
  );
}

/** Chip de búsqueda (Main.dc.html, «Búsquedas frecuentes»): píldora translúcida sobre el hero. */
export function ChipEnlace({
  Enlace = "a",
  href,
  children,
}: {
  Enlace?: ElementType;
  href: string;
  children: ReactNode;
}) {
  return (
    <Enlace
      className="chip"
      href={href}
      style={{
        height: "34px",
        display: "inline-flex",
        alignItems: "center",
        padding: "0 14px",
        borderRadius: "999px",
        border: "1px solid rgba(255,255,255,.24)",
        color: "var(--vm-on-dark)",
        textDecoration: "none",
        fontSize: "14px",
      }}
    >
      {children}
    </Enlace>
  );
}
