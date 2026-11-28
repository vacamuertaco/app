import { describe, expect, it } from "vitest";
import {
  EVENTOS_AVISO,
  ORIGENES_AVISO,
  esPublico,
  listoParaRevision,
  transicionarAviso,
  type ContextoAviso,
  type EstadoAviso,
  type EventoAviso,
  type OrigenAviso,
} from "./aviso";
import type { EstadoPago, PagoRef } from "./pago";
import { CATEGORIAS_ACTOR, type CategoriaActor, type TipoAviso } from "./tipos";

// Los tres tipos reales (decisión aprobada). Solo viven en las pruebas: el código no los nombra.
const SIMPLE: TipoAviso = { precioArs: 0, duracionDias: 15 };
const DESTACADO: TipoAviso = { precioArs: 18000, duracionDias: 30 };
const PREMIUM: TipoAviso = { precioArs: 45000, duracionDias: 30 };
type NombreTipo = "simple" | "destacado" | "premium";
const TIPOS: Record<NombreTipo, TipoAviso> = { simple: SIMPLE, destacado: DESTACADO, premium: PREMIUM };
const NOMBRES_TIPO = Object.keys(TIPOS) as NombreTipo[];
const DE_PAGO: NombreTipo[] = ["destacado", "premium"];

const AHORA = new Date("2026-12-01T12:00:00.000Z");
const YA_VENCIO = new Date("2026-11-30T12:00:00.000Z");
const MAS_15 = new Date("2026-12-16T12:00:00.000Z");
const MAS_30 = new Date("2026-12-31T12:00:00.000Z");

/**
 * Tabla ESPERADA (PRD §9.1 + D-08), escrita a mano e independiente de TRANSICIONES_AVISO.
 * Si alguien cambia la matriz sin cambiar el negocio, estas pruebas fallan.
 */
const ESPERADO: Array<{
  origen: OrigenAviso;
  evento: EventoAviso;
  destino: EstadoAviso;
  actores: CategoriaActor[];
  tipos: NombreTipo[];
}> = [
  { origen: "nuevo", evento: "guardar_borrador", destino: "borrador", actores: ["anunciante"], tipos: ["simple", "destacado", "premium"] },
  { origen: "nuevo", evento: "publicar", destino: "pendiente", actores: ["anunciante"], tipos: ["destacado", "premium"] },
  { origen: "nuevo", evento: "publicar", destino: "activa", actores: ["anunciante"], tipos: ["simple"] },
  { origen: "borrador", evento: "publicar", destino: "pendiente", actores: ["anunciante"], tipos: ["destacado", "premium"] },
  { origen: "borrador", evento: "publicar", destino: "activa", actores: ["anunciante"], tipos: ["simple"] },
  { origen: "borrador", evento: "enviar", destino: "pendiente", actores: ["anunciante"], tipos: ["simple", "destacado", "premium"] },
  { origen: "pendiente", evento: "aprobar", destino: "activa", actores: ["backoffice"], tipos: ["simple", "destacado", "premium"] },
  { origen: "pendiente", evento: "rechazar", destino: "rechazada", actores: ["backoffice"], tipos: ["simple", "destacado", "premium"] },
  { origen: "activa", evento: "rechazar", destino: "rechazada", actores: ["backoffice"], tipos: ["simple"] },
  { origen: "rechazada", evento: "reenviar", destino: "pendiente", actores: ["anunciante"], tipos: ["simple", "destacado", "premium"] },
  { origen: "rechazada", evento: "restaurar", destino: "pendiente", actores: ["backoffice"], tipos: ["simple", "destacado", "premium"] },
  { origen: "activa", evento: "pausar", destino: "pausada", actores: ["anunciante", "backoffice"], tipos: ["simple", "destacado", "premium"] },
  { origen: "pausada", evento: "reactivar", destino: "activa", actores: ["anunciante", "backoffice"], tipos: ["simple", "destacado", "premium"] },
  { origen: "activa", evento: "vencer", destino: "vencida", actores: ["sistema"], tipos: ["simple", "destacado", "premium"] },
  { origen: "pausada", evento: "vencer", destino: "vencida", actores: ["sistema"], tipos: ["simple", "destacado", "premium"] },
  { origen: "vencida", evento: "renovar", destino: "activa", actores: ["backoffice"], tipos: ["simple", "destacado", "premium"] },
  { origen: "vencida", evento: "republicar", destino: "pendiente", actores: ["anunciante"], tipos: ["simple", "destacado", "premium"] },
];

