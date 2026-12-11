import { msg } from "./mensajes";
import { htmlACuerpo, cuerpoAHtml } from "./notas-cuerpo";

/**
 * Reglas de una nota del BackOffice (BONotaEditor.dc.html, BONotas.dc.html). Las usan el editor (en
 * el navegador, para marcar los campos) y las server actions (para volver a validar todo): lo que
 * llega del navegador no se confía. Las mismas reglas, además, las exige la base (`nota_publicable`).
 */

export type EstadoNota = "borrador" | "publicada";

/** Datos de la imagen principal que el editor muestra («1600 × 900 · 420 KB»). */
export interface ImagenNotaMeta {
  nombre: string;
  ancho: number;
  alto: number;
  bytes: number;
}

/** Lo que carga el editor, tal cual lo escribe la persona (todo texto). */
export interface EntradaNota {
  titulo: string;
  bajada: string;
  /** Slug de la sección (el tema); vacío si no eligió. */
  seccion: string;
  /** Texto del textarea (ver notas-cuerpo.ts). */
  cuerpo: string;
  imagenUrl: string;
  imagenMeta: ImagenNotaMeta | null;
  alt: string;
  credito: string;
  fuente: string;
  fuenteUrl: string;
  estado: EstadoNota;
  destacada: boolean;
  /** «» o «1»…«5». */
  orden: string;
  /** Día en hora de Argentina, `AAAA-MM-DD`. */
  fecha: string;
}

export type CampoNota =
  | "titulo"
  | "bajada"
  | "seccion"
  | "cuerpo"
  | "alt"
  | "credito"
  | "fuente"
  | "fuenteUrl"
  | "orden"
  | "fecha";

/** Orden en el que el editor muestra los errores y los lista en el resumen. */
export const CAMPOS_NOTA: readonly CampoNota[] = [
  "titulo",
  "bajada",
  "seccion",
  "cuerpo",
  "alt",
  "credito",
  "fuente",
  "fuenteUrl",
  "orden",
  "fecha",
];

/** Cómo se nombra cada campo en «Faltan datos para publicar: …» (BONotaEditor, `NAMES`). */
export const NOMBRE_CAMPO_NOTA: Record<CampoNota, string> = {
  titulo: "título",
  bajada: "bajada",
  seccion: "tema",
  cuerpo: "cuerpo",
  alt: "texto alternativo",
  credito: "crédito de la imagen",
  fuente: "fuente",
  fuenteUrl: "enlace a la fuente",
  orden: "orden en la Home",
  fecha: "fecha de publicación",
};

/** Con artículo, para «Para publicar «X» falta la fuente.» (BONotas, `ACTS`). */
const FALTA_CAMPO_NOTA: Record<CampoNota, string> = {
  titulo: "el título",
  bajada: "la bajada",
  seccion: "el tema",
  cuerpo: "el cuerpo",
  alt: "el texto alternativo de la imagen",
  credito: "el crédito de la imagen",
  fuente: "la fuente",
  fuenteUrl: "el enlace a la fuente",
  orden: "el orden en la Home",
  fecha: "la fecha",
};

export const LIMITES_NOTA = {
  titulo: { min: 10, max: 120 },
  bajada: { min: 20, max: 220 },
  cuerpoMinimo: 300,
  /** Tope del HTML guardado (`nota.cuerpo_html`). */
  cuerpoHtmlMaximo: 60000,
  alt: { min: 10, max: 200 },
  credito: { max: 120 },
  fuente: { min: 3, max: 120 },
  fuenteUrlMaximo: 500,
  nombreImagenMaximo: 100,
} as const;

/** Largo como lo cuenta la base (`char_length`: caracteres, no unidades UTF-16). */
const largo = (s: string) => [...s.trim()].length;

/** Mismo patrón que `nota.fuente_url` en la base: https, un punto, sin espacios. */
export const RE_ENLACE_NOTA = /^https:\/\/\S+\.\S+$/;

const maximo = (n: number) => msg("notaMaximo").replace("{n}", String(n));

export type ErroresNota = Partial<Record<CampoNota, string>>;

/** Valida un día `AAAA-MM-DD` (que exista en el calendario). */
export function fechaValida(f: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(f);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.getUTCFullYear() === Number(m[1]) && d.getUTCMonth() === Number(m[2]) - 1 && d.getUTCDate() === Number(m[3]);
}

