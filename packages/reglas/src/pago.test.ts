import { describe, expect, it } from "vitest";
import {
  ESTADOS_PAGO,
  EVENTOS_PAGO,
  TRANSICIONES_PAGO,
  esFinalPago,
  transicionarPago,
  type EstadoPago,
  type EventoPago,
} from "./pago";
import { CATEGORIAS_ACTOR, type CategoriaActor } from "./tipos";

/** Tabla ESPERADA del PRD §9.2, escrita a mano e independiente de TRANSICIONES_PAGO. */
const ESPERADO: Array<{
  origen: EstadoPago;
  evento: EventoPago;
  destino: EstadoPago;
  actores: CategoriaActor[];
  reutilizaPago: boolean;
}> = [
  { origen: "pendiente", evento: "acreditar", destino: "acreditado", actores: ["sistema", "backoffice"], reutilizaPago: false },
  { origen: "pendiente", evento: "rechazar", destino: "rechazado", actores: ["sistema", "backoffice"], reutilizaPago: false },
  { origen: "rechazado", evento: "reintentar", destino: "pendiente", actores: ["anunciante"], reutilizaPago: true },
  { origen: "acreditado", evento: "reembolsar", destino: "reembolsado", actores: ["backoffice"], reutilizaPago: false },
];

const buscar = (o: EstadoPago, e: EventoPago) => ESPERADO.find((x) => x.origen === o && x.evento === e);

describe("pago: matriz completa (4 estados × 4 eventos × 3 actores)", () => {
  const casos = ESTADOS_PAGO.flatMap((o) =>
    EVENTOS_PAGO.flatMap((e) => CATEGORIAS_ACTOR.map((a) => [o, e, a] as const)),
  );

  it("cubre los 48 casos", () => {
    expect(casos).toHaveLength(48);
  });

  it.each(casos)("%s + %s por %s", (origen, evento, actor) => {
    const esperado = buscar(origen, evento);
    const r = transicionarPago(origen, evento, { actor });
    if (!esperado) {
      expect(r).toEqual({ ok: false, error: { codigo: "transicion_invalida", origen, evento } });
    } else if (!esperado.actores.includes(actor)) {
      expect(r).toEqual({ ok: false, error: { codigo: "actor_no_permitido", origen, evento } });
    } else {
      expect(r).toEqual({ ok: true, estado: esperado.destino, reutilizaPago: esperado.reutilizaPago });
    }
  });

  it("la matriz exportada coincide con la tabla esperada", () => {
    const norm = (f: { origen: string; evento: string; destino: string; actores: readonly string[] }) =>
      `${f.origen}|${f.evento}|${f.destino}|${[...f.actores].sort().join(",")}`;
    expect(TRANSICIONES_PAGO.map(norm).sort()).toEqual(ESPERADO.map(norm).sort());
  });
});

describe("pago: reglas del PRD §9.2", () => {
  it("no se puede acreditar dos veces", () => {
    expect(transicionarPago("acreditado", "acreditar", { actor: "backoffice" })).toMatchObject({
      ok: false,
      error: { codigo: "transicion_invalida" },
    });
  });

  it("reembolsado es final: no tiene salidas", () => {
    expect(esFinalPago("reembolsado")).toBe(true);
    for (const e of EVENTOS_PAGO) {
      expect(transicionarPago("reembolsado", e, { actor: "backoffice" }).ok).toBe(false);
    }
  });

  it("rechazado NO es final: el reintento lo vuelve a pendiente reutilizando el mismo pago", () => {
    expect(esFinalPago("rechazado")).toBe(false);
    expect(transicionarPago("rechazado", "reintentar", { actor: "anunciante" })).toEqual({
      ok: true,
      estado: "pendiente",
      reutilizaPago: true,
    });
  });

  it("solo se reembolsa lo acreditado, y solo desde BackOffice", () => {
    expect(transicionarPago("pendiente", "reembolsar", { actor: "backoffice" }).ok).toBe(false);
    expect(transicionarPago("rechazado", "reembolsar", { actor: "backoffice" }).ok).toBe(false);
    expect(transicionarPago("acreditado", "reembolsar", { actor: "sistema" })).toMatchObject({
      error: { codigo: "actor_no_permitido" },
    });
  });

  it("solo el webhook o BackOffice rechazan; solo el anunciante reintenta", () => {
    expect(transicionarPago("pendiente", "rechazar", { actor: "anunciante" })).toMatchObject({
      error: { codigo: "actor_no_permitido" },
    });
    for (const actor of ["backoffice", "sistema"] as const) {
      expect(transicionarPago("rechazado", "reintentar", { actor })).toMatchObject({
        error: { codigo: "actor_no_permitido" },
      });
    }
  });

  it("el anunciante no puede acreditar su propio pago", () => {
    expect(transicionarPago("pendiente", "acreditar", { actor: "anunciante" })).toMatchObject({
      error: { codigo: "actor_no_permitido" },
    });
  });

  it("no hay filas duplicadas (origen, evento)", () => {
    const claves = TRANSICIONES_PAGO.map((f) => `${f.origen}|${f.evento}`);
    expect(new Set(claves).size).toBe(claves.length);
  });
});