/** Pago del ciclo vigente (o anterior, en una renovación) y pago nuevo de la renovación. */
const P_VIGENTE = (estado: EstadoPago): PagoRef => ({ id: "P-1", estado });
const P_RENOVACION = (estado: EstadoPago): PagoRef => ({ id: "P-2", estado });

const VALIDAS = ESPERADO.flatMap((fila) => fila.tipos.map((tipo) => ({ ...fila, tipo })));

/** Contexto que satisface todas las guardas, para aislar la que se prueba. */
function ctxValido(tipo: NombreTipo, actor: CategoriaActor, extra: Partial<ContextoAviso> = {}): ContextoAviso {
  return {
    tipo: TIPOS[tipo],
    pago: P_VIGENTE("acreditado"),
    pagoRenovacion: P_RENOVACION("acreditado"),
    actor,
    ahora: AHORA,
    motivo: "Las fotos no corresponden al aviso",
    venceEn: YA_VENCIO,
    ...extra,
  };
}

describe("aviso: matriz completa (7 orígenes × 12 eventos × 3 tipos)", () => {
  const casos = ORIGENES_AVISO.flatMap((o) =>
    EVENTOS_AVISO.flatMap((e) => NOMBRES_TIPO.map((t) => [o, e, t] as const)),
  );

  it("cubre los 252 casos", () => {
    expect(casos).toHaveLength(252);
  });

  it.each(casos)("%s + %s (%s)", (origen, evento, tipo) => {
    const valida = VALIDAS.find((v) => v.origen === origen && v.evento === evento && v.tipo === tipo);
    const actor = valida?.actores[0] ?? "backoffice";
    const r = transicionarAviso(origen, evento, ctxValido(tipo, actor));

    if (valida) {
      expect(r).toMatchObject({ ok: true, estado: valida.destino });
    } else {
      expect(r).toEqual({ ok: false, error: { codigo: "transicion_invalida", origen, evento } });
    }
  });

  it("transiciones prohibidas explícitamente: rechazada → borrador y vencida → borrador", () => {
    for (const e of EVENTOS_AVISO) {
      for (const t of NOMBRES_TIPO) {
        for (const origen of ["rechazada", "vencida"] as const) {
          const r = transicionarAviso(origen, e, ctxValido(t, "backoffice"));
          if (r.ok) expect(r.estado).not.toBe("borrador");
        }
      }
    }
  });
});

describe("aviso: actor (categoría)", () => {
  const casos = VALIDAS.flatMap((v) =>
    CATEGORIAS_ACTOR.filter((a) => !v.actores.includes(a)).map((actor) => [v.origen, v.evento, v.tipo, actor] as const),
  );

  it.each(casos)("%s + %s (%s) por %s → actor_no_permitido", (origen, evento, tipo, actor) => {
    expect(transicionarAviso(origen, evento, ctxValido(tipo, actor))).toEqual({
      ok: false,
      error: { codigo: "actor_no_permitido", origen, evento },
    });
  });

  it.each(VALIDAS.flatMap((v) => v.actores.map((a) => [v.origen, v.evento, v.tipo, a] as const)))(
    "%s + %s (%s) por %s → permitido",
    (origen, evento, tipo, actor) => {
      expect(transicionarAviso(origen, evento, ctxValido(tipo, actor)).ok).toBe(true);
    },
  );
});

