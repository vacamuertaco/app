import type { CSSProperties } from "react";

/*
 * Estilos repetidos de BONotas, BONotaEditor, BOPublicaciones y BOReportes (.dc.html) (el objeto BS del script y los chips),
 * con tokens en vez de colores sueltos.
 */

const base: CSSProperties = {
  minHeight: "44px",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "6px",
  padding: "0 14px",
  borderRadius: "6px",
  font: "inherit",
  fontSize: "14px",
  fontWeight: 700,
  cursor: "pointer",
  textDecoration: "none",
  whiteSpace: "nowrap",
};

export const BS = {
  /** Botón oscuro («Publicar», «Guardar»). */
  d: { ...base, border: "0", background: "var(--vm-deep-teal)", color: "var(--vm-on-dark)" },
  /** Botón con contorno («Editar», «Cerrar», «Cancelar»). */
  g: { ...base, border: "1px solid var(--vm-line-strong)", background: "var(--vm-on-dark)", color: "var(--vm-deep-teal)" },
  /** «Eliminar». */
  r: { ...base, border: "1px solid var(--vm-danger)", background: "var(--vm-on-dark)", color: "var(--vm-danger)" },
  /** Confirmación de una acción destructiva. */
  rf: { ...base, border: "0", background: "var(--vm-danger)", color: "var(--vm-on-dark)" },
  /** «Nueva nota». */
  y: { ...base, border: "0", background: "var(--vm-yellow)", color: "var(--vm-ink)" },
} as const satisfies Record<string, CSSProperties>;

export type TonoBoton = keyof typeof BS;

const TONO_CHIP = {
  success: ["var(--vm-success)", "var(--vm-success-bg)"],
  neutral: ["var(--vm-neutral)", "var(--vm-neutral-bg)"],
  warning: ["var(--vm-warning)", "var(--vm-warning-bg)"],
  danger: ["var(--vm-danger)", "var(--vm-danger-bg)"],
  premium: ["var(--vm-premium)", "var(--vm-premium-bg)"],
  dest: ["var(--vm-dest)", "var(--vm-dest-bg)"],
} as const;

/** El chip de estado de la tabla. */
export function estiloChip(tono: keyof typeof TONO_CHIP): CSSProperties {
  const [color, fondo] = TONO_CHIP[tono];
  return {
    height: "22px",
    padding: "0 8px",
    borderRadius: "4px",
    fontSize: "12px",
    fontWeight: 700,
    display: "inline-flex",
    alignItems: "center",
    whiteSpace: "nowrap",
    color,
    background: fondo,
  };
}

/** Un botón apagado (paginación, acciones en curso). */
export const apagado: CSSProperties = { opacity: 0.5, cursor: "default" };