/**
 * Errores por campo. Con `estado = "borrador"` alcanza con el título (más lo que ya se escribió y
 * tiene que ser válido: imagen con texto alternativo, enlace https, orden si es destacada).
 * Con `"publicada"` hace falta todo lo del diseño. Mismos textos y mismas reglas que BONotaEditor.
 */
export function validarNota(e: EntradaNota): ErroresNota {
  const publica = e.estado === "publicada";
  const err: ErroresNota = {};
  const titulo = largo(e.titulo);
  if (titulo < LIMITES_NOTA.titulo.min) err.titulo = msg("notaTituloRango");
  else if (titulo > LIMITES_NOTA.titulo.max) err.titulo = msg("notaTituloMaximo");

  const bajada = largo(e.bajada);
  if (publica ? bajada < LIMITES_NOTA.bajada.min || bajada > LIMITES_NOTA.bajada.max : bajada > LIMITES_NOTA.bajada.max) {
    err.bajada = msg("notaBajadaRango");
  }
  if (publica && e.seccion === "") err.seccion = msg("notaTema");

  const cuerpo = largo(e.cuerpo);
  if (publica && cuerpo < LIMITES_NOTA.cuerpoMinimo) err.cuerpo = msg("notaCuerpoMinimo");
  else if (cuerpoAHtml(e.cuerpo).length > LIMITES_NOTA.cuerpoHtmlMaximo) err.cuerpo = msg("notaCuerpoMaximo");

  if (e.imagenUrl !== "") {
    const alt = largo(e.alt);
    if (alt < LIMITES_NOTA.alt.min) err.alt = msg("notaAltMinimo");
    else if (alt > LIMITES_NOTA.alt.max) err.alt = maximo(LIMITES_NOTA.alt.max);
  }
  if (largo(e.credito) > LIMITES_NOTA.credito.max) err.credito = maximo(LIMITES_NOTA.credito.max);

  const fuente = largo(e.fuente);
  if (publica && fuente < LIMITES_NOTA.fuente.min) err.fuente = msg("notaFuente");
  else if (fuente > LIMITES_NOTA.fuente.max) err.fuente = maximo(LIMITES_NOTA.fuente.max);

  const url = e.fuenteUrl.trim();
  if (url !== "" && (!RE_ENLACE_NOTA.test(url) || url.length > LIMITES_NOTA.fuenteUrlMaximo)) err.fuenteUrl = msg("notaEnlace");

  if (e.destacada && !/^[1-5]$/.test(e.orden)) err.orden = msg("notaOrden");
  if (e.fecha !== "" && !fechaValida(e.fecha)) err.fecha = msg("notaFecha");
  return err;
}

/** Los campos con error, en el orden del formulario. */
export const camposConError = (errores: ErroresNota): CampoNota[] => CAMPOS_NOTA.filter((c) => errores[c]);

/** «título, bajada, tema.» — el resumen «Faltan datos para publicar: …». */
export function resumenErrores(errores: ErroresNota): string {
  return `${camposConError(errores).map((c) => NOMBRE_CAMPO_NOTA[c]).join(", ")}.`;
}

/**
 * «Para publicar «X» falta la fuente. Completala en el editor.» (BONotas). Con más de un faltante:
 * «falta el tema y la fuente», «falta el tema, la bajada y la fuente».
 */
export function mensajePublicarFalta(titulo: string, faltan: readonly CampoNota[]): string {
  const nombres = faltan.map((c) => FALTA_CAMPO_NOTA[c]);
  const lista = nombres.length <= 1 ? (nombres[0] ?? "") : `${nombres.slice(0, -1).join(", ")} y ${nombres[nombres.length - 1]}`;
  return msg("notaPublicarFalta").replace("{titulo}", titulo).replace("{falta}", lista);
}

/** Una nota como la guarda la base. */
export interface NotaGuardada {
  titulo: string;
  bajada: string | null;
  cuerpo_html: string | null;
  seccion: string | null;
  imagen_url: string | null;
  imagen_alt: string | null;
  imagen_credito: string | null;
  fuente_nombre: string | null;
  fuente_url: string | null;
  destacada: boolean;
  orden_home: number | null;
}

/**
 * Qué le falta a una nota guardada para publicarla (desde el listado). Mismas reglas que el editor
 * con `estado = "publicada"`; el cuerpo se mide como texto, igual que en el editor.
 */
