import { crearMaquina } from "./maquina";
import type { EstadoPago } from "./pago";

/**
 * Estados del aviso: PRD §9.1 ajustado por las decisiones del fundador.
 *
 * - F-01: se publica al instante, sin revisión previa. No existen `pendiente` ni `rechazada`.
 * - F-02: moderación posterior mínima: el SuperAdmin pausa o elimina.
 * - F-05 (reemplazada el 13/12/2026, T109): el aviso sin pago vence a los `simple_duracion_dias`
 *   (180 por defecto, entre 1 y 365; lo cambia el SuperAdmin en BackOffice › Configuración). El
 *   resto de las duraciones sigue siendo un dato de `configuracion`; una duración nula = no vence.
 * - Diseño (MisAvisos.dc.html): `eliminada` es un estado visible para el anunciante (borrado
 *   lógico) y es final.
 * - Pago pendiente (Fase 6): el aviso queda en `borrador` hasta que el pago se acredite.
 */
export const ESTADOS_AVISO = ["borrador", "activa", "pausada", "vencida", "eliminada"] as const;
export type EstadoAviso = (typeof ESTADOS_AVISO)[number];

/**
 * Quién pide la transición. La base lo deduce del rol de la conexión:
 * `authenticated` = anunciante; `service_role` (BackOffice) = moderación; el job = sistema.
 */
export const ACTORES_AVISO = ["anunciante", "moderacion", "sistema"] as const;
export type ActorAviso = (typeof ACTORES_AVISO)[number];

/** Por qué está pausado un aviso. Decide si el anunciante lo puede reactivar. */
export const ORIGENES_PAUSA = ["anunciante", "moderacion", "reportes"] as const;
export type OrigenPausa = (typeof ORIGENES_PAUSA)[number];

/** Aristas permitidas (sin guardas). Misma tabla que `public.aviso_transicion_permitida` en la base. */
export const TRANSICIONES_AVISO = {
  borrador: ["activa", "eliminada"],
  activa: ["pausada", "vencida", "eliminada"],
  pausada: ["activa", "vencida", "eliminada"],
  vencida: ["activa", "eliminada"],
  eliminada: [],
} as const satisfies Record<EstadoAviso, readonly EstadoAviso[]>;

export const maquinaAviso = crearMaquina<EstadoAviso>(ESTADOS_AVISO, TRANSICIONES_AVISO);

/** Actores que pueden recorrer cada arista. */
export const ACTORES_POR_TRANSICION: Readonly<Record<string, readonly ActorAviso[]>> = {
  "borrador>activa": ["anunciante", "sistema"], // publicar; el sistema, al acreditarse un pago (Fase 6)
  "borrador>eliminada": ["anunciante", "moderacion"],
  "activa>pausada": ["anunciante", "moderacion", "sistema"], // sistema: pausa automática por reportes
  "activa>vencida": ["sistema"],
  "activa>eliminada": ["anunciante", "moderacion"],
  "pausada>activa": ["anunciante", "moderacion"], // reactivar
  "pausada>vencida": ["sistema"],
  "pausada>eliminada": ["anunciante", "moderacion"],
  "vencida>activa": ["anunciante", "moderacion"], // republicar (anunciante) o renovar (BO)
  "vencida>eliminada": ["anunciante", "moderacion"],
};

/**
 * Contexto que alimenta las guardas. Viene de DATOS (tipo de aviso, pago y fechas), nunca del
 * nombre de un plan ni de una sección: agregar una sección no toca este paquete.
 */
export interface ContextoAviso {
  actor: ActorAviso;
  /** `tipo_aviso.precio_ars > 0` del tipo que se va a publicar. Ver `requierePago`. */
  requierePago: boolean;
  /** Estado del pago vigente del aviso (null si todavía no hay). */
  pago: EstadoPago | null;
  /** Quién la pausó. En `vencida` solo queda si la había pausado la moderación: el bloqueo sigue. */
  pausadaPor?: OrigenPausa | null;
  /** Fin de la vigencia actual (null = no vence). */
  venceEn?: Date | null;
  /** Momento de la evaluación (por defecto, ahora). */
  ahora?: Date;
}

export type MotivoAviso =
  | "transicion_no_permitida"
  | "actor_no_permitido"
  | "requiere_pago"
  | "pausada_por_moderacion"
  | "vigencia_terminada"
  | "todavia_vigente";

