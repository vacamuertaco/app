import "server-only";
import { randomBytes } from "node:crypto";
import type { ClienteDb } from "@vm/db";

/**
 * Verificación en dos pasos (TOTP de Supabase Auth, decisión D-02). Todo corre en el servidor: el
 * navegador solo recibe el código QR y la clave del factor que se está dando de alta, y manda el
 * código de 6 números.
 */

export interface DatosAlta {
  factorId: string;
  /** Imagen SVG del código QR (data URI), para <img>. */
  qr: string;
  /** Clave en texto, por si no se puede escanear. */
  secret: string;
}

/** Id del factor TOTP verificado de la sesión (null si todavía no dio de alta la app). */
export async function factorVerificado(db: ClienteDb): Promise<{ id: string | null; error: boolean }> {
  const { data, error } = await db.auth.mfa.listFactors();
  if (error || !data) return { id: null, error: true };
  return { id: data.totp[0]?.id ?? null, error: false };
}

/** Un alta a medio hacer (factor sin verificar) se borra recién cuando tiene más de 2 minutos. */
const EDAD_MINIMA_PARA_BORRAR_MS = 2 * 60 * 1000;

/**
 * Empieza el alta del segundo factor: borra los que quedaron a medio hacer hace rato (sin verificar)
 * y crea uno nuevo. Devuelve null si Auth no pudo. Solo se llama con una sesión que ya tiene rol y
 * NO tiene un factor verificado. Los factores recién creados NO se borran: el QR que se está
 * mostrando en pantalla es el de uno de ellos (la página se vuelve a renderizar cuando una action
 * escribe cookies, y no tiene que invalidar el factor que esa action acaba de mostrar).
 */
export async function iniciarAlta(db: ClienteDb, email: string | null, ahoraMs: number = Date.now()): Promise<DatosAlta | null> {
  const { data: lista, error: errorLista } = await db.auth.mfa.listFactors();
  if (errorLista || !lista) return null;
  if (lista.totp.length > 0) return null;
  for (const f of lista.all) {
    if (f.factor_type !== "totp" || f.status !== "unverified") continue;
    const creado = Date.parse(f.created_at);
    if (Number.isFinite(creado) && ahoraMs - creado < EDAD_MINIMA_PARA_BORRAR_MS) continue;
    await db.auth.mfa.unenroll({ factorId: f.id });
  }
  const { data, error } = await db.auth.mfa.enroll({
    factorType: "totp",
    issuer: "vacamuerta.co",
    // Auth no admite dos factores con el mismo nombre: uno distinto en cada alta evita trabar a quien reintenta.
    friendlyName: `${email ?? "BackOffice"} · ${randomBytes(3).toString("hex")}`,
  });
  if (error || !data?.totp) {
    console.error("bo.mfa.alta", error?.code ?? error?.status);
    return null;
  }
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

export type ResultadoCodigo = "ok" | "incorrecto" | "limite" | "servidor";

/** Desafía y verifica el código; con éxito la sesión pasa a aal2 (Auth reescribe las cookies). */
export async function verificarCodigo(db: ClienteDb, factorId: string, codigo: string): Promise<ResultadoCodigo> {
  const { error } = await db.auth.mfa.challengeAndVerify({ factorId, code: codigo });
  if (error) {
    if (error.status === 429) return "limite";
    if (error.code === "mfa_verification_failed" || error.status === 400 || error.status === 422) return "incorrecto";
    console.error("bo.mfa.verificar", error.code ?? error.status);
    return "servidor";
  }
  const { data } = await db.auth.mfa.getAuthenticatorAssuranceLevel();
  return data?.currentLevel === "aal2" ? "ok" : "servidor";
}
