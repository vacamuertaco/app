import { describe, expect, it } from "vitest";
import { dentroDelLimiteDiario, duracionDelTipo, estadoAlPublicar, fechaVencimiento, requierePago } from "./index";

describe("requierePago (regla de datos, no de nombres)", () => {
  it("$0 no requiere pago; $18.000 y $45.000 sí", () => {
    expect(requierePago({ precioArs: 0 })).toBe(false);
    expect(requierePago({ precioArs: 18000 })).toBe(true);
    expect(requierePago({ precioArs: 45000 })).toBe(true);
  });
});

describe("estadoAlPublicar (F-01)", () => {
  it("sin pago se publica al instante", () => {
    expect(estadoAlPublicar({ requierePago: false, pago: null })).toBe("activa");
  });
  it("con pago queda en borrador hasta que se acredite", () => {
    expect(estadoAlPublicar({ requierePago: true, pago: null })).toBe("borrador");
    expect(estadoAlPublicar({ requierePago: true, pago: "pendiente" })).toBe("borrador");
    expect(estadoAlPublicar({ requierePago: true, pago: "acreditado" })).toBe("activa");
  });
});

describe("fechaVencimiento", () => {
  it("suma días corridos en UTC sin mutar la fecha de entrada", () => {
    const inicio = new Date("2026-12-01T10:00:00Z");
    expect(fechaVencimiento(inicio, 30)?.toISOString()).toBe("2026-12-31T10:00:00.000Z");
    expect(inicio.toISOString()).toBe("2026-12-01T10:00:00.000Z");
  });

  it("cruza fin de mes y de año", () => {
    expect(fechaVencimiento(new Date("2026-12-20T00:00:00Z"), 30)?.toISOString()).toBe("2027-01-19T00:00:00.000Z");
  });

  it("T109: 180 días por defecto, y 1 y 365 en los extremos del rango configurable", () => {
    const publicado = new Date("2026-12-14T15:30:00Z");
    expect(fechaVencimiento(publicado, 180)?.toISOString()).toBe("2027-06-12T15:30:00.000Z");
    expect(fechaVencimiento(publicado, 1)?.toISOString()).toBe("2026-12-15T15:30:00.000Z");
    expect(fechaVencimiento(publicado, 365)?.toISOString()).toBe("2027-12-14T15:30:00.000Z");
  });

  it("T109: cambiar la duración recalcula desde la fecha de publicación, no desde hoy", () => {
    const publicado = new Date("2026-08-01T12:00:00Z");
    expect(fechaVencimiento(publicado, 180)?.toISOString()).toBe("2027-01-28T12:00:00.000Z");
    // Con 120 días vencería el 29/11: ya pasó (hoy es 14/12/2026), así que pasaría a vencido.
    const nueva = fechaVencimiento(publicado, 120);
    expect(nueva?.toISOString()).toBe("2026-11-29T12:00:00.000Z");
    expect(nueva && nueva.getTime() <= new Date("2026-12-14T00:00:00Z").getTime()).toBe(true);
  });

  it("T109: una duración fuera de los enteros positivos no se acepta", () => {
    for (const d of [0, -180, 180.5, Number.POSITIVE_INFINITY]) expect(() => fechaVencimiento(new Date(), d)).toThrow(RangeError);
  });

  it("duración nula = no vence (regla genérica)", () => {
    expect(fechaVencimiento(new Date(), null)).toBeNull();
  });

  it("rechaza duraciones inválidas", () => {
    for (const d of [0, -1, 1.5, Number.NaN]) expect(() => fechaVencimiento(new Date(), d)).toThrow(RangeError);
  });
});

describe("duracionDelTipo (F-05, F-08)", () => {
  const config = { simple_duracion_dias: 180, destacado_duracion_dias: 30, premium_duracion_dias: 30 };

  it("toma la duración configurada por la clave del tipo", () => {
    expect(duracionDelTipo({ duracionClave: "simple_duracion_dias" }, config)).toBe(180);
    expect(duracionDelTipo({ duracionClave: "destacado_duracion_dias" }, config)).toBe(30);
  });

  it("al cambiar la configuración cambia la duración sin tocar código", () => {
    expect(duracionDelTipo({ duracionClave: "simple_duracion_dias" }, { ...config, simple_duracion_dias: 90 })).toBe(90);
    expect(duracionDelTipo({ duracionClave: "destacado_duracion_dias" }, { ...config, simple_duracion_dias: 90 })).toBe(30);
  });

  it("una clave sin configurar es un error, no 'no vence'", () => {
    expect(() => duracionDelTipo({ duracionClave: "otra" }, config)).toThrow(RangeError);
  });
});

describe("dentroDelLimiteDiario (DA-20)", () => {
  it("5 por día: el sexto no", () => {
    expect(dentroDelLimiteDiario(4, 5)).toBe(true);
    expect(dentroDelLimiteDiario(5, 5)).toBe(false);
  });
  it("límite nulo = sin límite", () => {
    expect(dentroDelLimiteDiario(1000, null)).toBe(true);
  });
});