export type ResultadoAviso = { ok: true } | { ok: false; motivo: MotivoAviso };

function vigenciaTerminada(ctx: ContextoAviso): boolean {
  if (!ctx.venceEn) return false;
  return ctx.venceEn.getTime() <= (ctx.ahora ?? new Date()).getTime();
}

export function puedeTransicionarAviso(de: EstadoAviso, a: EstadoAviso, ctx: ContextoAviso): ResultadoAviso {
  if (!maquinaAviso.existe(de, a)) return { ok: false, motivo: "transicion_no_permitida" };
  if (!ACTORES_POR_TRANSICION[`${de}>${a}`]?.includes(ctx.actor)) {
    return { ok: false, motivo: "actor_no_permitido" };
  }

  // Publicar o republicar: un tipo de pago necesita el pago acreditado (Fase 6).
  if (a === "activa" && (de === "borrador" || de === "vencida") && ctx.requierePago && ctx.pago !== "acreditado") {
    return { ok: false, motivo: "requiere_pago" };
  }
  // F-02: lo que pausó la moderación solo lo reactiva la moderación, aunque mientras tanto haya vencido.
  if ((de === "pausada" || de === "vencida") && a === "activa" && ctx.actor === "anunciante" && ctx.pausadaPor === "moderacion") {
    return { ok: false, motivo: "pausada_por_moderacion" };
  }
  // Reactivar un aviso cuya vigencia ya terminó no tiene sentido: pasa a vencida (y se republica).
  if (de === "pausada" && a === "activa" && vigenciaTerminada(ctx)) {
    return { ok: false, motivo: "vigencia_terminada" };
  }
  // Vencer solo cuando la vigencia terminó (y solo si hay vigencia: F-05).
  if (a === "vencida" && !vigenciaTerminada(ctx)) {
    return { ok: false, motivo: "todavia_vigente" };
  }
  return { ok: true };
}

export class ErrorTransicion extends Error {
  constructor(
    readonly de: string,
    readonly a: string,
    readonly motivo: string,
  ) {
    super(`Transición no permitida: ${de} -> ${a} (${motivo})`);
    this.name = "ErrorTransicion";
  }
}

export function transicionarAviso(de: EstadoAviso, a: EstadoAviso, ctx: ContextoAviso): EstadoAviso {
  const r = puedeTransicionarAviso(de, a, ctx);
  if (!r.ok) throw new ErrorTransicion(de, a, r.motivo);
  return a;
}

/** Acciones del anunciante (Mis avisos) y el estado al que llevan. */
export const ACCIONES_AVISO = {
  publicar: { desde: ["borrador"], hacia: "activa" },
  pausar: { desde: ["activa"], hacia: "pausada" },
  reactivar: { desde: ["pausada"], hacia: "activa" },
  republicar: { desde: ["vencida"], hacia: "activa" },
  eliminar: { desde: ["borrador", "activa", "pausada", "vencida"], hacia: "eliminada" },
} as const satisfies Record<string, { desde: readonly EstadoAviso[]; hacia: EstadoAviso }>;
export type AccionAviso = keyof typeof ACCIONES_AVISO;

/** Acciones que el actor puede hacer ahora sobre un aviso en `estado`. */
export function accionesDisponibles(estado: EstadoAviso, ctx: ContextoAviso): AccionAviso[] {
  return (Object.keys(ACCIONES_AVISO) as AccionAviso[]).filter((k) => {
    const { desde, hacia } = ACCIONES_AVISO[k];
    return (desde as readonly EstadoAviso[]).includes(estado) && puedeTransicionarAviso(estado, hacia, ctx).ok;
  });
}

/** Solo `activa` (y dentro de su vigencia) es visible al público (PRD §9.1, regla 1). */
export function esPublico(estado: EstadoAviso, ctx: Pick<ContextoAviso, "venceEn" | "ahora">): boolean {
  return estado === "activa" && !vigenciaTerminada({ actor: "sistema", requierePago: false, pago: null, ...ctx });
}

/** El contenido se puede editar en todos los estados menos `eliminada` (F-01: sin nueva revisión). */
export function esEditable(estado: EstadoAviso): boolean {
  return estado !== "eliminada";
}
