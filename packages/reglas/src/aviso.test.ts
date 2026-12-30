import { describe, expect, it } from "vitest";
import {
  ACTORES_AVISO,
  ESTADOS_AVISO,
  ErrorTransicion,
  accionesDisponibles,
  esEditable,
  esPublico,
  puedeTransicionarAviso,
  transicionarAviso,
  type ActorAviso,
  type ContextoAviso,
  type EstadoAviso,
} from "./index";

/**
 * Tabla ESPERADA, escrita a mano e independiente de la implementación:
 * PRD §9.1 + F-01 (sin pendiente ni rechazada) + F-02 + F-05 + MisAvisos.dc.html.
 * Clave "de>a" -> actores que pueden recorrerla.
 */
const ESPERADO: Record<string, ActorAviso[]> = {
  "borrador>activa": ["anunciante", "sistema"],
  "borrador>eliminada": ["anunciante", "moderacion"],
  "activa>pausada": ["anunciante", "moderacion", "sistema"],
  "activa>vencida": ["sistema"],
  "activa>eliminada": ["anunciante", "moderacion"],
  "pausada>activa": ["anunciante", "moderacion"],
  "pausada>vencida": ["sistema"],
  "pausada>eliminada": ["anunciante", "moderacion"],
  "vencida>activa": ["anunciante", "moderacion"],
  "vencida>eliminada": ["anunciante", "moderacion"],
};

const AHORA = new Date("2026-12-07T12:00:00Z");
const PASADO = new Date("2026-12-01T00:00:00Z");
const FUTURO = new Date("2027-01-01T00:00:00Z");

/** Contexto que satisface todas las guardas de la arista (para aislar tabla y actores). */
function ctxValido(de: EstadoAviso, a: EstadoAviso, actor: ActorAviso): ContextoAviso {
  return {
    actor,
    requierePago: false,
    pago: null,
    pausadaPor: "anunciante",
    venceEn: a === "vencida" ? PASADO : FUTURO,
    ahora: AHORA,
  };
}

describe("aviso: matriz completa de transiciones (5 estados x 5 estados x 3 actores)", () => {
  const casos = ESTADOS_AVISO.flatMap((de) =>
    ESTADOS_AVISO.flatMap((a) => ACTORES_AVISO.map((actor) => [de, a, actor] as const)),
  );

  it("cubre los 75 casos", () => {
    expect(casos).toHaveLength(75);
  });

  it.each(casos)("%s -> %s por %s", (de, a, actor) => {
    const arista = ESPERADO[`${de}>${a}`];
    const r = puedeTransicionarAviso(de, a, ctxValido(de, a, actor));
    if (!arista) expect(r).toEqual({ ok: false, motivo: "transicion_no_permitida" });
    else if (!arista.includes(actor)) expect(r).toEqual({ ok: false, motivo: "actor_no_permitido" });
    else expect(r).toEqual({ ok: true });
  });

  it("no existen pendiente ni rechazada (F-01)", () => {
    expect(ESTADOS_AVISO).not.toContain("pendiente");
    expect(ESTADOS_AVISO).not.toContain("rechazada");
  });

  it("ningún estado transiciona a sí mismo", () => {
    for (const e of ESTADOS_AVISO)
      for (const actor of ACTORES_AVISO) {
        expect(puedeTransicionarAviso(e, e, ctxValido(e, e, actor)).ok).toBe(false);
      }
  });

  it("nada vuelve a borrador y eliminada es final", () => {
    for (const de of ESTADOS_AVISO)
      for (const actor of ACTORES_AVISO) {
        expect(puedeTransicionarAviso(de, "borrador", ctxValido(de, "borrador", actor)).ok).toBe(false);
        expect(puedeTransicionarAviso("eliminada", de, ctxValido("eliminada", de, actor)).ok).toBe(false);
      }
  });

  it("todo estado es alcanzable desde borrador", () => {
    const vistos = new Set<string>(["borrador"]);
    const cola = ["borrador"];
    while (cola.length) {
      const e = cola.shift()!;
      for (const k of Object.keys(ESPERADO)) {
        const [de, a] = k.split(">");
        if (de === e && !vistos.has(a!)) {
          vistos.add(a!);
          cola.push(a!);
        }
      }
    }
    expect([...vistos].sort()).toEqual([...ESTADOS_AVISO].sort());
  });
});

