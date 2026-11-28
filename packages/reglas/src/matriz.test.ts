import { describe, expect, it } from "vitest";
import {
  ESTADOS_AVISO,
  EVENTOS_AVISO,
  NUEVO,
  ORIGENES_AVISO,
  TRANSICIONES_AVISO,
  paresEstadosAviso,
  type EstadoAviso,
} from "./aviso";
import { CATEGORIAS_ACTOR } from "./tipos";

/**
 * Consistencia de la matriz exportada como DATOS. T42 genera desde acá la restricción en la
 * base, así que la matriz tiene que ser serializable, determinista y completa.
 */
describe("matriz del aviso: consistencia", () => {
  it("es datos puros (sobrevive a JSON) e inmutable", () => {
    expect(JSON.parse(JSON.stringify(TRANSICIONES_AVISO))).toEqual(TRANSICIONES_AVISO);
    expect(Object.isFrozen(TRANSICIONES_AVISO)).toBe(true);
    for (const f of TRANSICIONES_AVISO) {
      expect(Object.isFrozen(f)).toBe(true);
      expect(Object.isFrozen(f.actores)).toBe(true);
    }
  });

  it("solo usa orígenes, destinos, eventos y actores conocidos", () => {
    for (const f of TRANSICIONES_AVISO) {
      expect(ORIGENES_AVISO).toContain(f.origen);
      expect(ESTADOS_AVISO).toContain(f.destino);
      expect(EVENTOS_AVISO).toContain(f.evento);
      expect(f.actores.length).toBeGreaterThan(0);
      for (const a of f.actores) expect(CATEGORIAS_ACTOR).toContain(a);
      expect(f.fuente).toMatch(/PRD §9\.[14]|D-08/);
    }
  });

  it("es determinista: dos filas con el mismo (origen, evento) se excluyen por tipo", () => {
    const grupos = new Map<string, string[]>();
    for (const f of TRANSICIONES_AVISO) {
      const k = `${f.origen}|${f.evento}`;
      grupos.set(k, [...(grupos.get(k) ?? []), f.tipos]);
    }
    for (const [clave, tipos] of grupos) {
      if (tipos.length === 1) continue;
      expect(tipos.sort(), clave).toEqual(["con_precio", "sin_precio"]);
    }
  });

  it("todos los eventos se usan y todos los estados son alcanzables desde nuevo", () => {
    expect(new Set(TRANSICIONES_AVISO.map((f) => f.evento))).toEqual(new Set(EVENTOS_AVISO));
    const vistos = new Set<string>([NUEVO]);
    let cambio = true;
    while (cambio) {
      cambio = false;
      for (const f of TRANSICIONES_AVISO) {
        if (vistos.has(f.origen) && !vistos.has(f.destino)) {
          vistos.add(f.destino);
          cambio = true;
        }
      }
    }
    for (const e of ESTADOS_AVISO) expect(vistos.has(e), e).toBe(true);
  });

  it("solo se llega a borrador desde nuevo (nada vuelve a borrador)", () => {
    const haciaBorrador = TRANSICIONES_AVISO.filter((f) => f.destino === "borrador");
    expect(haciaBorrador.map((f) => f.origen)).toEqual([NUEVO]);
  });

  it("pares (origen, destino) exactos del PRD §9.1 + D-08, para la restricción de la base", () => {
    const esperado: Array<[string, EstadoAviso]> = [
      ["nuevo", "borrador"],
      ["nuevo", "pendiente"],
      ["nuevo", "activa"], // D-08
      ["borrador", "activa"], // D-08
      ["borrador", "pendiente"],
      ["pendiente", "activa"],
      ["pendiente", "rechazada"],
      ["activa", "rechazada"], // D-08, revisión posterior
      ["rechazada", "pendiente"],
      ["activa", "pausada"],
      ["pausada", "activa"],
      ["activa", "vencida"],
      ["pausada", "vencida"],
      ["vencida", "activa"],
      ["vencida", "pendiente"],
    ];
    const norm = (p: readonly [string, string]) => `${p[0]}>${p[1]}`;
    expect(paresEstadosAviso().map(norm).sort()).toEqual(esperado.map(norm).sort());
  });

  it("PRD §8.5 en los datos: entrar a pendiente o rechazada vacía vence_en; solo aprobar, renovar y publicar sin precio lo calculan", () => {
    for (const f of TRANSICIONES_AVISO) {
      if (f.destino === "pendiente" || f.destino === "rechazada") {
        expect(f.vencimiento, `${f.origen}+${f.evento}`).toBe("vaciar");
      }
    }
    const calculan = TRANSICIONES_AVISO.filter((f) => f.vencimiento === "calcular").map((f) => `${f.origen}+${f.evento}:${f.tipos}`);
    expect(calculan.sort()).toEqual(
      ["borrador+publicar:sin_precio", "nuevo+publicar:sin_precio", "pendiente+aprobar:todos", "vencida+renovar:todos"].sort(),
    );
  });

  it("publicar y enviar fijan enviado_en", () => {
    for (const f of TRANSICIONES_AVISO) {
      expect(f.fijaEnvio, `${f.origen}+${f.evento}`).toBe(f.evento === "publicar" || f.evento === "enviar");
    }
  });

  it("solo renovar se habilita con el pago de la renovación", () => {
    for (const f of TRANSICIONES_AVISO) {
      expect(f.pagoHabilitante, `${f.origen}+${f.evento}`).toBe(f.evento === "renovar" ? "renovacion" : "vigente");
    }
  });

  it("los pares no se repiten", () => {
    const pares = paresEstadosAviso().map((p) => `${p[0]}>${p[1]}`);
    expect(new Set(pares).size).toBe(pares.length);
  });
});
