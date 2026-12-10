import "server-only";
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

/**
 * Empieza el alta del segundo factor: borra los que quedaron a medio hacer (sin verificar) y crea
 * uno nuevo. Devuelve null si Auth no pudo. Solo se llama con una sesión que ya tiene rol y NO
 * tiene un factor verificado.
 */
export async function iniciarAlta(db: ClienteDb, email: string | null): Promise<DatosAlta | null> {
  const { data: lista, error: errorLista } = await db.auth.mfa.listFactors();
  if (errorLista || !lista) return null;
  if (lista.totp.length > 0) return null;
  for (const f of lista.all) {
    if (f.factor_type === "totp" && f.status === "unverified") {
      await db.auth.mfa.unenroll({ factorId: f.id });
    }
  }
  const { data, error } = await db.auth.mfa.enroll({
    factorType: "totp",
    issuer: "vacamuerta.co",
    friendlyName: email ?? "BackOffice",
  });
  if (error || !data?.totp) {
    console.error("bo.mfa.alta", error?.code ?? error?.status);
    return null;
  }
  return { factorId: data.id, qr: data.totp.qr_code, secret: data.totp.secret };
}

/** ¿Es `factorId` un factor TOTP sin verificar de esta sesión? (lo que el alta puede activar) */
export async function esFactorPendiente(db: ClienteDb, factorId: string): Promise<boolean> {
  const { data, error } = await db.auth.mfa.listFactors();
  if (error || !data) return false;
  return data.all.some((f) => f.id === factorId && f.factor_type === "totp" && f.status === "unverified");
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
