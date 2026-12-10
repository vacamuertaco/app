import type { CSSProperties } from "react";

/**
 * Logo de «Mi empresa» dentro de la caja de iniciales de las tarjetas y la ficha.
 * La URL ya viene filtrada por `logoPublico` (Storage de este Supabase, nunca de un aviso
 * confidencial). Es decorativo: el nombre de la empresa está escrito al lado.
 */
export function LogoEmpresa({ src }: { src: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- imagen del Storage ya validada; sin optimizador
    <img src={src} alt="" loading="lazy" decoding="async" style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }} />
  );
}

/** Estilos que cambian en la caja cuando hay logo: fondo blanco y borde suave (tokens). */
export const CAJA_CON_LOGO: CSSProperties = {
  background: "var(--vm-on-dark)",
  border: "1px solid var(--vm-on-dark-muted)",
  overflow: "hidden",
  padding: "4px",
};
