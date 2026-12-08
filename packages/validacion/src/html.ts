/**
 * Saneado de la descripción de un aviso (PRD §6.3, «Editor de descripción»).
 *
 * Lista blanca: `p, h3, b, i, u, s, ul, ol, li, br`, SIEMPRE sin atributos. Los enlaces se quitan
 * (queda el texto), y lo que no está en la lista se desenvuelve. `script`, `style` y demás
 * contenedores activos se eliminan con todo su contenido. Todo el texto sale escapado, las
 * etiquetas salen balanceadas y los comentarios desaparecen.
 *
 * Sin dependencias a propósito: no se interpreta el HTML para mostrarlo, se reconstruye desde cero
 * con lo único permitido. El resultado cumple el control de la base (`aviso_descripcion_html_ok`):
 * todo `<` abre o cierra una etiqueta de la lista, sin atributos.
 */

export const ETIQUETAS_PERMITIDAS = ["p", "h3", "b", "i", "u", "s", "ul", "ol", "li", "br"] as const;
/** Las notas además usan `h2` como intertítulo (FichaNota.dc.html, control `nota_cuerpo_html_ok`). */
type Etiqueta = (typeof ETIQUETAS_PERMITIDAS)[number] | "h2";

/** Sinónimos que se normalizan a una etiqueta permitida (lo que pegan los editores comunes). */
const EQUIVALENTES: Record<string, Etiqueta> = {
  strong: "b",
  em: "i",
  del: "s",
  strike: "s",
  ins: "u",
  div: "p",
  h1: "h3",
  h2: "h3",
  h4: "h3",
  h5: "h3",
  h6: "h3",
};

/** Se eliminan con su contenido (código, estilos, contenido embebido o no visible). */
const ELIMINAR_CON_CONTENIDO = new Set([
  "script",
  "style",
  "iframe",
  "frame",
  "frameset",
  "object",
  "embed",
  "noscript",
  "noembed",
  "noframes",
  "template",
  "textarea",
  "title",
  "head",
  "svg",
  "math",
  "xmp",
  "select",
  "plaintext",
]);

const BLOQUES = new Set<Etiqueta>(["p", "h2", "h3", "ul", "ol"]);

const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  iexcl: "¡",
  iquest: "¿",
  aacute: "á",
  eacute: "é",
  iacute: "í",
  oacute: "ó",
  uacute: "ú",
  Aacute: "Á",
  Eacute: "É",
  Iacute: "Í",
  Oacute: "Ó",
  Uacute: "Ú",
  ntilde: "ñ",
  Ntilde: "Ñ",
  uuml: "ü",
  Uuml: "Ü",
  ordm: "º",
  ordf: "ª",
  deg: "°",
  laquo: "«",
  raquo: "»",
  hellip: "…",
  ndash: "–",
  mdash: "—",
  bull: "•",
  middot: "·",
};

/** Decodifica entidades HTML; las desconocidas quedan como texto literal. */
export function decodificarEntidades(texto: string): string {
  return texto.replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z][a-z0-9]{1,31});?/gi, (todo, cuerpo: string) => {
    if (cuerpo[0] === "#") {
      const n = cuerpo[1] === "x" || cuerpo[1] === "X" ? parseInt(cuerpo.slice(2), 16) : parseInt(cuerpo.slice(1), 10);
      // Sin controles, sin sustitutos sueltos, sin NUL: se descartan.
      if (!Number.isFinite(n) || n === 0 || n > 0x10ffff || (n >= 0xd800 && n <= 0xdfff)) return "";
      if (n < 0x20 && n !== 0x09 && n !== 0x0a && n !== 0x0d) return "";
      return String.fromCodePoint(n);
    }
    return ENTIDADES[cuerpo] ?? todo;
  });
}

