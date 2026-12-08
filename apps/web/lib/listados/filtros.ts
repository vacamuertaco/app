/**
 * Filtros del listado de Empleos en la URL (compartibles): se leen, se validan y se vuelven a
 * escribir en un orden fijo. Puro: lo usan la página, la vista y las pruebas.
 *
 * `?q=soldador&localidad=anelo,zapala&rubro=petroleo-y-gas&jornada=completa&fecha=7&orden=salario&pagina=2`
 * Dentro de un filtro, O (lista separada por comas); entre filtros, Y (PRD §5.3.1).
 */

export const FILTROS_LISTA = ["localidad", "rubro", "experiencia", "jornada", "regimen", "presencialidad", "tipo"] as const;
export type FiltroLista = (typeof FILTROS_LISTA)[number];

export const FECHAS = ["hoy", "ayer", "7", "15", "30"] as const;
export type Fecha = (typeof FECHAS)[number];

/**
 * Orden del listado, como el selector del diseño. «Más relevantes» es el de por defecto: con
 * búsqueda, por coincidencia; sin búsqueda, la base usa el más reciente (con Premium y Destacado
 * primero desde la Fase 6, Q-09; hoy todos son Simple).
 */
export const ORDENES = ["relevancia", "recientes", "salario"] as const;
export const ETIQUETAS_ORDEN: Record<(typeof ORDENES)[number], string> = {
  relevancia: "Más relevantes",
  recientes: "Más recientes",
  salario: "Mayor salario",
};
export type Orden = (typeof ORDENES)[number];

/** 10 resultados iniciales y +10 con «Mostrar más avisos» (PRD §5.3). */
export const POR_PAGINA = 10;
/** Hasta dónde se puede pedir con `?pagina=n` (200 avisos en pantalla). */
export const MAX_PAGINA = 20;
const MAX_VALORES = 30;
const VALOR = /^[a-z0-9][a-z0-9_-]{0,79}$/;

export interface FiltrosEmpleo {
  q: string;
  listas: Record<FiltroLista, string[]>;
  fecha: Fecha | null;
  orden: Orden;
  pagina: number;
}

type Parametros = URLSearchParams | Record<string, string | string[] | undefined>;

function leer(p: Parametros, clave: string): string[] {
  if (p instanceof URLSearchParams) return p.getAll(clave);
  const v = p[clave];
  return v === undefined ? [] : Array.isArray(v) ? v : [v];
}

export function filtrosVacios(): FiltrosEmpleo {
  return {
    q: "",
    listas: Object.fromEntries(FILTROS_LISTA.map((f) => [f, []])) as unknown as Record<FiltroLista, string[]>,
    fecha: null,
    orden: "relevancia",
    pagina: 1,
  };
}

/** Lee los filtros de la URL. Lo que no es válido se ignora (nunca amplía la búsqueda ni rompe). */
export function leerFiltros(p: Parametros): FiltrosEmpleo {
  const f = filtrosVacios();
  f.q = (leer(p, "q")[0] ?? "").replace(/\s+/g, " ").trim().slice(0, 100);
  for (const clave of FILTROS_LISTA) {
    const valores = leer(p, clave)
      .flatMap((v) => v.split(","))
      .map((v) => v.trim().toLowerCase())
      .filter((v) => VALOR.test(v));
    f.listas[clave] = [...new Set(valores)].slice(0, MAX_VALORES);
  }
  const fecha = leer(p, "fecha")[0];
  f.fecha = (FECHAS as readonly string[]).includes(fecha ?? "") ? (fecha as Fecha) : null;
  const orden = leer(p, "orden")[0];
  f.orden = (ORDENES as readonly string[]).includes(orden ?? "") ? (orden as Orden) : "relevancia";
  const pagina = Number.parseInt(leer(p, "pagina")[0] ?? "", 10);
  f.pagina = Number.isFinite(pagina) ? Math.min(Math.max(pagina, 1), MAX_PAGINA) : 1;
  return f;
}

/** Query string en orden fijo (sin `?`). Vacía si no hay filtros. Sin la página, salvo que se pida. */
export function escribirFiltros(f: FiltrosEmpleo, { conPagina = false } = {}): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  for (const clave of FILTROS_LISTA) if (f.listas[clave].length) p.set(clave, f.listas[clave].join(","));
  if (f.fecha) p.set("fecha", f.fecha);
  if (f.orden !== "relevancia") p.set("orden", f.orden);
  if (conPagina && f.pagina > 1) p.set("pagina", String(f.pagina));
  return p.toString().replace(/%2C/g, ",");
}

/** Cantidad de filtros activos (la búsqueda cuenta como uno; PRD §5.3.1). */
export function cantidadFiltros(f: FiltrosEmpleo): number {
  return (f.q ? 1 : 0) + FILTROS_LISTA.reduce((n, c) => n + f.listas[c].length, 0) + (f.fecha ? 1 : 0);
}

/** Alterna un valor de un filtro de lista y vuelve a la primera página. */
export function alternar(f: FiltrosEmpleo, clave: FiltroLista, valor: string): FiltrosEmpleo {
  const actual = f.listas[clave];
  const listas = {
    ...f.listas,
    [clave]: actual.includes(valor) ? actual.filter((v) => v !== valor) : [...actual, valor],
  };
  return { ...f, listas, pagina: 1 };
}

/** Filtros para la base (jsonb de `listar_avisos` / `facetas_avisos`). */
export function filtrosBase(f: FiltrosEmpleo): Record<string, string[] | string> {
  const out: Record<string, string[] | string> = {};
  for (const clave of FILTROS_LISTA) if (f.listas[clave].length) out[clave] = f.listas[clave];
  if (f.fecha) out.fecha = f.fecha;
  return out;
}

/** Hay algo que hace que la página no sea la canónica (filtros, búsqueda, orden o página). */
export function esVariante(f: FiltrosEmpleo): boolean {
  return escribirFiltros(f, { conPagina: true }) !== "";
}
