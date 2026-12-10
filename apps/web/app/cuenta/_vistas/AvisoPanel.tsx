import type { CSSProperties } from "react";

/**
 * Aviso del panel tras una acción (guardar, logo, verificación). Es el aviso de Mis avisos, Pagos y
 * Notificaciones del diseño (`role="status"`, barra deep-teal, ✓ en círculo mint, «Cerrar aviso»), más la
 * variante de error: el diseño no define un aviso de error para acciones, así que usa el patrón de error
 * de Mis avisos (danger-soft, borde danger-border, ícono de exclamación) con el mismo armado.
 *
 * Accesibilidad:
 * - Las dos regiones vivas están siempre en el DOM (un `role` agregado junto con su contenido no siempre
 *   se anuncia). El éxito va en `status` (cortés) y el error en `alert` (inmediato).
 * - Cada aviso se monta con `key` propia: dos mensajes iguales seguidos se vuelven a anunciar.
 * - No depende del color: ícono distinto (✓ o !) y texto.
 * - No se cierra solo (WCAG 2.2.1): se cierra con el botón, o al editar el formulario si era de «guardar».
 */

export type TipoAviso = "exito" | "error";
export type OrigenAviso = "datos" | "logo" | "verificacion";

export interface AvisoDatos {
  tipo: TipoAviso;
  texto: string;
  origen: OrigenAviso;
  /** Cambia en cada aviso (aunque el texto sea el mismo). */
  id: number;
}

const CAJA: CSSProperties = {
  display: "flex",
  flexWrap: "wrap",
  alignItems: "center",
  gap: "8px 14px",
  padding: "12px 16px",
  borderRadius: "12px",
  fontSize: "15px",
  pointerEvents: "auto",
  boxShadow: "0 8px 24px rgba(4,47,52,.18)",
};

const ICONO: CSSProperties = {
  width: "26px",
  height: "26px",
  borderRadius: "50%",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  fontWeight: "800",
  flex: "0 0 auto",
};

function Aviso({ aviso, onCerrar }: { aviso: AvisoDatos; onCerrar: () => void }) {
  const error = aviso.tipo === "error";
  return (
    <div
      data-aviso={aviso.tipo}
      style={{
        ...CAJA,
        ...(error
          ? { background: "var(--vm-danger-soft)", border: "1px solid var(--vm-danger-border)", color: "var(--vm-ink)" }
          : { background: "var(--vm-deep-teal)", color: "var(--vm-on-dark)" }),
      }}
    >
      <span
        aria-hidden="true"
        style={{
          ...ICONO,
          ...(error
            ? { background: "var(--vm-danger)", color: "var(--vm-on-dark)" }
            : { background: "var(--vm-mint)", color: "var(--vm-deep-teal)" }),
        }}
      >
        {error ? "!" : "✓"}
      </span>
      <span style={{ flex: "1 1 240px", fontWeight: "600" }}>{aviso.texto}</span>
      <button
        type="button"
        onClick={onCerrar}
        aria-label="Cerrar aviso"
        style={{
          width: "40px",
          height: "40px",
          border: "0",
          borderRadius: "8px",
          background: "transparent",
          color: error ? "var(--vm-ink)" : "var(--vm-on-dark)",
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

/**
 * Se coloca dentro de un contenedor con `position: sticky` o `relative` (la barra de guardado): el aviso
 * flota justo encima, siempre a la vista, y no mueve nada de la pantalla cuando aparece.
 */
export function RegionAvisos({ aviso, onCerrar }: { aviso: AvisoDatos | null; onCerrar: () => void }) {
  return (
    <div
      style={{
        position: "absolute",
        left: "16px",
        right: "16px",
        bottom: "calc(100% + 12px)",
        maxWidth: "760px",
        pointerEvents: "none",
      }}
    >
      <div role="status">{aviso?.tipo === "exito" && <Aviso key={aviso.id} aviso={aviso} onCerrar={onCerrar} />}</div>
      <div role="alert">{aviso?.tipo === "error" && <Aviso key={aviso.id} aviso={aviso} onCerrar={onCerrar} />}</div>
    </div>
  );
}