export function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Una etiqueta de apertura o cierre con atributos opcionales (comillas incluidas, para que un `>`
// dentro de un atributo no corte la etiqueta antes de tiempo).
const RE_ETIQUETA =
  /^<(\/?)([a-zA-Z][a-zA-Z0-9:-]*)((?:[\s/]+[^\s"'>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?)*)[\s/]*>/;

// Caracteres que no tienen lugar en un texto: controles (menos tab y salto) y NUL.
// eslint-disable-next-line no-control-regex
const RE_CONTROLES = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

/**
 * Devuelve un HTML que contiene SOLO etiquetas de la lista blanca, sin atributos, balanceadas, y
 * texto escapado. Idempotente: `sanearHtml(sanearHtml(x)) === sanearHtml(x)`.
 */
export function sanearHtml(entrada: string): string {
  return sanear(entrada, false);
}

/**
 * Saneado del cuerpo de una nota: la misma lista blanca más `h2` (los `h1` pasan a `h2`; el resto
 * de los títulos, a `h3`). Cumple el control de la base `nota_cuerpo_html_ok`. Idempotente.
 */
export function sanearHtmlNota(entrada: string): string {
  return sanear(entrada, true);
}

function sanear(entrada: string, conH2: boolean): string {
  const html = entrada.replace(RE_CONTROLES, "").replace(/\r\n?/g, "\n");
  const salida: string[] = [];
  const abiertas: Etiqueta[] = [];
  let texto = "";
  let i = 0;

  const volcarTexto = () => {
    if (texto) salida.push(escaparHtml(decodificarEntidades(texto)));
    texto = "";
  };
  const cerrarHasta = (indice: number) => {
    while (abiertas.length > indice) salida.push(`</${abiertas.pop()}>`);
  };

  while (i < html.length) {
    const lt = html.indexOf("<", i);
    if (lt === -1) {
      texto += html.slice(i);
      break;
    }
    texto += html.slice(i, lt);
    const resto = html.slice(lt);

    // Comentarios, CDATA, doctype e instrucciones de proceso: fuera, enteros.
    if (resto.startsWith("<!--")) {
      const fin = html.indexOf("-->", lt + 4);
      i = fin === -1 ? html.length : fin + 3;
      continue;
    }
    if (/^<[!?]/.test(resto)) {
      const fin = html.indexOf(">", lt + 2);
      i = fin === -1 ? html.length : fin + 1;
      continue;
    }

    const m = RE_ETIQUETA.exec(resto);
    if (!m) {
      // Un `<` suelto es texto («sueldo < 2 millones»).
      texto += "<";
      i = lt + 1;
      continue;
    }

    const cierre = m[1] === "/";
    const nombre = m[2]!.toLowerCase();
    i = lt + m[0].length;

    if (ELIMINAR_CON_CONTENIDO.has(nombre)) {
      if (!cierre) {
        const re = new RegExp(`</${nombre}[\\s/]*>`, "i");
        const fin = re.exec(html.slice(i));
        i = fin ? i + fin.index + fin[0].length : html.length;
      }
      continue;
    }

    const etiqueta: Etiqueta | undefined =
      conH2 && (nombre === "h1" || nombre === "h2")
        ? "h2"
        : (ETIQUETAS_PERMITIDAS as readonly string[]).includes(nombre)
          ? (nombre as Etiqueta)
          : EQUIVALENTES[nombre];
    if (!etiqueta) continue; // Desconocida o enlace: se desenvuelve (el texto queda).

    volcarTexto();
    if (etiqueta === "br") {
      salida.push("<br>");
      continue;
    }
    if (cierre) {
      const indice = abiertas.lastIndexOf(etiqueta);
      if (indice !== -1) cerrarHasta(indice);
      continue;
    }
    // Un bloque no va dentro de otro p/h2/h3: se cierra el abierto antes.
    if (BLOQUES.has(etiqueta)) {
      const indice = abiertas.findIndex((e) => e === "p" || e === "h2" || e === "h3");
      if (indice !== -1) cerrarHasta(indice);
    }
    // Un li solo vive dentro de una lista: si no hay, se abre una ul.
    if (etiqueta === "li") {
      const lista = Math.max(abiertas.lastIndexOf("ul"), abiertas.lastIndexOf("ol"));
      if (lista === -1) {
        salida.push("<ul>");
        abiertas.push("ul");
      } else cerrarHasta(lista + 1);
    }
    salida.push(`<${etiqueta}>`);
    abiertas.push(etiqueta);
  }

  volcarTexto();
  cerrarHasta(0);
  // Etiquetas vacías que solo ensucian (p.ej. <b></b>).
  let resultado = salida.join("");
  let previo: string;
  do {
    previo = resultado;
    resultado = resultado.replace(/<(p|h2|h3|b|i|u|s|li|ul|ol)>\s*<\/\1>/g, "");
  } while (resultado !== previo);
  return resultado.trim();
}

/**
 * Versión de texto plano del HTML saneado (para búsqueda, SEO y largo mínimo): los bloques y
 * los `br` son saltos de línea, sin etiquetas y con las entidades decodificadas.
 */
export function textoPlano(html: string): string {
  return decodificarEntidades(
    html
      .replace(/<br>/g, "\n")
      .replace(/<\/(p|h2|h3|li|ul|ol)>/g, "\n")
      .replace(/<[^>]*>/g, ""),
  )
    .split("\n")
    .map((l) => l.replace(/[ \t\u00a0]+/g, " ").trim())
    .filter((l) => l !== "")
    .join("\n");
}

/** Verifica lo mismo que el control de la base: todo `<` es una etiqueta permitida sin atributos. */
export function cumpleListaBlanca(html: string): boolean {
  return /^(?:[^<]|<\/?(?:p|h3|b|i|u|s|ul|ol|li)>|<br>)*$/.test(html);
}