describe("aviso: un tipo con precio NUNCA queda activa sin pago acreditado", () => {
  const haciaActiva = VALIDAS.filter((v) => v.destino === "activa");
  const pagosNoAcreditados: Array<EstadoPago | null> = [null, "pendiente", "rechazado", "reembolsado"];

  // renovar se habilita con el pago de la renovación; el resto, con el pago vigente.
  const conPrecio = haciaActiva
    .filter((v) => DE_PAGO.includes(v.tipo))
    .flatMap((v) => pagosNoAcreditados.map((estado) => [v.origen, v.evento, v.tipo, estado, v.actores[0]!] as const));

  it.each(conPrecio)("%s + %s (%s) con el pago que habilita en %s → requiere_pago_acreditado", (origen, evento, tipo, estado, actor) => {
    const extra: Partial<ContextoAviso> =
      evento === "renovar"
        ? { pagoRenovacion: estado ? P_RENOVACION(estado) : null }
        : { pago: estado ? P_VIGENTE(estado) : null };
    expect(transicionarAviso(origen, evento, ctxValido(tipo, actor, extra))).toEqual({
      ok: false,
      error: { codigo: "requiere_pago_acreditado", origen, evento },
    });
  });

  it("el moderador no puede aprobar Destacado ni Premium con pago pendiente, rechazado o reembolsado", () => {
    for (const tipo of DE_PAGO) {
      for (const estado of ["pendiente", "rechazado", "reembolsado"] as const) {
        expect(transicionarAviso("pendiente", "aprobar", ctxValido(tipo, "backoffice", { pago: P_VIGENTE(estado) }))).toMatchObject({
          error: { codigo: "requiere_pago_acreditado" },
        });
      }
    }
  });

  it("sin precio no exige pago para llegar a activa", () => {
    for (const v of haciaActiva.filter((x) => x.tipo === "simple")) {
      expect(
        transicionarAviso(v.origen, v.evento, ctxValido("simple", v.actores[0]!, { pago: null, pagoRenovacion: null })).ok,
      ).toBe(true);
    }
  });

  it("Destacado y Premium nunca van directo a activa desde nuevo o borrador", () => {
    for (const tipo of DE_PAGO) {
      for (const origen of ["nuevo", "borrador"] as const) {
        for (const evento of EVENTOS_AVISO) {
          const r = transicionarAviso(origen, evento, ctxValido(tipo, "anunciante"));
          if (r.ok) expect(r.estado).not.toBe("activa");
        }
      }
    }
  });
});

describe("aviso: renovar exige un pago NUEVO acreditado si el tipo tiene precio (PRD §9.4)", () => {
  const renovar = (tipo: NombreTipo, extra: Partial<ContextoAviso>) =>
    transicionarAviso("vencida", "renovar", ctxValido(tipo, "backoffice", extra));
  const falla = { ok: false, error: { codigo: "requiere_pago_acreditado", origen: "vencida", evento: "renovar" } };

  it.each(DE_PAGO)("%s: con solo el pago viejo acreditado falla", (tipo) => {
    expect(renovar(tipo, { pago: P_VIGENTE("acreditado"), pagoRenovacion: undefined })).toEqual(falla);
    expect(renovar(tipo, { pago: P_VIGENTE("acreditado"), pagoRenovacion: null })).toEqual(falla);
  });

  it.each(DE_PAGO)("%s: pasar el pago viejo como si fuera el de la renovación falla", (tipo) => {
    expect(renovar(tipo, { pago: P_VIGENTE("acreditado"), pagoRenovacion: { id: "P-1", estado: "acreditado" } })).toEqual(falla);
  });

  it.each(DE_PAGO.flatMap((t) => (["pendiente", "rechazado", "reembolsado"] as const).map((e) => [t, e] as const)))(
    "%s: con el pago nuevo en %s falla",
    (tipo, estado) => {
      expect(renovar(tipo, { pagoRenovacion: P_RENOVACION(estado) })).toEqual(falla);
    },
  );

  it.each(DE_PAGO)("%s: con el pago nuevo acreditado pasa, y ese pago queda como vigente", (tipo) => {
    expect(renovar(tipo, { pago: P_VIGENTE("acreditado"), pagoRenovacion: P_RENOVACION("acreditado") })).toEqual({
      ok: true,
      estado: "activa",
      efectos: { venceEn: MAS_30, pagoVigenteId: "P-2" },
    });
  });

  it.each(DE_PAGO)("%s: el estado del pago viejo no importa (por ejemplo, reembolsado)", (tipo) => {
    expect(renovar(tipo, { pago: P_VIGENTE("reembolsado"), pagoRenovacion: P_RENOVACION("acreditado") }).ok).toBe(true);
  });

  it("Simple: no exige pago de renovación y no asigna ninguno", () => {
    expect(renovar("simple", { pago: null, pagoRenovacion: null })).toEqual({
      ok: true,
      estado: "activa",
      efectos: { venceEn: MAS_15 },
    });
  });

  it("renovar no crea el pago ni pasa por pendiente", () => {
    for (const tipo of NOMBRES_TIPO) {
      const r = renovar(tipo, {});
      expect(r.ok && r.estado).toBe("activa");
      expect(r.ok && r.efectos.crearPago).toBeUndefined();
    }
  });

  it("aprobar y reactivar siguen usando el pago vigente, no el de la renovación", () => {
    for (const evento of ["aprobar", "reactivar"] as const) {
      const origen = evento === "aprobar" ? "pendiente" : "pausada";
      const r = transicionarAviso(origen, evento, ctxValido("premium", "backoffice", {
        pago: P_VIGENTE("pendiente"),
        pagoRenovacion: P_RENOVACION("acreditado"),
      }));
      expect(r).toMatchObject({ ok: false, error: { codigo: "requiere_pago_acreditado" } });
    }
  });
});

