import type { CSSProperties } from "react";
import { css } from "@vm/ui/diseno";
import type { EstadoInteresado } from "@/lib/contactos/interesados-filtros";
import type { TonoChip } from "@/lib/contactos/interesados-vista";

/** Valores de Interesados.dc.html (chip, botones, alerta), con los colores pasados a tokens. */

const TONO: Record<TonoChip, [string, string]> = {
  danger: ["var(--vm-danger)", "var(--vm-danger-bg)"],
  warning: ["var(--vm-warning)", "var(--vm-warning-bg)"],
  info: ["var(--vm-info)", "var(--vm-info-bg)"],
  neutral: ["var(--vm-slate)", "var(--vm-mist)"],
  success: ["var(--vm-deep-teal)", "var(--vm-mint)"],
};

/** `chip()` del prototipo: rectángulo de 24 px (medio del contacto). */
export const estiloChip = (t: TonoChip): CSSProperties =>
  css(
    `height: 24px; padding: 0 9px; border-radius: 4px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; white-space: nowrap; color: ${TONO[t][0]}; background: ${TONO[t][1]};`,
  );

/** Píldora de estado de la fila (la de «Nuevo» es la del diseño; las otras dos usan sus mismas medidas). */
export const estiloPildora = (e: EstadoInteresado): CSSProperties => {
  const [color, fondo] =
    e === "nuevo"
      ? ["var(--vm-on-dark)", "var(--vm-teal)"]
      : e === "respondido"
        ? ["var(--vm-deep-teal)", "var(--vm-mint)"]
        : ["var(--vm-slate)", "var(--vm-mist)"];
  return css(
    `height: 22px; padding: 0 8px; border-radius: 999px; background: ${fondo}; color: ${color}; font-size: 11px; font-weight: 700; display: inline-flex; align-items: center;`,
  );
};

/** Botón de contorno (.btn-g del diseño). */
export const estiloBotonContorno: CSSProperties = css(
  "min-height: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 22px; border-radius: 8px; border: 1.5px solid var(--vm-deep-teal); background: var(--vm-on-dark); color: var(--vm-deep-teal); font: inherit; font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer;",
);

/** Botón principal amarillo. */
export const estiloBotonAmarillo: CSSProperties = css(
  "min-height: 48px; display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 0 22px; border: 0; border-radius: 8px; background: var(--vm-yellow); color: var(--vm-ink); font: inherit; font-size: 15px; font-weight: 700; text-decoration: none; cursor: pointer;",
);

export const ESTILO_ALERTA: CSSProperties = css(
  "display: flex; flex-wrap: wrap; align-items: center; gap: 10px 14px; padding: 14px 16px; border-radius: 12px; border: 1px solid var(--vm-danger-border); background: var(--vm-danger-soft);",
);
