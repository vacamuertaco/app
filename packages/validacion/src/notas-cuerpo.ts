import { decodificarEntidades, escaparHtml, sanearHtmlNota } from "./html";

/**
 * Cuerpo de una nota (BONotaEditor.dc.html): un textarea con párrafos separados por una línea en
 * blanco. Para no perder los intertítulos y las listas de las notas que ya existen, el texto tiene
 * una sintaxis mínima y la conversión texto ⇄ HTML es de ida y vuelta sin pérdida:
 *
 * - Una línea en blanco separa bloques. Un salto de línea dentro de un párrafo es un `<br>`.
 * - `## Título` (una línea) es un `<h2>`; `### Título`, un `<h3>`.
 * - Líneas seguidas que empiezan con `- ` (o `* `) son una lista con viñetas (`<ul>`); con `1. `, `2. `…
 *   una lista numerada (`<ol>`). La numeración la pone el HTML: el número que se escriba no importa.
 * - Una línea de párrafo que empieza como una de esas marcas se escribe con una barra invertida
 *   delante (`\## no es un título`); la barra no se muestra.
 *
 * Lo que el texto no puede expresar (negrita, cursiva, subrayado y tachado; listas anidadas; saltos
 * de línea dentro de un título o de un ítem) no se descarta en silencio: `htmlACuerpo` lo informa en
 * `perdidas` para que el editor avise y pida confirmar antes de guardar un cambio del cuerpo.
 *
 * Todo el HTML que sale de acá pasa por `sanearHtmlNota` (lista blanca, sin atributos); el texto del
 * usuario siempre sale escapado, así que nada de lo que se escriba se interpreta como HTML.
 */

export type FormatoNoConservable = "negrita" | "cursiva" | "subrayado" | "tachado";

export interface PerdidasCuerpo {
  /** Formatos de texto (`b`, `i`, `u`, `s`) que el textarea no puede mostrar. */
  formatos: FormatoNoConservable[];
  /** Estructura que no se puede escribir en texto (listas anidadas, saltos en títulos o ítems…). */
  estructura: boolean;
}

export interface CuerpoComoTexto {
  texto: string;
  perdidas: PerdidasCuerpo;
}

/** ¿Hay algo que el texto no conserva? */
export const hayPerdidas = (p: PerdidasCuerpo): boolean => p.formatos.length > 0 || p.estructura;

type Bloque =
  | { tipo: "p"; lineas: string[] }
  | { tipo: "h2" | "h3"; texto: string }
  | { tipo: "ul" | "ol"; items: string[] };

