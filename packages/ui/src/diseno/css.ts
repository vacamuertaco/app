import type { CSSProperties } from "react";

/**
 * Convierte una lista de declaraciones CSS («height: 44px; color: var(--vm-ink)») en un objeto de
 * estilo de React. Las pantallas del diseño arman algunos estilos como texto según el estado
 * (renderVals del prototipo); esto permite usarlos tal cual sin reescribirlos a mano.
 */
export function css(declaraciones: string | undefined | null): CSSProperties {
  const estilo: Record<string, string> = {};
  if (!declaraciones) return estilo;
  let actual = "";
  let profundidad = 0;
  const partes: string[] = [];
  for (const c of declaraciones) {
    if (c === "(") profundidad++;
    if (c === ")") profundidad--;
    if (c === ";" && profundidad === 0) {
      partes.push(actual);
      actual = "";
    } else actual += c;
  }
  partes.push(actual);
  for (const parte of partes) {
    const i = parte.indexOf(":");
    if (i < 0) continue;
    const prop = parte.slice(0, i).trim();
    const valor = parte.slice(i + 1).trim();
    if (!prop || !valor) continue;
    const clave = prop.startsWith("--") ? prop : prop.replace(/-([a-z])/g, (_, l: string) => l.toUpperCase());
    estilo[clave] = valor;
  }
  return estilo as CSSProperties;
}