describe("aviso: motivo obligatorio al rechazar", () => {
  const rechazos = VALIDAS.filter((v) => v.evento === "rechazar");
  const vacios = [undefined, null, "", "   "] as const;

  it.each(rechazos.flatMap((v) => vacios.map((m) => [v.origen, v.tipo, m] as const)))(
    "%s + rechazar (%s) con motivo %j → motivo_obligatorio",
    (origen, tipo, motivo) => {
      expect(transicionarAviso(origen, "rechazar", ctxValido(tipo, "backoffice", { motivo }))).toEqual({
        ok: false,
        error: { codigo: "motivo_obligatorio", origen, evento: "rechazar" },
      });
    },
  );

  it("guarda el motivo sin espacios sobrantes", () => {
    const r = transicionarAviso("pendiente", "rechazar", ctxValido("premium", "backoffice", { motivo: "  Precio engañoso  " }));
    expect(r).toEqual({ ok: true, estado: "rechazada", efectos: { motivoRechazo: "Precio engañoso", venceEn: null } });
  });
});

describe("aviso: vencer solo cuando vence_en < ahora (job diario)", () => {
  const casos = (["activa", "pausada"] as const).flatMap((o) => NOMBRES_TIPO.map((t) => [o, t] as const));

  it.each(casos)("%s (%s): sin vence_en, igual a ahora o futuro → aun_vigente", (origen, tipo) => {
    for (const venceEn of [null, undefined, AHORA, MAS_15]) {
      expect(transicionarAviso(origen, "vencer", ctxValido(tipo, "sistema", { venceEn }))).toEqual({
        ok: false,
        error: { codigo: "aun_vigente", origen, evento: "vencer" },
      });
    }
  });

  it.each(casos)("%s (%s): vence_en pasado → vencida", (origen, tipo) => {
    expect(transicionarAviso(origen, "vencer", ctxValido(tipo, "sistema", { venceEn: YA_VENCIO }))).toEqual({
      ok: true,
      estado: "vencida",
      efectos: {},
    });
  });
});

