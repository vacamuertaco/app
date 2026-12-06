import { describe, expect, it, vi } from "vitest";

vi.mock("@/lib/cuenta/config", () => ({ SOPORTE_EMAIL: "soporte@vacamuerta.co" }));

const { conSiguiente, esGmail } = await import("../app/cuenta/_lib/enlaces");
const { datosSesion } = await import("../app/cuenta/_lib/sesion");

describe("enlaces de cuenta", () => {
  it("conSiguiente solo agrega ?next= si no es el destino por defecto", () => {
    expect(conSiguiente("/cuenta/crear", null)).toBe("/cuenta/crear");
    expect(conSiguiente("/cuenta/crear", "/cuenta")).toBe("/cuenta/crear");
    expect(conSiguiente("/cuenta/crear", "/cuenta/x?a=1")).toBe("/cuenta/crear?next=%2Fcuenta%2Fx%3Fa%3D1");
  });
  it("esGmail detecta gmail y googlemail (para «Abrir Gmail»)", () => {
    expect(esGmail("Ana@GMAIL.com")).toBe(true);
    expect(esGmail("ana@googlemail.com")).toBe(true);
    expect(esGmail("ana@gmail.com.ar")).toBe(false);
    expect(esGmail("ana@empresa.com")).toBe(false);
  });
});

describe("datosSesion", () => {
  it("arma nombre, nombre completo e iniciales", () => {
    expect(datosSesion("  Martín   Gómez Paz ")).toEqual({
      nombre: "Martín",
      nombreCompleto: "Martín Gómez Paz",
      iniciales: "MP",
    });
    expect(datosSesion("Acme")).toEqual({ nombre: "Acme", nombreCompleto: "Acme", iniciales: "AC" });
  });
});
