/**
 * CV de una postulación (PRD §5.4.1 y §14.6): PDF, DOC o DOCX de hasta 5 MB. El tipo sale de la
 * firma del archivo (sus primeros bytes y su estructura), nunca del nombre ni del tipo que declara
 * el navegador. Nunca se ejecuta ni se muestra el contenido: solo se guarda y se descarga.
 */

export const CV_MAXIMO_BYTES = 5 * 1024 * 1024;

export type TipoCv = "pdf" | "doc" | "docx";

export const MIME_CV: Record<TipoCv, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

export const EXTENSIONES_CV: readonly TipoCv[] = ["pdf", "doc", "docx"];

/** Extensión (en minúsculas) si es una de las admitidas; si no, null. */
export function extensionCv(nombre: string): TipoCv | null {
  const m = /\.([A-Za-z0-9]{1,5})$/.exec(nombre.trim());
  const ext = m?.[1]?.toLowerCase();
  return EXTENSIONES_CV.find((e) => e === ext) ?? null;
}

/**
 * Nombre para mostrar: sin rutas ni caracteres de control, espacios simplificados, hasta 120
 * caracteres conservando la extensión. Nunca se usa como nombre del objeto en Storage (ese es
 * al azar): sirve solo para que el anunciante reconozca el archivo.
 */
export function nombreCvVisible(nombre: string, tipo: TipoCv): string {
  const base = nombre
    // eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
    .replace(/[\u0000-\u001f\u007f<>"\\/:*?|]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\.[A-Za-z0-9]{1,5}$/, "")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 100)
    .trim();
  return `${base || "cv"}.${tipo}`;
}

export type ErrorCv = "tipo" | "peso";

/** Lo que se sabe antes de subir (nombre y peso declarados). El servidor lo repite con los bytes. */
export function validarDeclaracionCv(nombre: string, bytes: number): { ok: true; tipo: TipoCv } | { ok: false; error: ErrorCv } {
  const tipo = extensionCv(nombre);
  if (!tipo) return { ok: false, error: "tipo" };
  if (!Number.isFinite(bytes) || bytes <= 0) return { ok: false, error: "tipo" };
  if (bytes > CV_MAXIMO_BYTES) return { ok: false, error: "peso" };
  return { ok: true, tipo };
}

const ascii = (texto: string): Uint8Array => Uint8Array.from(texto, (c) => c.charCodeAt(0));
const utf16 = (texto: string): Uint8Array => Uint8Array.from([...texto].flatMap((c) => [c.charCodeAt(0), 0]));

function empieza(b: Uint8Array, firma: readonly number[]): boolean {
  return b.length >= firma.length && firma.every((x, i) => b[i] === x);
}

function contiene(b: Uint8Array, aguja: Uint8Array): boolean {
  const primero = aguja[0]!;
  let desde = 0;
  for (;;) {
    const i = b.indexOf(primero, desde);
    if (i < 0 || i + aguja.length > b.length) return false;
    let igual = true;
    for (let k = 1; k < aguja.length; k++) {
      if (b[i + k] !== aguja[k]) {
        igual = false;
        break;
      }
    }
    if (igual) return true;
    desde = i + 1;
  }
}

const FIRMA_PDF = [0x25, 0x50, 0x44, 0x46, 0x2d]; // %PDF-
const FIRMA_ZIP = [0x50, 0x4b, 0x03, 0x04]; // PK\x03\x04
const FIRMA_OLE = [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1];
const DOCX_DOCUMENTO = ascii("word/document.xml");
const DOCX_TIPOS = ascii("[Content_Types].xml");
const DOC_FLUJO = utf16("WordDocument");

/**
 * Tipo real según los bytes, o null si no es un PDF, un DOC ni un DOCX.
 * - PDF: empieza con «%PDF-».
 * - DOCX: un ZIP que trae «[Content_Types].xml» y «word/document.xml» (un ZIP cualquiera, o una
 *   planilla o presentación de Office, no pasa).
 * - DOC: un contenedor OLE2 que trae el flujo «WordDocument» (una planilla .xls vieja no pasa).
 */
export function detectarTipoCv(b: Uint8Array): TipoCv | null {
  if (b.length < 16) return null;
  if (empieza(b, FIRMA_PDF)) return "pdf";
  if (empieza(b, FIRMA_ZIP)) return contiene(b, DOCX_TIPOS) && contiene(b, DOCX_DOCUMENTO) ? "docx" : null;
  if (empieza(b, FIRMA_OLE)) return contiene(b, DOC_FLUJO) ? "doc" : null;
  return null;
}

/** Revisión completa de un CV ya descargado: peso real y tipo real, que además coincide con el declarado. */
export function revisarCv(bytes: Uint8Array, tipoDeclarado: TipoCv): { ok: true; tipo: TipoCv } | { ok: false; error: ErrorCv } {
  if (bytes.length === 0) return { ok: false, error: "tipo" };
  if (bytes.length > CV_MAXIMO_BYTES) return { ok: false, error: "peso" };
  const real = detectarTipoCv(bytes);
  if (!real || real !== tipoDeclarado) return { ok: false, error: "tipo" };
  return { ok: true, tipo: real };
}