describe("aviso: efectos de cada transición", () => {
  const masDuracion = (t: NombreTipo) => (t === "simple" ? MAS_15 : MAS_30);

  it.each(["nuevo", "borrador"] as const)(
    "publicar Simple desde %s: activa con enviado_en, publicado_en = ahora y vence_en = hoy + 15",
    (origen) => {
      expect(transicionarAviso(origen, "publicar", ctxValido("simple", "anunciante", { pago: null }))).toEqual({
        ok: true,
        estado: "activa",
        efectos: { enviadoEn: AHORA, publicadoEn: AHORA, venceEn: MAS_15 },
      });
    },
  );

  it.each(DE_PAGO.flatMap((t) => (["nuevo", "borrador"] as const).map((o) => [t, o] as const)))(
    "publicar %s desde %s: pendiente, enviado_en = ahora, vence_en vacío y pago pendiente por el precio",
    (tipo, origen) => {
      expect(transicionarAviso(origen, "publicar", ctxValido(tipo, "anunciante", { pago: null }))).toEqual({
        ok: true,
        estado: "pendiente",
        efectos: {
          enviadoEn: AHORA,
          venceEn: null,
          crearPago: { estado: "pendiente", montoArs: TIPOS[tipo].precioArs },
        },
      });
    },
  );

  it.each(NOMBRES_TIPO)("enviar (%s): pendiente, enviado_en = ahora, vence_en vacío y pago solo si hay precio", (tipo) => {
    const r = transicionarAviso("borrador", "enviar", ctxValido(tipo, "anunciante", { pago: null }));
    const pago = tipo === "simple" ? {} : { crearPago: { estado: "pendiente", montoArs: TIPOS[tipo].precioArs } };
    expect(r).toEqual({ ok: true, estado: "pendiente", efectos: { enviadoEn: AHORA, venceEn: null, ...pago } });
  });

  it.each(NOMBRES_TIPO)("enviar desde nuevo (%s) sigue siendo inválido", (tipo) => {
    expect(transicionarAviso("nuevo", "enviar", ctxValido(tipo, "anunciante"))).toEqual({
      ok: false,
      error: { codigo: "transicion_invalida", origen: "nuevo", evento: "enviar" },
    });
  });

  it.each(NOMBRES_TIPO)("guardar_borrador (%s): sin cobro ni fechas", (tipo) => {
    expect(transicionarAviso("nuevo", "guardar_borrador", ctxValido(tipo, "anunciante", { pago: null }))).toEqual({
      ok: true,
      estado: "borrador",
      efectos: {},
    });
  });

  it.each(NOMBRES_TIPO)("aprobar (%s): publicado_en = ahora y vence_en = ahora + duración del tipo", (tipo) => {
    expect(transicionarAviso("pendiente", "aprobar", ctxValido(tipo, "backoffice"))).toEqual({
      ok: true,
      estado: "activa",
      efectos: { publicadoEn: AHORA, venceEn: masDuracion(tipo) },
    });
  });

  it.each(NOMBRES_TIPO.flatMap((t) => (["reenviar", "restaurar"] as const).map((e) => [e, t] as const)))(
    "%s (%s): vuelve a pendiente, vence_en vacío y NO cobra otra vez",
    (evento, tipo) => {
      const actor = evento === "reenviar" ? "anunciante" : "backoffice";
      expect(transicionarAviso("rechazada", evento, ctxValido(tipo, actor))).toEqual({
        ok: true,
        estado: "pendiente",
        efectos: { venceEn: null },
      });
    },
  );

  it.each(NOMBRES_TIPO)("pausar (%s): no toca fechas", (tipo) => {
    expect(transicionarAviso("activa", "pausar", ctxValido(tipo, "anunciante"))).toEqual({
      ok: true,
      estado: "pausada",
      efectos: {},
    });
  });

  it.each(NOMBRES_TIPO)("reactivar (%s): no recalcula vence_en (pendiente de aprobación DA-17)", (tipo) => {
    const venceEn = new Date("2026-12-20T00:00:00.000Z");
    expect(transicionarAviso("pausada", "reactivar", ctxValido(tipo, "anunciante", { venceEn }))).toEqual({
      ok: true,
      estado: "activa",
      efectos: {},
    });
  });

  it("reactivar con la política alternativa corre vence_en lo que duró la pausa", () => {
    const r = transicionarAviso(
      "pausada",
      "reactivar",
      ctxValido("destacado", "backoffice", {
        venceEn: new Date("2026-12-20T00:00:00.000Z"),
        pausadaEn: new Date("2026-11-26T12:00:00.000Z"),
        politicaPausa: "reloj_detenido",
      }),
    );
    expect(r).toEqual({ ok: true, estado: "activa", efectos: { venceEn: new Date("2026-12-25T00:00:00.000Z") } });
  });

  it.each(NOMBRES_TIPO)("renovar (%s): vence_en = hoy + duración del tipo, sin tocar publicado_en", (tipo) => {
    const pago = tipo === "simple" ? {} : { pagoVigenteId: "P-2" };
    expect(transicionarAviso("vencida", "renovar", ctxValido(tipo, "backoffice"))).toEqual({
      ok: true,
      estado: "activa",
      efectos: { venceEn: masDuracion(tipo), ...pago },
    });
  });

  it.each(NOMBRES_TIPO)("republicar (%s): pendiente y, si tiene precio, un pago NUEVO por el precio vigente", (tipo) => {
    // Precio vigente distinto del original: el pago nuevo usa el que llega por parámetro.
    const vigente: TipoAviso = { ...TIPOS[tipo], precioArs: tipo === "simple" ? 0 : TIPOS[tipo].precioArs + 2000 };
    const r = transicionarAviso("vencida", "republicar", { ...ctxValido(tipo, "anunciante"), tipo: vigente });
    const pago = tipo === "simple" ? {} : { crearPago: { estado: "pendiente", montoArs: vigente.precioArs } };
    expect(r).toEqual({ ok: true, estado: "pendiente", efectos: { venceEn: null, ...pago } });
  });

  it("la duración sale del tipo, no está fija en el código", () => {
    const tipo: TipoAviso = { precioArs: 0, duracionDias: 7 };
    const r = transicionarAviso("nuevo", "publicar", { ...ctxValido("simple", "anunciante"), tipo });
    expect(r).toMatchObject({ ok: true, efectos: { venceEn: new Date("2026-12-08T12:00:00.000Z") } });
  });

  it("no muta las fechas de entrada", () => {
    const ahora = new Date(AHORA.getTime());
    transicionarAviso("pendiente", "aprobar", { ...ctxValido("premium", "backoffice"), ahora });
    expect(ahora.toISOString()).toBe(AHORA.toISOString());
  });
});

