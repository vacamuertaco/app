import { describe, expect, it } from "vitest";
import { DESTINO_POR_DEFECTO, destinoSeguro } from "./destino";

describe("destino seguro después de ingresar (lista blanca, sin open redirect)", () => {
  it.each([
    ["/cuenta", "/cuenta"],
    ["/cuenta/", "/cuenta"],
    ["/cuenta/publicar", "/cuenta/publicar"],
    ["/cuenta/avisos/123", "/cuenta/avisos/123"],
    ["/cuenta/ajustes?x=1#y", "/cuenta/ajustes"],
  ])("permite %j → %j", (entrada, salida) => {
    expect(destinoSeguro(entrada)).toBe(salida);
  });

  it.each([
    "https://evil.example/cuenta",
    "//evil.example/cuenta",
    "/\\evil.example",
    "\\\\evil.example",
    "javascript:alert(1)",
    "/cuenta/../admin",
    "/cuenta/ingresar",
    "/cuenta/crear",
    "/auth/callback",
    "/",
    "/cuenta%2F..%2F..%2Fadmin",
    "/cuenta/avisos/\u0000x",
    " /cuenta",
    "",
    "/cuenta/" + "a".repeat(400),
  ])("descarta %j", (entrada) => {
    expect(destinoSeguro(entrada)).toBe(DESTINO_POR_DEFECTO);
  });

  it("descarta lo que no es texto", () => {
    expect(destinoSeguro(undefined)).toBe(DESTINO_POR_DEFECTO);
    expect(destinoSeguro(null)).toBe(DESTINO_POR_DEFECTO);
    expect(destinoSeguro(["/cuenta"])).toBe(DESTINO_POR_DEFECTO);
  });
});
