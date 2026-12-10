import type { ClaveMensaje } from "./mensajes";

/**
 * Logos (PRD §7.9, §12 y §13): PNG, JPG o WebP de hasta 2 MB. El tipo sale de la firma del archivo
 * (los primeros bytes), nunca del nombre ni del tipo que manda el navegador. SVG no se acepta: puede
 * traer scripts y no hay forma segura de sanearlo sin sumar dependencias.
 *
 * Antes de guardar se quitan los metadatos (EXIF con GPS, XMP, IPTC, comentarios): una foto de
 * perfil sacada con el celular puede llevar la ubicación y el modelo del teléfono. Los píxeles no
 * se tocan (no se recodifica).
 */

export const LOGO_MAXIMO_BYTES = 2 * 1024 * 1024;

export type TipoLogo = "png" | "jpg" | "webp";

export const MIME_LOGO: Record<TipoLogo, string> = { png: "image/png", jpg: "image/jpeg", webp: "image/webp" };

const ascii = (b: Uint8Array, desde: number, largo: number) => String.fromCharCode(...b.subarray(desde, desde + largo));

/** Tipo según la firma. `svg` se detecta solo para dar un mensaje claro. */
export function detectarTipoImagen(b: Uint8Array): TipoLogo | "svg" | null {
  if (b.length >= 8 && b[0] === 0x89 && ascii(b, 1, 3) === "PNG" && b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) {
    return "png";
  }
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 12 && ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP") return "webp";
  const inicio = new TextDecoder("utf-8", { fatal: false }).decode(b.subarray(0, 1024)).replace(/^\uFEFF/, "").trimStart();
  if (/^<\?xml/i.test(inicio) || /<svg[\s>]/i.test(inicio)) return "svg";
  return null;
}

class ImagenInvalida extends Error {}

const u32be = (b: Uint8Array, i: number) => ((b[i]! << 24) | (b[i + 1]! << 16) | (b[i + 2]! << 8) | b[i + 3]!) >>> 0;
const u32le = (b: Uint8Array, i: number) => (b[i]! | (b[i + 1]! << 8) | (b[i + 2]! << 16) | (b[i + 3]! << 24)) >>> 0;

function unir(partes: Uint8Array[]): Uint8Array {
  const total = partes.reduce((n, p) => n + p.length, 0);
  const out = new Uint8Array(total);
  let i = 0;
  for (const p of partes) {
    out.set(p, i);
    i += p.length;
  }
  return out;
}

/** PNG: se quitan los bloques de texto, EXIF y fecha. Exige IHDR al principio e IEND al final. */
function pngSinMetadatos(b: Uint8Array): Uint8Array {
  const QUITAR = new Set(["tEXt", "zTXt", "iTXt", "eXIf", "tIME"]);
  const partes: Uint8Array[] = [b.subarray(0, 8)];
  let i = 8;
  let primero = true;
  let fin = false;
  while (i < b.length) {
    if (i + 12 > b.length) throw new ImagenInvalida();
    const largo = u32be(b, i);
    const tipo = ascii(b, i + 4, 4);
    const total = 12 + largo;
    if (largo > b.length || i + total > b.length || !/^[A-Za-z]{4}$/.test(tipo)) throw new ImagenInvalida();
    if (primero && tipo !== "IHDR") throw new ImagenInvalida();
    primero = false;
    if (!QUITAR.has(tipo)) partes.push(b.subarray(i, i + total));
    i += total;
    if (tipo === "IEND") {
      fin = true;
      break;
    }
  }
  if (!fin) throw new ImagenInvalida();
  return unir(partes);
}

/**
 * JPEG: se conservan JFIF (APP0), el perfil de color (APP2) y Adobe (APP14). El resto de los APPn
 * (EXIF, XMP, IPTC…) y los comentarios se quitan. Desde el inicio del escaneo (SOS) se copia tal cual.
 */
