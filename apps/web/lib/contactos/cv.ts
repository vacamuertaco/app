import "server-only";
import { randomBytes, randomUUID } from "node:crypto";
import { crearClienteServicio } from "@vm/db/admin";
import {
  CV_MAXIMO_BYTES,
  MIME_CV,
  extensionCv,
  nombreCvVisible,
  revisarCv,
  validarDeclaracionCv,
  type TipoCv,
} from "@vm/validacion";
import { claveLimite, consumirLimite } from "@/lib/cuenta/limitador";
import { firmar, verificar } from "@/lib/cuenta/firma";

/**
 * CV de una postulación (T62). Vercel limita el cuerpo de una request a 4,5 MB y el CV puede pesar
 * hasta 5 MB, así que el archivo no pasa por una server action: sube el navegador, directo al
 * Storage, con un permiso de subida del servidor.
 *
 * 1. `prepararSubidaCv`: el servidor (ya verificado el reCAPTCHA y los límites) declara el nombre y
 *    el peso permitidos, elige una ruta al azar en `pendientes/` del bucket PRIVADO `cv` y entrega
 *    la URL firmada de subida más un token firmado (vence en 15 minutos) con esos datos.
 * 2. El navegador sube el archivo a esa URL (el bucket admite solo PDF/DOC/DOCX de hasta 5 MiB).
 * 3. `reclamarCv` (al enviar el formulario): el token es de un solo uso; se baja el objeto, se
 *    revisa el peso real, que sea el que se declaró y el tipo real por la firma del archivo; si
 *    pasa, se guarda con su tipo real en `<aviso>/<nombre al azar>` y se borra el pendiente; si no,
 *    se borra el pendiente. Nunca se ejecuta ni se muestra el contenido.
 * 4. `limpiarPendientes` (tarea programada): borra lo que nadie reclamó pasadas 24 horas.
 *
 * La URL firmada de subida de Supabase dura 2 horas y no se puede acortar: por eso el límite real
 * lo pone el token (15 minutos) y el permiso de un solo uso.
 */

export const BUCKET_CV = "cv";
export const CARPETA_PENDIENTES = "pendientes";
export const VIDA_TOKEN_SEGUNDOS = 15 * 60;
export const VIDA_PENDIENTE_MS = 24 * 60 * 60 * 1000;
const PROPOSITO = "cv-subida";
const RE_PENDIENTE = /^pendientes\/[0-9a-f-]{36}\.(pdf|doc|docx)$/;
const RE_DEFINITIVA = /^[0-9]+\/[0-9a-f]{32}\.(pdf|doc|docx)$/;

export type ErrorCv = "tipo" | "peso" | "subida" | "error";

interface DatosToken {
  a: number;
  r: string;
  t: TipoCv;
  b: number;
  n: string;
}

export interface SubidaCv {
  /** Dónde sube el navegador (PUT). */
  urlSubida: string;
  /** Va con el formulario: el servidor lo verifica al enviar. */
  token: string;
}

export async function prepararSubidaCv(avisoId: number, nombre: string, bytes: number): Promise<SubidaCv | { error: ErrorCv }> {
  const v = validarDeclaracionCv(nombre, bytes);
  if (!v.ok) return { error: v.error };
  const ruta = `${CARPETA_PENDIENTES}/${randomUUID()}.${v.tipo}`;
  const { data, error } = await crearClienteServicio().storage.from(BUCKET_CV).createSignedUploadUrl(ruta);
  if (error || !data?.signedUrl) return { error: "error" };
  const token = firmar(PROPOSITO, { a: avisoId, r: ruta, t: v.tipo, b: bytes, n: nombreCvVisible(nombre, v.tipo) }, VIDA_TOKEN_SEGUNDOS);
  return { urlSubida: data.signedUrl, token };
}

/** ¿El token es de este aviso y sigue vigente? No lo consume (sirve para validar antes de gastarlo). */
export function tokenCvValido(token: unknown, avisoId: number): boolean {
  if (typeof token !== "string") return false;
  const d = verificar<DatosToken & Record<string, unknown>>(PROPOSITO, token);
  return Boolean(d && d.a === avisoId && RE_PENDIENTE.test(d.r));
}

export interface CvGuardado {
  ruta: string;
  nombre: string;
  bytes: number;
}

