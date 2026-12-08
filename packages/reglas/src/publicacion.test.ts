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

  it("F-05: duración nula = no vence", () => {
    expect(fechaVencimiento(new Date(), null)).toBeNull();
  });

  it("rechaza duraciones inválidas", () => {
    for (const d of [0, -1, 1.5, Number.NaN]) expect(() => fechaVencimiento(new Date(), d)).toThrow(RangeError);
  });
});

describe("duracionDelTipo (F-05, F-08)", () => {
  const config = { simple_duracion_dias: null, destacado_duracion_dias: 30, premium_duracion_dias: 30 };

  it("toma la duración configurada por la clave del tipo", () => {
    expect(duracionDelTipo({ duracionClave: "simple_duracion_dias" }, config)).toBeNull();
    expect(duracionDelTipo({ duracionClave: "destacado_duracion_dias" }, config)).toBe(30);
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