export function faltantesParaPublicar(n: NotaGuardada): CampoNota[] {
  const errores = validarNota({
    titulo: n.titulo,
    bajada: n.bajada ?? "",
    seccion: n.seccion ?? "",
    cuerpo: htmlACuerpo(n.cuerpo_html).texto,
    imagenUrl: n.imagen_url ?? "",
    imagenMeta: null,
    alt: n.imagen_alt ?? "",
    credito: n.imagen_credito ?? "",
    fuente: n.fuente_nombre ?? "",
    fuenteUrl: n.fuente_url ?? "",
    estado: "publicada",
    destacada: n.destacada,
    orden: n.orden_home ? String(n.orden_home) : "",
    fecha: "",
  });
  return camposConError(errores);
}

// ---------------------------------------------------------------------------------------------
// Fechas (siempre en hora de Argentina)
// ---------------------------------------------------------------------------------------------

export const ZONA_NOTAS = "America/Argentina/Buenos_Aires";

const formatoDia = new Intl.DateTimeFormat("en-CA", {
  timeZone: ZONA_NOTAS,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** El día `AAAA-MM-DD` de un instante, en hora de Argentina. */
export function diaEnArgentina(instante: Date | string): string {
  const d = typeof instante === "string" ? new Date(instante) : instante;
  if (Number.isNaN(d.getTime())) return "";
  return formatoDia.format(d);
}

/** `AAAA-MM-DD` → `dd/mm/aaaa` (BONotas, columna «Fecha»). */
export function fechaCorta(dia: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
}

/** ¿Esa publicación todavía no llegó? (se publica sola cuando llega el día) */
export function esFutura(publicadaEn: string | null, ahora: Date = new Date()): boolean {
  if (!publicadaEn) return false;
  const t = new Date(publicadaEn).getTime();
  return Number.isFinite(t) && t > ahora.getTime();
}

// ---------------------------------------------------------------------------------------------
// Orden en la Home
// ---------------------------------------------------------------------------------------------

export interface DestacadaHome {
  id: number;
  titulo: string;
  orden: number;
}

export interface MovimientoHome {
  id: number;
  titulo: string;
  de: number;
  /** Lugar nuevo; `null` si deja de ser destacada. */
  a: number | null;
}

/**
 * Qué pasa con las demás si una nota (`idActual`, o ninguna si es nueva) se pone en el lugar
 * `orden`: la que lo ocupa pasa al siguiente, y así hasta el primer lugar libre; si del `orden` al 5
 * está todo ocupado, la del 5 deja de ser destacada. Es el mismo algoritmo que la base
 * (`privado.nota_colocar_en_home`), para mostrar el aviso antes de guardar.
 */
export function movimientosHome(destacadas: readonly DestacadaHome[], idActual: number | null, orden: number): MovimientoHome[] {
  if (!Number.isInteger(orden) || orden < 1 || orden > 5) return [];
  const otras = destacadas.filter((d) => d.id !== idActual);
  const ocupado = new Set(otras.map((d) => d.orden));
  let libre: number | null = null;
  for (let s = orden; s <= 5; s++) {
    if (!ocupado.has(s)) {
      libre = s;
      break;
    }
  }
  const mov: MovimientoHome[] = [];
  const hasta = libre ?? 5;
  for (const d of otras.filter((x) => x.orden >= orden && x.orden < hasta).sort((a, b) => a.orden - b.orden)) {
    mov.push({ id: d.id, titulo: d.titulo, de: d.orden, a: d.orden + 1 });
  }
  if (libre === null) {
    const quitada = otras.find((d) => d.orden === 5);
    if (quitada) mov.push({ id: quitada.id, titulo: quitada.titulo, de: 5, a: null });
  }
  return mov;
}

/** La ayuda del campo «Orden en la Home» (BONotaEditor, `ordHint`). */
export function ayudaOrdenHome(destacadas: readonly DestacadaHome[], idActual: number | null, orden: string): string {
  const n = Number(orden);
  const mov = /^[1-5]$/.test(orden) ? movimientosHome(destacadas, idActual, n) : [];
  const primero = mov.find((m) => m.de === n);
  if (!primero) return msg("notaOrdenAyuda");
  const partes: string[] = [];
  if (primero.a !== null) {
    partes.push(msg("notaOrdenOcupado").replace("{titulo}", primero.titulo).replace("{n}", String(n)).replace("{m}", String(primero.a)));
  }
  if (mov.filter((m) => m.a !== null).length > 1) partes.push(msg("notaOrdenCadena"));
  const quitada = mov.find((m) => m.a === null);
  if (quitada) partes.push(msg("notaOrdenQuita").replace("{titulo}", quitada.titulo));
  return partes.join(" ");
}
