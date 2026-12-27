import type { CSSProperties } from "react";

/**
 * Marca vacamuerta.co · Línea E (manual de marca, 26/12/2026).
 * Siempre el SVG oficial: no se redibuja ni se escribe con tipografía.
 * - `inverso`: fondos oscuros (Deep Teal y Charcoal).
 * - `color`: fondos claros.
 * Los archivos viven en `public/marca/` de cada app (`apps/web` y `apps/admin`).
 */
export const MARCA_SRC = {
  inverso: "/marca/vacamuerta-E_horizontal_inverso.svg",
  color: "/marca/vacamuerta-E_horizontal_color.svg",
} as const;

/** Proporción del logo horizontal (viewBox 1307 × 196). */
const PROPORCION = 1307 / 196;
/** Ancho mínimo del logo horizontal según el manual. */
const ANCHO_MINIMO = 120;

export function ImagenMarca({
  variante,
  alto,
  alt = "",
  className,
  style,
}: {
  variante: keyof typeof MARCA_SRC;
  /** Alto en px: 36 en encabezados de escritorio, 28 en celular. */
  alto: number;
  /** Vacío cuando el enlace que la contiene ya tiene `aria-label`. */
  alt?: string;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <img
      src={MARCA_SRC[variante]}
      alt={alt}
      width={Math.round(alto * PROPORCION)}
      height={alto}
      className={className}
      style={{ display: "block", height: `${alto}px`, width: "auto", minWidth: `${ANCHO_MINIMO}px`, ...style }}
    />
  );
}

/** Estilo del enlace que contiene el logo: sin tipografía, solo la imagen. */
export const estiloEnlaceMarca: CSSProperties = {
  display: "inline-flex",
  flex: "0 0 auto",
  lineHeight: "0",
  textDecoration: "none",
};
