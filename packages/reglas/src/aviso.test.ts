import { describe, expect, it } from "vitest";
import {
  ESTADOS_AVISO,
  ErrorTransicion,
  puedeTransicionarAviso,
  transicionarAviso,
  type ContextoAviso,
  type EstadoAviso,
} from "./index";

/**
 * Tabla ESPERADA, escrita a mano e independiente de TRANSICIONES_AVISO.
 * Si alguien cambia la máquina sin tocar el negocio, esta matriz falla.
 */
const ESPERADO: Record<EstadoAviso, EstadoAviso[]> = {
  borrador: ["pendiente", "activa"],
  pendiente: ["activa", "rechazada"],
  activa: ["pausada", "vencida", "rechazada"],
  pausada: ["activa", "vencida"],
  vencida: ["activa", "pendiente"],
  rechazada: ["pendiente"],
};

const SIMPLE: ContextoAviso = { requierePago: false, pago: null };
const DE_PAGO_SIN_PAGO: ContextoAviso = { requierePago: true, pago: null };
const DE_PAGO_ACREDITADO: ContextoAviso = { requierePago: true, pago: "acreditado" };

describe("aviso: matriz completa de transiciones (6x6)", () => {
  const pares = ESTADOS_AVISO.flatMap((de) => ESTADOS_AVISO.map((a) => [de, a] as const));

  it("cubre los 36 pares", () => {
    expect(pares).toHaveLength(36);
  });

  // Contexto que satisface todas las guardas posibles para cada arista permitida.
  const ctxPara = (de: EstadoAviso, a: EstadoAviso): ContextoAviso =>
    de === "borrador" && a === "pendiente" ? DE_PAGO_SIN_PAGO : DE_PAGO_ACREDITADO;

  it.each(pares)("%s -> %s", (de, a) => {
    const permitido = ESPERADO[de].includes(a);
    // Simple vale para borrador->activa; el resto de aristas se prueban con su contexto válido.
    const ctx = de === "borrador" && a === "activa" ? SIMPLE : ctxPara(de, a);
    const r = puedeTransicionarAviso(de, a, ctx);
    if (permitido) {
      expect(r).toEqual({ ok: true });
    } else {
      expect(r).toEqual({ ok: false, motivo: "transicion_no_permitida" });
    }
  });

  it("ningún estado transiciona a sí mismo", () => {
    for (const e of ESTADOS_AVISO) {
      expect(puedeTransicionarAviso(e, e, DE_PAGO_ACREDITADO).ok).toBe(false);
    }
  });

  it("todo estado es alcanzable desde borrador", () => {
    const vistos = new Set<EstadoAviso>(["borrador"]);
    const cola: EstadoAviso[] = ["borrador"];
    while (cola.length) {
      const e = cola.shift()!;
      for (const s of ESPERADO[e]) {
        if (!vistos.has(s)) {
          vistos.add(s);
          cola.push(s);
        }
      }
    }
    expect([...vistos].sort()).toEqual([...ESTADOS_AVISO].sort());
  });
});

describe("aviso: reglas aprobadas (guardas)", () => {
  it("Simple se publica directo: borrador -> activa", () => {
    expect(puedeTransicionarAviso("borrador", "activa", SIMPLE)).toEqual({ ok: true });
  });

  it("Simple no pasa por pendiente al enviar", () => {
    expect(puedeTransicionarAviso("borrador", "pendiente", SIMPLE)).toEqual({
      ok: false,
      motivo: "no_requiere_pago",
    });
  });

  it("Destacado/Premium no se publican directo desde borrador", () => {
    expect(puedeTransicionarAviso("borrador", "activa", DE_PAGO_SIN_PAGO)).toEqual({
      ok: false,
      motivo: "requiere_pago",
    });
    expect(puedeTransicionarAviso("borrador", "activa", DE_PAGO_ACREDITADO)).toEqual({
      ok: false,
      motivo: "requiere_pago",
    });
  });

  it("Destacado/Premium quedan pendientes: borrador -> pendiente", () => {
    expect(puedeTransicionarAviso("borrador", "pendiente", DE_PAGO_SIN_PAGO)).toEqual({ ok: true });
  });

  it.each(["pendiente", "rechazado", "reembolsado", null] as const)(
    "de pago con pago=%s no pasa de pendiente a activa",
    (pago) => {
      expect(puedeTransicionarAviso("pendiente", "activa", { requierePago: true, pago })).toEqual({
        ok: false,
        motivo: "pago_no_acreditado",
      });
    },
  );

  it("de pago con pago acreditado sí pasa de pendiente a activa", () => {
    expect(puedeTransicionarAviso("pendiente", "activa", DE_PAGO_ACREDITADO)).toEqual({ ok: true });
  });

  it("pendiente -> rechazada no depende del pago", () => {
    expect(puedeTransicionarAviso("pendiente", "rechazada", DE_PAGO_SIN_PAGO)).toEqual({ ok: true });
  });

  it("revisión posterior del Simple: activa -> rechazada (D-08)", () => {
    expect(puedeTransicionarAviso("activa", "rechazada", SIMPLE)).toEqual({ ok: true });
  });

  it("rechazada -> pendiente (y no a borrador)", () => {
    expect(puedeTransicionarAviso("rechazada", "pendiente", SIMPLE)).toEqual({ ok: true });
    expect(puedeTransicionarAviso("rechazada", "borrador", SIMPLE).ok).toBe(false);
  });

  it("vencida -> activa (renovar, BO) y vencida -> pendiente (republicar)", () => {
    expect(puedeTransicionarAviso("vencida", "activa", DE_PAGO_ACREDITADO)).toEqual({ ok: true });
    expect(puedeTransicionarAviso("vencida", "pendiente", DE_PAGO_SIN_PAGO)).toEqual({ ok: true });
    expect(puedeTransicionarAviso("vencida", "borrador", SIMPLE).ok).toBe(false);
  });

  it("nada vuelve a borrador", () => {
    for (const de of ESTADOS_AVISO) {
      expect(puedeTransicionarAviso(de, "borrador", DE_PAGO_ACREDITADO).ok).toBe(false);
    }
  });
});

describe("transicionarAviso", () => {
  it("devuelve el estado destino si es válida", () => {
    expect(transicionarAviso("activa", "pausada", SIMPLE)).toBe("pausada");
  });

  it("lanza ErrorTransicion con el motivo si no lo es", () => {
    expect(() => transicionarAviso("vencida", "pausada", SIMPLE)).toThrow(ErrorTransicion);
    try {
      transicionarAviso("pendiente", "activa", DE_PAGO_SIN_PAGO);
    } catch (e) {
      expect(e).toBeInstanceOf(ErrorTransicion);
      expect((e as ErrorTransicion).motivo).toBe("pago_no_acreditado");
    }
  });
});