describe("aviso: guardas", () => {
  const base: ContextoAviso = { actor: "anunciante", requierePago: false, pago: null, ahora: AHORA };

  it("F-01: un aviso sin pago se publica al instante (borrador -> activa)", () => {
    expect(puedeTransicionarAviso("borrador", "activa", base)).toEqual({ ok: true });
  });

  it.each(["pendiente", "rechazado", "reembolsado", null] as const)(
    "un tipo de pago no se publica sin pago acreditado (pago=%s)",
    (pago) => {
      for (const de of ["borrador", "vencida"] as const) {
        expect(puedeTransicionarAviso(de, "activa", { ...base, requierePago: true, pago })).toEqual({
          ok: false,
          motivo: "requiere_pago",
        });
      }
    },
  );

  it("con el pago acreditado, el sistema lo publica (Fase 6)", () => {
    expect(
      puedeTransicionarAviso("borrador", "activa", {
        ...base,
        actor: "sistema",
        requierePago: true,
        pago: "acreditado",
      }),
    ).toEqual({ ok: true });
  });

  it("F-02: lo que pausó la moderación no lo reactiva el anunciante", () => {
    expect(puedeTransicionarAviso("pausada", "activa", { ...base, pausadaPor: "moderacion" })).toEqual({
      ok: false,
      motivo: "pausada_por_moderacion",
    });
    expect(
      puedeTransicionarAviso("pausada", "activa", { ...base, actor: "moderacion", pausadaPor: "moderacion" }),
    ).toEqual({ ok: true });
  });

  it("lo que pausó la moderación sigue bloqueado para el anunciante aunque venza (T76)", () => {
    const vencida = { ...base, pausadaPor: "moderacion" as const, venceEn: PASADO };
    expect(puedeTransicionarAviso("vencida", "activa", vencida)).toEqual({ ok: false, motivo: "pausada_por_moderacion" });
    expect(puedeTransicionarAviso("vencida", "activa", { ...vencida, actor: "moderacion" })).toEqual({ ok: true });
    expect(accionesDisponibles("vencida", vencida)).toEqual(["eliminar"]);
  });

  it("el anunciante reactiva lo que pausó él y lo pausado por denuncias (MisAvisos.dc.html)", () => {
    for (const pausadaPor of ["anunciante", "reportes"] as const) {
      expect(puedeTransicionarAviso("pausada", "activa", { ...base, pausadaPor })).toEqual({ ok: true });
    }
  });

  it("no se reactiva un aviso cuya vigencia terminó", () => {
    expect(puedeTransicionarAviso("pausada", "activa", { ...base, venceEn: PASADO })).toEqual({
      ok: false,
      motivo: "vigencia_terminada",
    });
  });

  it("F-05: sin vigencia (no vence) el sistema no lo puede vencer", () => {
    for (const de of ["activa", "pausada"] as const) {
      expect(puedeTransicionarAviso(de, "vencida", { ...base, actor: "sistema", venceEn: null })).toEqual({
        ok: false,
        motivo: "todavia_vigente",
      });
      expect(puedeTransicionarAviso(de, "vencida", { ...base, actor: "sistema", venceEn: FUTURO })).toEqual({
        ok: false,
        motivo: "todavia_vigente",
      });
      expect(puedeTransicionarAviso(de, "vencida", { ...base, actor: "sistema", venceEn: PASADO })).toEqual({
        ok: true,
      });
    }
  });

  it("el vencimiento es exacto: vence_en == ahora ya venció", () => {
    expect(puedeTransicionarAviso("activa", "vencida", { ...base, actor: "sistema", venceEn: AHORA })).toEqual({
      ok: true,
    });
  });
});

describe("transicionarAviso", () => {
  const ctx: ContextoAviso = { actor: "anunciante", requierePago: false, pago: null };

  it("devuelve el estado destino si es válida", () => {
    expect(transicionarAviso("activa", "pausada", ctx)).toBe("pausada");
  });

  it("lanza ErrorTransicion con el motivo si no lo es", () => {
    expect(() => transicionarAviso("vencida", "pausada", ctx)).toThrow(ErrorTransicion);
    try {
      transicionarAviso("activa", "vencida", ctx);
      expect.unreachable();
    } catch (e) {
      expect((e as ErrorTransicion).motivo).toBe("actor_no_permitido");
    }
  });
});

describe("accionesDisponibles (Mis avisos)", () => {
  const ctx: ContextoAviso = { actor: "anunciante", requierePago: false, pago: null, pausadaPor: "anunciante" };

  it.each([
    ["borrador", ["publicar", "eliminar"]],
    ["activa", ["pausar", "eliminar"]],
    ["pausada", ["reactivar", "eliminar"]],
    ["vencida", ["republicar", "eliminar"]],
    ["eliminada", []],
  ] as const)("%s -> %j", (estado, acciones) => {
    expect(accionesDisponibles(estado, ctx)).toEqual(acciones);
  });

  it("pausado por moderación: solo eliminar", () => {
    expect(accionesDisponibles("pausada", { ...ctx, pausadaPor: "moderacion" })).toEqual(["eliminar"]);
  });
});

describe("esPublico y esEditable", () => {
  it("solo activa y vigente es pública", () => {
    for (const e of ESTADOS_AVISO) {
      expect(esPublico(e, { venceEn: null })).toBe(e === "activa");
    }
    expect(esPublico("activa", { venceEn: PASADO, ahora: AHORA })).toBe(false);
    expect(esPublico("activa", { venceEn: FUTURO, ahora: AHORA })).toBe(true);
  });

  it("todo se edita menos eliminada", () => {
    for (const e of ESTADOS_AVISO) expect(esEditable(e)).toBe(e !== "eliminada");
  });
});
