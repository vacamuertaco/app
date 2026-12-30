import { leerCursorId } from "./datos";

export type Parametros = Record<string, string | string[] | undefined>;

export const uno = (v: string | string[] | undefined): string => (typeof v === "string" ? v : "");
/** El valor si está en la lista; si no, vacío («Todos»). */
export const deLista = (v: string | string[] | undefined, lista: readonly string[]): string => (lista.includes(uno(v)) ? uno(v) : "");

export const comunesDeUrl = (sp: Parametros) => ({
  q: uno(sp.q).trim().slice(0, 120),
  despues: leerCursorId(uno(sp.despues)),
  antes: leerCursorId(uno(sp.antes)),
});

/** Dirección de la página anterior o siguiente, con los mismos filtros. */
export function hrefPagina(ruta: string, filtros: Record<string, string>, clave: "despues" | "antes", cursor: number | null): string | null {
  if (cursor === null) return null;
  const p = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v));
  p.set(clave, String(cursor));
  return `${ruta}?${p.toString()}`;
}

const formatoHora = new Intl.DateTimeFormat("es-AR", {
  timeZone: "America/Argentina/Buenos_Aires",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
/** `05/12/2026 09:30`, hora de Argentina (BOReportes, columna «Fecha»). */
export const fechaHora = (instante: string): string => formatoHora.format(new Date(instante)).replace(",", "");