// Una línea ya sin espacios en los bordes que abre un título o un ítem. Después de la marca tiene que
// haber texto: `##` o `-` solos son texto común.
const MARCA = /^(\\*)(#{2,3} (?=\S)|[-*] (?=\S)|\d+\. (?=\S))/;

// eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
const RE_CONTROLES = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;

/** Texto escrito en el textarea → bloques. */
function leerTexto(texto: string): Bloque[] {
  const lineas = texto
    .replace(RE_CONTROLES, "")
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((l) => l.replace(/^[\s\u00a0]+|[\s\u00a0]+$/g, ""));
  const bloques: Bloque[] = [];
  let actual: Bloque | null = null;
  const cerrar = () => {
    if (actual) bloques.push(actual);
    actual = null;
  };
  for (const linea of lineas) {
    if (linea === "") {
      cerrar();
      continue;
    }
    const m = MARCA.exec(linea);
    if (m && m[1] === "") {
      const marca = m[2]!;
      const resto = linea.slice(marca.length).trim();
      if (marca.startsWith("#")) {
        cerrar();
        bloques.push({ tipo: marca.length === 3 ? "h2" : "h3", texto: resto });
        continue;
      }
      const tipo = /^\d/.test(marca) ? "ol" : "ul";
      if (actual && (actual as Bloque).tipo === tipo) (actual as { items: string[] }).items.push(resto);
      else {
        cerrar();
        actual = { tipo, items: [resto] };
      }
      continue;
    }
    // Párrafo. Si empieza con barras + marca, una barra es de escape.
    const texto = m ? linea.slice(1) : linea;
    if (actual && (actual as Bloque).tipo === "p") (actual as { lineas: string[] }).lineas.push(texto);
    else {
      cerrar();
      actual = { tipo: "p", lineas: [texto] };
    }
  }
  cerrar();
  return bloques;
}

function bloquesAHtml(bloques: Bloque[]): string {
  return bloques
    .map((b) => {
      switch (b.tipo) {
        case "p":
          return `<p>${b.lineas.map(escaparHtml).join("<br>")}</p>`;
        case "h2":
        case "h3":
          return `<${b.tipo}>${escaparHtml(b.texto)}</${b.tipo}>`;
        default:
          return `<${b.tipo}>${b.items.map((i) => `<li>${escaparHtml(i)}</li>`).join("")}</${b.tipo}>`;
      }
    })
    .join("");
}

/** Texto del textarea → HTML saneado del cuerpo (`nota.cuerpo_html`). Vacío si no hay texto. */
export function cuerpoAHtml(texto: string): string {
  return sanearHtmlNota(bloquesAHtml(leerTexto(texto)));
}

function bloquesATexto(bloques: Bloque[]): string {
  return bloques
    .map((b) => {
      switch (b.tipo) {
        case "p":
          // Una línea que parecería una marca lleva una barra delante.
          return b.lineas.map((l) => (MARCA.test(l) ? `\\${l}` : l)).join("\n");
        case "h2":
          return `## ${b.texto}`;
        case "h3":
          return `### ${b.texto}`;
        case "ul":
          return b.items.map((i) => `- ${i}`).join("\n");
        default:
          return b.items.map((i, n) => `${n + 1}. ${i}`).join("\n");
      }
    })
    .join("\n\n");
}

const FORMATOS: Record<string, FormatoNoConservable> = { b: "negrita", i: "cursiva", u: "subrayado", s: "tachado" };

const RE_TOKEN = /<(\/?)(p|h2|h3|ul|ol|li|b|i|u|s)>|<br>/g;

/**
 * HTML de la base → texto del textarea, y qué se pierde en el camino. Vuelve a sanear la entrada, así
 * que lo que se parsea es siempre la lista blanca, sin atributos y con las etiquetas balanceadas.
 */
export function htmlACuerpo(html: string | null | undefined): CuerpoComoTexto {
  const limpio = sanearHtmlNota(html ?? "");
  const formatos = new Set<FormatoNoConservable>();
  let estructura = false;
  const bloques: Bloque[] = [];

  // Estado: el bloque abierto (`p`, `h2`, `h3`, o una lista) y el texto que se acumula.
  let abierto: "p" | "h2" | "h3" | "ul" | "ol" | null = null;
  let buffer = "";
  let items: string[] = [];
  let enItem = false;
  let profundidadLista = 0;

  const texto = (s: string) => decodificarEntidades(s);
  const cerrarBloque = () => {
    if (abierto === "p") {
      const lineas = buffer.split("\n").map((l) => l.trim());
      const desde = lineas.findIndex((l) => l !== "");
      if (desde !== -1) {
        const hasta = lineas.length - [...lineas].reverse().findIndex((l) => l !== "");
        const utiles = lineas.slice(desde, hasta);
        // Líneas vacías dentro del párrafo (<br><br>): en texto serían otro párrafo.
        if (utiles.some((l) => l === "")) estructura = true;
        bloques.push({ tipo: "p", lineas: utiles.filter((l) => l !== "") });
      }
    } else if (abierto === "h2" || abierto === "h3") {
      const t = buffer.replace(/\s*\n\s*/g, " ").trim();
      if (t) bloques.push({ tipo: abierto, texto: t });
    } else if (abierto === "ul" || abierto === "ol") {
      if (enItem) {
        items.push(buffer);
        enItem = false;
      } else if (buffer.trim() !== "") {
        // Texto suelto dentro de la lista, fuera de un ítem.
        estructura = true;
        items.push(buffer);
      }
      const lista = items.map((i) => i.replace(/\s*\n\s*/g, " ").trim()).filter((i) => i !== "");
      if (lista.length > 0) bloques.push({ tipo: abierto, items: lista });
    }
    abierto = null;
    buffer = "";
    items = [];
    profundidadLista = 0;
  };
  const agregarTexto = (s: string) => {
    if (s === "") return;
    if (abierto === null) {
      if (s.trim() === "") return;
      // Texto suelto fuera de un bloque: se lee como un párrafo (el HTML saneado lo envuelve igual).
      abierto = "p";
    }
    buffer += texto(s);
  };

  let ultimo = 0;
  for (const m of limpio.matchAll(RE_TOKEN)) {
    agregarTexto(limpio.slice(ultimo, m.index));
    ultimo = m.index! + m[0].length;
    const etiqueta = m[2];
    const cierre = m[1] === "/";
    if (m[0] === "<br>") {
      if (abierto === null) {
        abierto = "p";
      }
      if (abierto === "p") buffer += "\n";
      else {
        estructura = true;
        buffer += " ";
      }
      continue;
    }
    if (etiqueta && FORMATOS[etiqueta]) {
      formatos.add(FORMATOS[etiqueta]!);
      continue;
    }
    if (etiqueta === "p" || etiqueta === "h2" || etiqueta === "h3") {
      if (cierre) {
        if (abierto === etiqueta) cerrarBloque();
      } else {
        if (abierto !== null) cerrarBloque();
        abierto = etiqueta;
      }
      continue;
    }
    if (etiqueta === "ul" || etiqueta === "ol") {
      if (!cierre) {
        if (abierto === "ul" || abierto === "ol") {
          // Lista dentro de un ítem: no se puede escribir en texto; se aplana.
          estructura = true;
          profundidadLista++;
          if (enItem && buffer.trim() !== "") {
            items.push(buffer);
            buffer = "";
          }
        } else {
          if (abierto !== null) cerrarBloque();
          abierto = etiqueta;
        }
      } else if (profundidadLista > 0) {
        profundidadLista--;
      } else if (abierto === "ul" || abierto === "ol") {
        cerrarBloque();
      }
      continue;
    }
    if (etiqueta === "li") {
      if (abierto !== "ul" && abierto !== "ol") continue;
      if (!cierre) {
        if (enItem) items.push(buffer);
        enItem = true;
        buffer = "";
      } else if (enItem) {
        items.push(buffer);
        buffer = "";
        enItem = false;
      }
    }
  }
  agregarTexto(limpio.slice(ultimo));
  cerrarBloque();

  return {
    texto: bloquesATexto(bloques),
    perdidas: { formatos: [...formatos], estructura },
  };
}
