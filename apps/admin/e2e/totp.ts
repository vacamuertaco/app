import { createHmac } from "node:crypto";

/*
 * Códigos TOTP (RFC 6238: HMAC-SHA1, 6 dígitos, pasos de 30 s) para las pruebas E2E: toman la
 * clave en texto que la pantalla de alta muestra (base32) y generan el código de la «app de
 * autenticación». Sin dependencias. Verificado con los vectores del RFC en pruebas/totp.test.ts.
 */

const ALFABETO = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function decodificarBase32(texto: string): Buffer {
  const limpio = texto.replace(/[\s=-]/g, "").toUpperCase();
  let bits = 0;
  let acumulado = 0;
  const bytes: number[] = [];
  for (const letra of limpio) {
    const valor = ALFABETO.indexOf(letra);
    if (valor < 0) throw new Error("Clave base32 inválida");
    acumulado = (acumulado << 5) | valor;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((acumulado >> bits) & 0xff);
    }
  }
  return Buffer.from(bytes);
}

/** Código de `digitos` cifras para el paso de tiempo de `ahoraMs`, corrido `desplazamiento` pasos. */
export function codigoTotp(clave: Buffer | string, desplazamiento = 0, ahoraMs = Date.now(), digitos = 6): string {
  const secreto = typeof clave === "string" ? decodificarBase32(clave) : clave;
  const paso = BigInt(Math.floor(ahoraMs / 1000 / 30) + desplazamiento);
  const contador = Buffer.alloc(8);
  contador.writeBigUInt64BE(paso);
  const hmac = createHmac("sha1", secreto).update(contador).digest();
  const desde = (hmac[hmac.length - 1] ?? 0) & 0x0f;
  const numero =
    (((hmac[desde] ?? 0) & 0x7f) << 24) |
    ((hmac[desde + 1] ?? 0) << 16) |
    ((hmac[desde + 2] ?? 0) << 8) |
    (hmac[desde + 3] ?? 0);
  return String(numero % 10 ** digitos).padStart(digitos, "0");
}

const usados = new Map<string, Set<string>>();
/** Desplazamientos que Auth acepta (±1 paso): se rotan para no repetir el mismo código seguido. */
const DESPLAZAMIENTOS = [0, 1, -1] as const;

/**
 * Margen mínimo para usar el código del paso anterior: si el paso cambia antes de que Auth lo verifique,
 * queda a dos pasos y lo rechaza (el ingreso de la prueba no llega nunca a destino).
 */
const MARGEN_PASO_ANTERIOR_MS = 5_000;

/** Un código válido ahora para esa clave, evitando repetir el último que se usó. */
export function codigoSiguiente(clave: string, ahoraMs = Date.now()): string {
  const ya = usados.get(clave) ?? new Set<string>();
  const restaMs = 30_000 - (ahoraMs % 30_000);
  const candidatos = DESPLAZAMIENTOS.filter((d) => d !== -1 || restaMs >= MARGEN_PASO_ANTERIOR_MS).map((d) =>
    codigoTotp(clave, d, ahoraMs),
  );
  const libre = candidatos.find((c) => !ya.has(c)) ?? candidatos[0]!;
  if (ya.size >= DESPLAZAMIENTOS.length) ya.clear();
  ya.add(libre);
  usados.set(clave, ya);
  return libre;
}