function jpgSinMetadatos(b: Uint8Array): Uint8Array {
  const partes: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i < b.length) {
    if (b[i] !== 0xff) throw new ImagenInvalida();
    const marcador = b[i + 1];
    if (marcador === undefined) throw new ImagenInvalida();
    if (marcador === 0xff) {
      i += 1; // relleno
      continue;
    }
    if (marcador === 0xd9) {
      partes.push(b.subarray(i, i + 2));
      return unir(partes);
    }
    if ((marcador >= 0xd0 && marcador <= 0xd7) || marcador === 0x01) {
      partes.push(b.subarray(i, i + 2));
      i += 2;
      continue;
    }
    if (i + 4 > b.length) throw new ImagenInvalida();
    const largo = (b[i + 2]! << 8) | b[i + 3]!;
    if (largo < 2 || i + 2 + largo > b.length) throw new ImagenInvalida();
    const segmento = b.subarray(i, i + 2 + largo);
    if (marcador === 0xda) {
      partes.push(b.subarray(i));
      return unir(partes);
    }
    const esApp = marcador >= 0xe0 && marcador <= 0xef;
    const conservar = !esApp || marcador === 0xe0 || marcador === 0xe2 || marcador === 0xee;
    if (conservar && marcador !== 0xfe) partes.push(segmento);
    i += 2 + largo;
  }
  throw new ImagenInvalida();
}

/** WebP: se quitan los bloques EXIF y XMP y se apagan sus banderas en VP8X. */
function webpSinMetadatos(b: Uint8Array): Uint8Array {
  const declarado = u32le(b, 4) + 8;
  if (declarado > b.length || declarado < 20) throw new ImagenInvalida();
  const partes: Uint8Array[] = [];
  let i = 12;
  let imagen = false;
  while (i < declarado) {
    if (i + 8 > declarado) throw new ImagenInvalida();
    const tipo = ascii(b, i, 4);
    const largo = u32le(b, i + 4);
    const total = 8 + largo + (largo % 2);
    if (i + 8 + largo > declarado) throw new ImagenInvalida();
    if (tipo === "VP8 " || tipo === "VP8L" || tipo === "ANIM") imagen = true;
    if (tipo === "VP8X") {
      const copia = b.slice(i, i + total);
      copia[8] = copia[8]! & ~0x0c; // bit 3: EXIF · bit 2: XMP
      partes.push(copia);
    } else if (tipo !== "EXIF" && tipo !== "XMP ") {
      partes.push(b.subarray(i, Math.min(i + total, declarado)));
    }
    i += total;
  }
  if (!imagen) throw new ImagenInvalida();
  const cuerpo = unir(partes);
  const cabecera = new Uint8Array(12);
  cabecera.set(b.subarray(0, 4), 0);
  const tamano = cuerpo.length + 4;
  cabecera.set([tamano & 0xff, (tamano >>> 8) & 0xff, (tamano >>> 16) & 0xff, (tamano >>> 24) & 0xff], 4);
  cabecera.set(b.subarray(8, 12), 8);
  return unir([cabecera, cuerpo]);
}

export type ResultadoLogo =
  | { ok: true; tipo: TipoLogo; mime: string; datos: Uint8Array }
  | { ok: false; error: ClaveMensaje };

/** Valida un logo subido y lo devuelve sin metadatos, listo para guardar. */
export function prepararLogo(b: Uint8Array): ResultadoLogo {
  if (b.length === 0) return { ok: false, error: "logoTipo" };
  if (b.length > LOGO_MAXIMO_BYTES) return { ok: false, error: "logoPeso" };
  const tipo = detectarTipoImagen(b);
  if (tipo === "svg") return { ok: false, error: "logoSvg" };
  if (tipo === null) return { ok: false, error: "logoTipo" };
  try {
    const datos = tipo === "png" ? pngSinMetadatos(b) : tipo === "jpg" ? jpgSinMetadatos(b) : webpSinMetadatos(b);
    return { ok: true, tipo, mime: MIME_LOGO[tipo], datos };
  } catch (e) {
    if (e instanceof ImagenInvalida) return { ok: false, error: "logoTipo" };
    throw e;
  }
}
