import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import sharp, { type Metadata } from "sharp";
import { crearClienteServicio } from "@vm/db/admin";
import { IMAGEN_NOTA, type ImagenNotaMeta } from "@vm/validacion";

/**
 * Imagen principal de una nota. Vercel limita el cuerpo de una request a 4,5 MB, así que el archivo no
 * pasa por una server action: el navegador lo sube directo a un bucket PRIVADO (`notas-originales`)
 * con una URL firmada de un solo uso; después el servidor lo verifica (tipo real y medidas), lo
 * recodifica a WebP sin metadatos, lo guarda en el bucket público `notas` y borra el original.
 */

export type ErrorImagen = "tipo" | "peso" | "ancho" | "error";

/** Tamaño de salida: lo suficiente para la ficha a 2x sin guardar imágenes enormes. */
const ANCHO_MAXIMO = 2400;
const MAX_PIXELES = 50_000_000;
/** Los originales que quedaron sin procesar se borran pasada esta edad. */
const VIDA_ORIGINAL_MS = 60 * 60 * 1000;

const EXTENSION: Record<string, string> = { jpeg: "jpg", png: "png" };
const RE_RUTA_ORIGINAL = /^([0-9a-f-]{36})\/([0-9a-f-]{36})\.(jpg|png)$/;

export interface AnalisisImagen {
  formato: "jpeg" | "png";
  /** Medidas ya con la orientación EXIF aplicada (lo que se ve). */
  ancho: number;
  alto: number;
}

/** Tipo real por los bytes (nunca por el nombre ni por lo que declara el navegador) y medidas. */
export async function analizarImagen(bytes: Buffer): Promise<AnalisisImagen | { error: ErrorImagen }> {
  if (bytes.length === 0 || bytes.length > IMAGEN_NOTA.maximoBytes) return { error: "peso" };
  const esJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const esPng = bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (!esJpeg && !esPng) return { error: "tipo" };
  let meta: Metadata;
  try {
    meta = await sharp(bytes, { limitInputPixels: MAX_PIXELES, failOn: "error" }).metadata();
  } catch {
    return { error: "tipo" };
  }
  // Los bytes y el decodificador tienen que coincidir (un PNG con firma de JPEG no pasa).
  if (meta.format !== (esJpeg ? "jpeg" : "png") || !meta.width || !meta.height) return { error: "tipo" };
  const girada = (meta.orientation ?? 1) >= 5;
  const ancho = girada ? meta.height : meta.width;
  const alto = girada ? meta.width : meta.height;
  if (ancho < IMAGEN_NOTA.anchoMinimo) return { error: "ancho" };
  return { formato: meta.format, ancho, alto };
}

/** Recodifica a WebP sin metadatos (EXIF, GPS, perfiles): sharp los descarta si no se pide `withMetadata`. */
export async function aWebp(bytes: Buffer): Promise<{ datos: Buffer; ancho: number; alto: number }> {
  const { data, info } = await sharp(bytes, { limitInputPixels: MAX_PIXELES })
    .rotate()
    .resize({ width: ANCHO_MAXIMO, withoutEnlargement: true })
    .webp({ quality: 82 })
    .toBuffer({ resolveWithObject: true });
  return { datos: data, ancho: info.width, alto: info.height };
}

/** Nombre para mostrar: sin rutas ni caracteres de control, tope 80. */
export function nombreVisible(nombre: string): string {
  const limpio = nombre
    // eslint-disable-next-line no-control-regex -- justamente se quitan los caracteres de control
    .replace(/[\u0000-\u001f\u007f<>"\\/]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);
  return limpio || "imagen";
}

export interface SubidaFirmada {
  /** Dónde sube el navegador (PUT). */
  urlSubida: string;
  /** Ruta del original en el bucket privado; vuelve a `procesarImagen`. */
  ruta: string;
}

/** Limpia los originales viejos de la persona y prepara una subida. */
export async function pedirSubida(usuarioId: string, tipo: "image/jpeg" | "image/png"): Promise<SubidaFirmada | null> {
  const db = crearClienteServicio();
  const bucket = db.storage.from(IMAGEN_NOTA.bucketOriginales);
  try {
    const { data: viejos } = await bucket.list(usuarioId, { limit: 100 });
    const vencidos = (viejos ?? [])
      .filter((o) => o.created_at && Date.now() - Date.parse(o.created_at) > VIDA_ORIGINAL_MS)
      .map((o) => `${usuarioId}/${o.name}`);
    if (vencidos.length > 0) await bucket.remove(vencidos);
  } catch {
    // Es limpieza: si falla, la subida igual sigue.
  }
  const ruta = `${usuarioId}/${randomUUID()}.${tipo === "image/png" ? "png" : "jpg"}`;
  const { data, error } = await bucket.createSignedUploadUrl(ruta);
  if (error || !data?.signedUrl) return null;
  return { urlSubida: data.signedUrl, ruta };
}

export type ResultadoProceso =
  | { ok: true; url: string; meta: ImagenNotaMeta }
  | { ok: false; error: ErrorImagen };

/**
 * Verifica el original que subió esta persona, lo convierte y lo publica. El original se borra
 * siempre (salga bien o mal). `usuarioId` viene de la sesión, nunca del cliente: una ruta de otra
 * persona no se procesa.
 */
export async function procesarImagen(usuarioId: string, ruta: string, nombre: string): Promise<ResultadoProceso> {
  const m = RE_RUTA_ORIGINAL.exec(ruta);
  if (!m || m[1] !== usuarioId) return { ok: false, error: "error" };
  const db = crearClienteServicio();
  const originales = db.storage.from(IMAGEN_NOTA.bucketOriginales);
  try {
    const { data: blob, error } = await originales.download(ruta);
    if (error || !blob) return { ok: false, error: "error" };
    if (blob.size > IMAGEN_NOTA.maximoBytes) return { ok: false, error: "peso" };
    const original = Buffer.from(await blob.arrayBuffer());
    const analisis = await analizarImagen(original);
    if ("error" in analisis) return { ok: false, error: analisis.error };
    // La extensión que se firmó tiene que ser la del tipo real.
    if (m[3] !== EXTENSION[analisis.formato]) return { ok: false, error: "tipo" };
    const final = await aWebp(original);
    const archivo = `${randomBytes(12).toString("hex")}.webp`;
    const { error: errorSubida } = await db.storage
      .from(IMAGEN_NOTA.bucketPublico)
      .upload(archivo, final.datos, { contentType: "image/webp", cacheControl: "31536000", upsert: false });
    if (errorSubida) return { ok: false, error: "error" };
    const { data: publica } = db.storage.from(IMAGEN_NOTA.bucketPublico).getPublicUrl(archivo);
    return {
      ok: true,
      url: publica.publicUrl,
      meta: { nombre: nombreVisible(nombre), ancho: final.ancho, alto: final.alto, bytes: final.datos.length },
    };
  } catch {
    return { ok: false, error: "error" };
  } finally {
    await originales.remove([ruta]).catch(() => undefined);
  }
}

/** Borra una imagen final del bucket público (best-effort: la nota ya cambió). */
export async function borrarImagenPublica(archivo: string): Promise<void> {
  try {
    await crearClienteServicio().storage.from(IMAGEN_NOTA.bucketPublico).remove([archivo]);
  } catch {
    // Quedó huérfana; no afecta a nadie.
  }
}