describe("aviso: vence_en (PRD §8.5)", () => {
  it.each(VALIDAS.filter((v) => v.destino === "pendiente" || v.destino === "rechazada").map((v) => [v.origen, v.evento, v.destino, v.tipo] as const))(
    "%s + %s → %s (%s) deja vence_en vacío",
    (origen, evento, _destino, tipo) => {
      const r = transicionarAviso(origen, evento, ctxValido(tipo, VALIDAS.find((v) => v.origen === origen && v.evento === evento && v.tipo === tipo)!.actores[0]!));
      expect(r.ok && r.efectos.venceEn).toBeNull();
    },
  );

  it("solo aprobar, renovar y publicar sin precio fijan vence_en", () => {
    const fijan = VALIDAS.filter((v) => {
      const r = transicionarAviso(v.origen, v.evento, ctxValido(v.tipo, v.actores[0]!));
      return r.ok && r.efectos.venceEn instanceof Date;
    }).map((v) => `${v.evento}:${v.tipo}`);
    expect(new Set(fijan)).toEqual(
      new Set([
        "aprobar:simple", "aprobar:destacado", "aprobar:premium",
        "renovar:simple", "renovar:destacado", "renovar:premium",
        "publicar:simple",
      ]),
    );
  });
});

describe("aviso: orden de validación (el primer error gana)", () => {
  it("actor antes que pago", () => {
    expect(transicionarAviso("pendiente", "aprobar", ctxValido("premium", "anunciante", { pago: null }))).toMatchObject({
      error: { codigo: "actor_no_permitido" },
    });
  });

  it("transición antes que actor: activa → rechazada con precio es inválida para cualquier actor", () => {
    for (const actor of CATEGORIAS_ACTOR) {
      expect(transicionarAviso("activa", "rechazar", ctxValido("premium", actor))).toMatchObject({
        error: { codigo: "transicion_invalida" },
      });
    }
  });

  it("motivo antes que pago", () => {
    expect(transicionarAviso("pendiente", "rechazar", ctxValido("premium", "backoffice", { motivo: "", pago: null }))).toMatchObject({
      error: { codigo: "motivo_obligatorio" },
    });
  });
});

describe("aviso: visibilidad y cola de revisión", () => {
  it("solo activa es pública", () => {
    const estados: EstadoAviso[] = ["borrador", "pendiente", "activa", "pausada", "vencida", "rechazada"];
    expect(estados.filter(esPublico)).toEqual(["activa"]);
  });

  it("Destacado y Premium entran a revisión recién con el pago acreditado", () => {
    for (const tipo of DE_PAGO) {
      expect(listoParaRevision("pendiente", { tipo: TIPOS[tipo], pago: null })).toBe(false);
      expect(listoParaRevision("pendiente", { tipo: TIPOS[tipo], pago: P_VIGENTE("pendiente") })).toBe(false);
      expect(listoParaRevision("pendiente", { tipo: TIPOS[tipo], pago: P_VIGENTE("rechazado") })).toBe(false);
      expect(listoParaRevision("pendiente", { tipo: TIPOS[tipo], pago: P_VIGENTE("acreditado") })).toBe(true);
    }
  });

  it("sin precio, pendiente ya está en revisión; fuera de pendiente nunca", () => {
    expect(listoParaRevision("pendiente", { tipo: SIMPLE, pago: null })).toBe(true);
    expect(listoParaRevision("activa", { tipo: SIMPLE, pago: null })).toBe(false);
  });
});
