import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

/**
 * Firma HMAC para cookies propias y claves del limitador. La clave se deriva del secreto del
 * servidor (SUPABASE_SERVICE_ROLE_KEY): no hay una variable más que administrar y nunca llega al
 * cliente. Si se rota ese secreto, las cookies firmadas vencen solas (no guardan nada crítico).
 * Sin `server-only`: también lo usa proxy.ts (cookie de actividad). El secreto no es `NEXT_PUBLIC_`,
 * así que en un bundle del navegador sería `undefined`.
 */
let claveDesarrollo: Buffer | null = null;

function clave(): Buffer {
  const secreto = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secreto) return createHash("sha256").update(`vm-bo-v1:${secreto}`).digest();
  if (process.env.NODE_ENV === "production") {
    throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY en el entorno del servidor.");
  }
  // Desarrollo sin credenciales: una clave por proceso alcanza.
  return (claveDesarrollo ??= randomBytes(32));
}

export function huella(texto: string): string {
  return createHmac("sha256", clave()).update(texto).digest("base64url");
}

/** Valor firmado: base64url(JSON) + "." + HMAC. Incluye el propósito y el vencimiento. */
export function firmar(proposito: string, datos: Record<string, unknown>, segundos: number): string {
  const cuerpo = Buffer.from(
    JSON.stringify({ ...datos, p: proposito, exp: Math.floor(Date.now() / 1000) + segundos }),
  ).toString("base64url");
  return `${cuerpo}.${huella(`${proposito}.${cuerpo}`)}`;
}

export function verificar<T extends Record<string, unknown>>(proposito: string, valor: string | undefined): T | null {
  if (!valor || valor.length > 2048) return null;
  const [cuerpo, firma, sobra] = valor.split(".");
  if (!cuerpo || !firma || sobra !== undefined) return null;
  const esperada = Buffer.from(huella(`${proposito}.${cuerpo}`));
  const recibida = Buffer.from(firma);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
  try {
    const datos = JSON.parse(Buffer.from(cuerpo, "base64url").toString("utf8")) as T & { p?: string; exp?: number };
    if (datos.p !== proposito || typeof datos.exp !== "number" || datos.exp < Date.now() / 1000) return null;
    return datos;
  } catch {
    return null;
  }
}
