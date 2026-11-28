import { describe, expect, it } from "vitest";
import { enRevision, estadoAlEnviar, fechaVencimiento, requierePago } from "./index";

describe("requierePago (regla de datos, no de nombres)", () => {
  it("Simple $0 no requiere pago; Destacado y Premium sí", () => {
    expect(requierePago({ precioArs: 0 })).toBe(false);
    expect(requierePago({ precioArs: 18000 })).toBe(true);
    expect(requierePago({ precioArs: 45000 })).toBe(true);
  });
});

describe("estadoAlEnviar", () => {
  it("Simple se publica directo; de pago queda pendiente", () => {
    expect(estadoAlEnviar({ requierePago: false })).toBe("activa");
    expect(estadoAlEnviar({ requierePago: true })).toBe("pendiente");
  });
});

describe("enRevision", () => {
  it("de pago: solo cuando el pago está acreditado", () => {
    expect(enRevision("pendiente", { requierePago: true, pago: null })).toBe(false);
    expect(enRevision("pendiente", { requierePago: true, pago: "pendiente" })).toBe(false);
    expect(enRevision("pendiente", { requierePago: true, pago: "rechazado" })).toBe(false);
    expect(enRevision("pendiente", { requierePago: true, pago: "acreditado" })).toBe(true);
  });

  it("sin pago: pendiente ya está en revisión", () => {
    expect(enRevision("pendiente", { requierePago: false, pago: null })).toBe(true);
  });

  it("solo aplica al estado pendiente", () => {
    for (const e of ["borrador", "activa", "pausada", "vencida", "rechazada"] as const) {
      expect(enRevision(e, { requierePago: true, pago: "acreditado" })).toBe(false);
    }
  });
});

describe("fechaVencimiento", () => {
  it("suma días corridos en UTC sin mutar la fecha de entrada", () => {
    const inicio = new Date("2026-12-01T10:00:00Z");
    expect(fechaVencimiento(inicio, 15).toISOString()).toBe("2026-12-16T10:00:00.000Z");
    expect(fechaVencimiento(inicio, 30).toISOString()).toBe("2026-12-31T10:00:00.000Z");
    expect(inicio.toISOString()).toBe("2026-12-01T10:00:00.000Z");
  });

  it("cruza fin de mes y de año", () => {
    expect(fechaVencimiento(new Date("2026-12-20T00:00:00Z"), 30).toISOString()).toBe(
      "2027-01-19T00:00:00.000Z",
    );
  });
});