export async function reclamarCv(token: unknown, avisoId: number): Promise<({ ok: true } & CvGuardado) | { ok: false; error: ErrorCv }> {
  if (typeof token !== "string") return { ok: false, error: "subida" };
  const d = verificar<DatosToken & Record<string, unknown>>(PROPOSITO, token);
  if (!d || d.a !== avisoId || !RE_PENDIENTE.test(d.r) || extensionCv(d.r) !== d.t) return { ok: false, error: "subida" };
  // Un solo uso: reusar el token (o el permiso de subida) no sirve.
  const uso = await consumirLimite("cv_token_uso", claveLimite(d.r));
  if (!uso.permitido) return { ok: false, error: "subida" };

  const bucket = crearClienteServicio().storage.from(BUCKET_CV);
  try {
    const { data: blob, error } = await bucket.download(d.r);
    if (error || !blob) return { ok: false, error: "subida" };
    if (blob.size > CV_MAXIMO_BYTES) return { ok: false, error: "peso" };
    const contenido = new Uint8Array(await blob.arrayBuffer());
    // El objeto tiene que ser el que se declaró al firmar.
    if (contenido.length !== d.b) return { ok: false, error: "tipo" };
    const revision = revisarCv(contenido, d.t);
    if (!revision.ok) return { ok: false, error: revision.error };
    const final = `${avisoId}/${randomBytes(16).toString("hex")}.${revision.tipo}`;
    const { error: errorSubida } = await bucket.upload(final, contenido, {
      contentType: MIME_CV[revision.tipo],
      cacheControl: "0",
      upsert: false,
    });
    if (errorSubida) return { ok: false, error: "error" };
    return { ok: true, ruta: final, nombre: nombreCvVisible(d.n, revision.tipo), bytes: contenido.length };
  } catch {
    return { ok: false, error: "error" };
  } finally {
    // El pendiente se borra siempre (salga bien o mal).
    await bucket.remove([d.r]).catch(() => undefined);
  }
}

/** El contacto no se guardó: se borra el CV ya movido a su lugar definitivo. */
export async function descartarCv(ruta: string): Promise<void> {
  if (!RE_DEFINITIVA.test(ruta)) return;
  await crearClienteServicio()
    .storage.from(BUCKET_CV)
    .remove([ruta])
    .catch(() => undefined);
}

/**
 * URL firmada de descarga de un CV, de corta duración (60 segundos), solo para el dueño del
 * aviso. Lo usa el PR 5B (bandeja Interesados). `rutaDelDueno` sale de `contacto_cv_ruta()`, que
 * devuelve la ruta solo si el contacto es de un aviso de la persona con sesión: acá no se vuelve
 * a decidir quién es el dueño.
 */
export const VIDA_URL_DESCARGA_SEGUNDOS = 60;
export async function urlDescargaCv(rutaDelDueno: string | null | undefined, nombre: string): Promise<string | null> {
  if (!rutaDelDueno || !RE_DEFINITIVA.test(rutaDelDueno)) return null;
  const { data, error } = await crearClienteServicio()
    .storage.from(BUCKET_CV)
    .createSignedUrl(rutaDelDueno, VIDA_URL_DESCARGA_SEGUNDOS, { download: nombre });
  return error || !data?.signedUrl ? null : data.signedUrl;
}

/** Tarea programada: borra los pendientes que nadie reclamó (más de 24 horas). */
export async function limpiarPendientes(ahora: number = Date.now()): Promise<{ revisados: number; borrados: number }> {
  const bucket = crearClienteServicio().storage.from(BUCKET_CV);
  let revisados = 0;
  let borrados = 0;
  for (let vuelta = 0; vuelta < 20; vuelta++) {
    // Lo borrado desaparece de la lista: siempre se mira desde el principio.
    const { data, error } = await bucket.list(CARPETA_PENDIENTES, { limit: 1000, sortBy: { column: "created_at", order: "asc" } });
    if (error || !data || data.length === 0) break;
    revisados += data.length;
    const vencidos = data
      .filter((o) => o.created_at && ahora - Date.parse(o.created_at) > VIDA_PENDIENTE_MS)
      .map((o) => `${CARPETA_PENDIENTES}/${o.name}`);
    if (vencidos.length === 0) break;
    const { error: errorBorrado } = await bucket.remove(vencidos);
    if (errorBorrado) break;
    borrados += vencidos.length;
    if (data.length < 1000) break;
  }
  return { revisados, borrados };
}
