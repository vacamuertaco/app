import { describe, expect, it } from "vitest";
import { codigoSiguiente, codigoTotp, decodificarBase32 } from "../e2e/totp";

/* Vectores de prueba del RFC 6238 (apéndice B), clave ASCII «12345678901234567890», SHA-1. */
const CLAVE_RFC = Buffer.from("12345678901234567890");

describe("TOTP de las pruebas E2E (RFC 6238)", () => {
  it("coincide con los vectores del RFC (8 dígitos)", () => {
    const vectores: Array<[number, string]> = [
      [59, "94287082"],
      [1111111109, "07081804"],
      [1111111111, "14050471"],
      [1234567890, "89005924"],
      [2000000000, "69279037"],
      [20000000000, "65353130"],
    ];
    for (const [segundos, esperado] of vectores) {
      expect(codigoTotp(CLAVE_RFC, 0, segundos * 1000, 8), String(segundos)).toBe(esperado);
    }
  });

  it("a 6 dígitos son los últimos 6 del vector, y el desplazamiento corre de a 30 s", () => {
    expect(codigoTotp(CLAVE_RFC, 0, 59_000)).toBe("287082");
    expect(codigoTotp(CLAVE_RFC, 1, 59_000)).toBe(codigoTotp(CLAVE_RFC, 0, 89_000));
    expect(codigoTotp(CLAVE_RFC, -1, 59_000)).toBe(codigoTotp(CLAVE_RFC, 0, 29_000));
  });

  it("decodifica base32 (mayúsculas o minúsculas, con espacios o relleno)", () => {
    // «12345678901234567890» en base32.
    const b32 = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    expect(decodificarBase32(b32).toString()).toBe("12345678901234567890");
    expect(decodificarBase32(b32.toLowerCase().replace(/(.{4})/g, "$1 ")).toString()).toBe("12345678901234567890");
    expect(() => decodificarBase32("no-es-base32!")).toThrow();
    expect(codigoTotp("GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ", 0, 59_000)).toBe("287082");
  });

  it("codigoSiguiente rota entre los pasos que Auth acepta", () => {
    const clave = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    const a = codigoSiguiente(clave, 45_000);
    const b = codigoSiguiente(clave, 45_000);
    const c = codigoSiguiente(clave, 45_000);
    expect(new Set([a, b, c]).size).toBe(3);
    expect(a).toBe(codigoTotp(clave, 0, 45_000));
  });

  it("sobre el final del paso no usa el código anterior, que vencería antes de verificarse", () => {
    const clave = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
    const dados = [1, 2, 3, 4].map(() => codigoSiguiente(clave, 59_000));
    expect(dados).not.toContain(codigoTotp(clave, -1, 59_000));
  });
});
