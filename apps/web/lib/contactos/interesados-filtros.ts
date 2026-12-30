/**
 * Lo puro de la bandeja de Interesados (T63): filtros desde la URL, cursor de paginación, fechas y
 * enlaces. Sin acceso a la base ni a servidor, así que se prueba sin mocks.
 */

export const POR_PAGINA_INTERESADOS = 20;
export const LARGO_MAXIMO_BUSQUEDA = 80;

export const ESTADOS_INTERESADO = ["nuevo", "respondido", "archivado"] as const;
export type EstadoInteresado = (typeof ESTADOS_INTERESADO)[number];
export const esEstadoInteresado = (v: unknown): v is EstadoInteresado =>
  typeof v === "string" && (ESTADOS_INTERESADO as readonly string[]).includes(v);

/** Texto de cada estado en la fila, el filtro y el panel (PRD §7.7: Nuevo, Respondido, Archivado). */
export const ETIQUETA_ESTADO: Record<EstadoInteresado, string> = {
  nuevo: "Nuevo",
  respondido: "Respondido",
  archivado: "Archivado",
};

export interface FiltrosInteresados {
  /** Slug de la sección (empleos, inmuebles…). La página lo traduce a su id. */
  categoria?: string;
  aviso?: number;
  estado?: EstadoInteresado;
  q?: string;
}

type Parametros = Record<string, string | string[] | undefined>;
const uno = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);

/** Entero positivo seguro, o undefined (la URL la escribe cualquiera). */
export function enteroPositivo(v: string | string[] | undefined): number | undefined {
  const s = uno(v);
  if (!s || !/^[0-9]{1,15}$/.test(s)) return undefined;
  const n = Number(s);
  return Number.isSafeInteger(n) && n > 0 ? n : undefined;
}

/** Texto de búsqueda: sin caracteres de control, espacios colapsados y con tope de largo. */
export function limpiarBusqueda(v: string | string[] | undefined): string | undefined {
  const s = uno(v);
  if (!s) return undefined;
  // eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
  const t = s.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim().slice(0, LARGO_MAXIMO_BUSQUEDA);
  return t || undefined;
}

export function leerFiltros(sp: Parametros): FiltrosInteresados {
  const categoria = uno(sp.categoria);
  const estado = uno(sp.estado);
  return {
    categoria: categoria && /^[a-z0-9-]{1,40}$/.test(categoria) ? categoria : undefined,
    aviso: enteroPositivo(sp.aviso),
    estado: esEstadoInteresado(estado) ? estado : undefined,
    q: limpiarBusqueda(sp.q),
  };
}

export const hayFiltros = (f: FiltrosInteresados) => Boolean(f.categoria || f.aviso || f.estado || f.q);

/* ------------------------------------------------------------------ cursor */

export interface CursorInteresados {
  /** `creado_en` tal como lo devuelve la base (conserva los microsegundos). */
  creado: string;
  id: number;
}

const RE_FECHA_BASE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d{1,6})?(Z|[+-]\d{2}(:?\d{2})?)$/;

export function codificarCursor(c: CursorInteresados): string {
  return Buffer.from(`${c.creado}|${c.id}`, "utf8").toString("base64url");
}

/** Cursor que viene de la URL: cualquier cosa que no sea un cursor válido es «sin cursor». */
export function decodificarCursor(v: string | string[] | undefined): CursorInteresados | undefined {
  const s = uno(v);
  if (!s || s.length > 120 || !/^[A-Za-z0-9_-]+$/.test(s)) return undefined;
  let texto: string;
  try {
    texto = Buffer.from(s, "base64url").toString("utf8");
  } catch {
    return undefined;
  }
  const [creado, id, resto] = texto.split("|");
  if (resto !== undefined || !creado || !RE_FECHA_BASE.test(creado) || Number.isNaN(Date.parse(creado))) return undefined;
  const n = enteroPositivo(id);
  return n ? { creado, id: n } : undefined;
}

/* ------------------------------------------------------------------ enlaces */

/** Query string de la bandeja (sin `?`). Lo vacío no se escribe; el orden es fijo para que no cambie la caché. */
export function consultaInteresados(
  f: FiltrosInteresados,
  extra: { ver?: number; cursor?: string } = {},
): string {
  const p = new URLSearchParams();
  if (f.categoria) p.set("categoria", f.categoria);
  if (f.aviso) p.set("aviso", String(f.aviso));
  if (f.estado) p.set("estado", f.estado);
  if (f.q) p.set("q", f.q);
  if (extra.cursor) p.set("cursor", extra.cursor);
  if (extra.ver) p.set("ver", String(extra.ver));
  return p.toString();
}

export function hrefInteresados(f: FiltrosInteresados, extra: { ver?: number; cursor?: string } = {}): string {
  const q = consultaInteresados(f, extra);
  return q ? `/cuenta/interesados?${q}` : "/cuenta/interesados";
}

/* ------------------------------------------------------------------ presentación */

/** Iniciales para el círculo: primera letra de las dos primeras palabras (diseño: «Lucas Ferreyra» → «LF»). */
export function inicialesDe(nombre: string): string {
  const letras = nombre
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => Array.from(w)[0] ?? "")
    .join("")
    .toUpperCase();
  return letras || "?";
}

const ZONA = "America/Argentina/Buenos_Aires";
const dia = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: ZONA, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const hora = (d: Date) =>
  new Intl.DateTimeFormat("es-AR", { timeZone: ZONA, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);

/**
 * Fecha como en el diseño: «Hoy, 10:42», «Ayer, 16:30» y, antes, «02/12/2026». En hora argentina
 * (el servidor corre en UTC). `ahora` se pasa para poder probarlo.
 */
export function fechaInteresado(iso: string, ahora: Date): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const d1 = dia(d);
  if (d1 === dia(ahora)) return `Hoy, ${hora(d)}`;
  if (d1 === dia(new Date(ahora.getTime() - 86_400_000))) return `Ayer, ${hora(d)}`;
  const [a, m, dd] = d1.split("-");
  return `${dd}/${m}/${a}`;
}

/** «1 interesado» / «7 interesados» (diseño: countTxt). */
export const contarInteresados = (n: number) => `${n.toLocaleString("es-AR")} ${n === 1 ? "interesado" : "interesados"}`;
