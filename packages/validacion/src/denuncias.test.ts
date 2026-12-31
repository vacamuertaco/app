import { describe, expect, it } from "vitest";
import { MOTIVOS_DENUNCIA, esAccionModeracion, esMotivoDenuncia, esquemaDenuncia, etiquetaMotivoDenuncia, validarMotivoModeracion } from "./denuncias";
import { validar } from "./index";
import { msg } from "./mensajes";

const OK = { motivo: "falso", descripcion: "El precio publicado no es el real.", email: "" };

describe("denuncia", () => {
  it("motivo y descripción alcanzan; el email es opcional y se normaliza", () => {
    expect(validar(esquemaDenuncia, OK)).toEqual({ ok: true, datos: OK });
    const v = validar(esquemaDenuncia, { ...OK, email: " Lucia@Ejemplo.com " });
    expect(v.ok && v.datos.email).toBe("lucia@ejemplo.com");
  });

  it("marca cada campo con su texto", () => {
    const v = validar(esquemaDenuncia, { motivo: "", descripcion: "  corta  ", email: "mal" });
    expect(v).toEqual({
      ok: false,
      errores: { motivo: msg("denMotivo"), descripcion: msg("denDescripcion"), email: msg("denEmail") },
    });
  });

  it("no acepta motivos inventados, textos larguísimos ni tipos raros", () => {
    expect(validar(esquemaDenuncia, { ...OK, motivo: "x'; drop" }).ok).toBe(false);
    expect(validar(esquemaDenuncia, { ...OK, descripcion: "a".repeat(1001) }).ok).toBe(false);
    expect(validar(esquemaDenuncia, { motivo: ["falso"], descripcion: { a: 1 }, email: 3 }).ok).toBe(false);
  });

  it("siete motivos con etiqueta", () => {
    expect(MOTIVOS_DENUNCIA).toHaveLength(7);
    expect(esMotivoDenuncia("pide_dinero")).toBe(true);
    expect(esMotivoDenuncia("estafa")).toBe(false);
    expect(etiquetaMotivoDenuncia("no_disponible")).toBe("Ya no está disponible");
  });
});

describe("motivo de moderación", () => {
  it("es obligatorio, de 5 a 500 caracteres, sin contar espacios de más", () => {
    expect(validarMotivoModeracion("  Pide dinero  ")).toEqual({ ok: true, motivo: "Pide dinero" });
    for (const v of ["", "    a    ", null, undefined, 12]) expect(validarMotivoModeracion(v)).toEqual({ ok: false, mensaje: msg("modMotivo") });
    expect(validarMotivoModeracion("a".repeat(501))).toEqual({ ok: false, mensaje: msg("modMotivoLargo") });
  });
  it("solo pausar, reactivar y eliminar", () => {
    expect(["pausar", "reactivar", "eliminar"].every(esAccionModeracion)).toBe(true);
    expect(esAccionModeracion("aprobar")).toBe(false);
  });
});
