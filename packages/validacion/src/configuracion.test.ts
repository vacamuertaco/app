import { describe, expect, it } from "vitest";
import { VIGENCIA_SIMPLE, validarVigenciaSimple } from "./configuracion";

describe("validarVigenciaSimple (T109)", () => {
  it("el rango y el valor por defecto son los de la decisión del fundador", () => {
    expect(VIGENCIA_SIMPLE).toEqual({ minimo: 1, maximo: 365, porDefecto: 180, avisoPrevioDias: 7 });
  });

  it("acepta el mínimo, el máximo y el valor por defecto", () => {
    expect(validarVigenciaSimple("1")).toEqual({ ok: true, dias: 1 });
    expect(validarVigenciaSimple("180")).toEqual({ ok: true, dias: 180 });
    expect(validarVigenciaSimple(" 365 ")).toEqual({ ok: true, dias: 365 });
    expect(validarVigenciaSimple(90)).toEqual({ ok: true, dias: 90 });
  });

  it("rechaza lo que está fuera del rango, con el texto del diseño", () => {
    for (const v of ["0", "366", "400", 0, 366, -1]) {
      const r = validarVigenciaSimple(v);
      expect(r).toMatchObject({ ok: false, clave: "configVigenciaRango", mensaje: "Tiene que ser entre 1 y 365 días." });
    }
  });

  it("rechaza vacío, texto, decimales, signos y números gigantes", () => {
    expect(validarVigenciaSimple("")).toMatchObject({ ok: false, mensaje: "Completá este campo." });
    expect(validarVigenciaSimple("   ")).toMatchObject({ ok: false, mensaje: "Completá este campo." });
    expect(validarVigenciaSimple(null)).toMatchObject({ ok: false, clave: "configCampoObligatorio" });
    expect(validarVigenciaSimple(undefined)).toMatchObject({ ok: false, clave: "configCampoObligatorio" });
    for (const v of ["abc", "12,5", "12.5", "-5", "+5", "1e2", "0x10", "9999999", 12.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(validarVigenciaSimple(v), String(v)).toMatchObject({ ok: false, clave: "configSoloEnteros", mensaje: "Escribí solo números enteros." });
    }
  });
});
