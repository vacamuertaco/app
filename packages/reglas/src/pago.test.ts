import { describe, expect, it } from "vitest";
import { ESTADOS_PAGO, maquinaPago, puedeTransicionarPago, type EstadoPago } from "./index";

/** Tabla ESPERADA a mano, independiente de TRANSICIONES_PAGO. PROVISORIA hasta PRD §9.2. */
const ESPERADO: Record<EstadoPago, EstadoPago[]> = {
  pendiente: ["acreditado", "rechazado"],
  acreditado: ["reembolsado"],
  rechazado: [],
  reembolsado: [],
};

describe("pago: matriz completa de transiciones (4x4)", () => {
  const pares = ESTADOS_PAGO.flatMap((de) => ESTADOS_PAGO.map((a) => [de, a] as const));

  it("cubre los 16 pares", () => {
    expect(pares).toHaveLength(16);
  });

  it.each(pares)("%s -> %s", (de, a) => {
    const r = puedeTransicionarPago(de, a);
    if (ESPERADO[de].includes(a)) expect(r).toEqual({ ok: true });
    else expect(r).toEqual({ ok: false, motivo: "transicion_no_permitida" });
  });

  it("rechazado y reembolsado son finales", () => {
    expect(maquinaPago.esFinal("rechazado")).toBe(true);
    expect(maquinaPago.esFinal("reembolsado")).toBe(true);
    expect(maquinaPago.esFinal("pendiente")).toBe(false);
    expect(maquinaPago.esFinal("acreditado")).toBe(false);
  });

  it("no se puede reembolsar un pago que no se acreditó", () => {
    expect(puedeTransicionarPago("pendiente", "reembolsado").ok).toBe(false);
    expect(puedeTransicionarPago("rechazado", "reembolsado").ok).toBe(false);
  });
});
