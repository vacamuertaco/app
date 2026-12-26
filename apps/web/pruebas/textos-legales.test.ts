import { describe, expect, it } from "vitest";
import { TEXTOS_COOKIES, TEXTOS_PRIVACIDAD, TEXTOS_REGLAS, TEXTOS_TERMINOS } from "../app/(sitio)/_vistas/textos-legales";

// Los títulos y su orden son los del diseño (Legal.dc.html).
describe("textos legales", () => {
  it.each([
    ["terminos", TEXTOS_TERMINOS, 13, "Quiénes somos", "Contacto"],
    ["privacidad", TEXTOS_PRIVACIDAD, 12, "Responsable de los datos", "Contacto"],
    ["reglas", TEXTOS_REGLAS, 11, "Qué se puede publicar", "Reportes"],
    ["cookies", TEXTOS_COOKIES, 6, "Qué son las cookies", "Contacto"],
  ])("%s: todas las secciones tienen texto y no quedan marcas por completar", (_, textos, cantidad, primera, ultima) => {
    const titulos = Object.keys(textos);
    expect(titulos).toHaveLength(cantidad);
    expect(titulos[0]).toBe(primera);
    expect(titulos.at(-1)).toBe(ultima);
    for (const bloques of Object.values(textos)) expect(bloques.length).toBeGreaterThan(0);
    expect(JSON.stringify(textos)).not.toMatch(/●|a definir|a redactar/i);
  });
});
