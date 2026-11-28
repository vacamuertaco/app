import type { CodigoError, Resultado } from "./errores";
import type { PagoRef } from "./pago";
import { POLITICA_PAUSA, vencimientoAlReactivar, type PoliticaPausa } from "./pausa";
import { requierePago, sumarDias, type CategoriaActor, type TipoAviso } from "./tipos";

/** Estados del aviso (PRD §9.1). Solo `activa` es pública. */
export const ESTADOS_AVISO = [
  "borrador",
  "pendiente",
  "activa",
  "pausada",
  "vencida",
  "rechazada",
] as const;
export type EstadoAviso = (typeof ESTADOS_AVISO)[number];

/**
 * Pseudo-origen de un aviso que todavía no existe. No es un estado: nunca se persiste.
 * El borrado lógico ("eliminado") tampoco es un estado ni una transición de esta máquina.
 */
export const NUEVO = "nuevo" as const;
export type OrigenAviso = typeof NUEVO | EstadoAviso;
export const ORIGENES_AVISO: readonly OrigenAviso[] = [NUEVO, ...ESTADOS_AVISO];

/** Eventos del aviso, con los verbos del PRD. */
export const EVENTOS_AVISO = [
  "guardar_borrador",
  "publicar",
  "enviar",
  "aprobar",
  "rechazar",
  "reenviar",
  "restaurar",
  "pausar",
  "reactivar",
  "vencer",
  "renovar",
  "republicar",
] as const;
export type EventoAviso = (typeof EVENTOS_AVISO)[number];

/** A qué tipos aplica una fila, descrito por datos (precio), no por nombre. */
export type CondicionTipo = "todos" | "con_precio" | "sin_precio";

/**
 * Qué pasa con `vence_en`:
 * - calcular: ahora + duración del tipo.
 * - vaciar: queda vacío (null).
 * - mantener: no se toca.
 * - politica_pausa: lo decide la política de pausa (pendiente de aprobación DA-17).
 */
export type EfectoVencimiento = "calcular" | "vaciar" | "mantener" | "politica_pausa";

export interface FilaTransicionAviso {
  readonly origen: OrigenAviso;
  readonly evento: EventoAviso;
  readonly destino: EstadoAviso;
  readonly actores: readonly CategoriaActor[];
  readonly tipos: CondicionTipo;
  /** Fija `enviado_en = ahora`. */
  readonly fijaEnvio: boolean;
  /** Fija `publicado_en = ahora`. */
  readonly fijaPublicacion: boolean;
  readonly vencimiento: EfectoVencimiento;
  /** Si el tipo tiene precio, se crea un pago `pendiente` NUEVO por el precio vigente. */
  readonly creaPago: boolean;
  /** Exige `motivo` y lo guarda como `motivo_rechazo`. */
  readonly motivoObligatorio: boolean;
  /** Solo procede si `vence_en < ahora`. */
  readonly requiereVencimientoCumplido: boolean;
  /**
   * Qué pago habilita llegar a `activa` cuando el tipo tiene precio:
   * - vigente: el pago actual del aviso.
   * - renovacion: un pago NUEVO de la renovación (PRD §9.4), distinto del del ciclo anterior.
   */
  readonly pagoHabilitante: "vigente" | "renovacion";
  readonly fuente: string;
}

type Opciones = Partial<
  Pick<
    FilaTransicionAviso,
    | "fijaEnvio"
    | "fijaPublicacion"
    | "vencimiento"
    | "creaPago"
    | "motivoObligatorio"
    | "requiereVencimientoCumplido"
    | "pagoHabilitante"
  >
>;

function fila(
  origen: OrigenAviso,
  evento: EventoAviso,
  destino: EstadoAviso,
  actores: readonly CategoriaActor[],
  tipos: CondicionTipo,
  fuente: string,
  opciones: Opciones = {},
): FilaTransicionAviso {
  return Object.freeze({
    origen,
    evento,
    destino,
    actores: Object.freeze([...actores]),
    tipos,
    fijaEnvio: false,
    fijaPublicacion: false,
    vencimiento: "mantener",
    creaPago: false,
    motivoObligatorio: false,
    requiereVencimientoCumplido: false,
    pagoHabilitante: "vigente",
    fuente,
    ...opciones,
  });
}

const ANUNCIANTE: readonly CategoriaActor[] = ["anunciante"];
const BACKOFFICE: readonly CategoriaActor[] = ["backoffice"];
const ANUNCIANTE_O_BACKOFFICE: readonly CategoriaActor[] = ["anunciante", "backoffice"];
const SISTEMA: readonly CategoriaActor[] = ["sistema"];

/**
 * PRD §8.5: cualquier cambio a pendiente o rechazada deja `vence_en` vacío. Solo `aprobar`,
 * `renovar` y `publicar` sin precio lo fijan.
 */
const ENVIO_A_REVISION: Opciones = { fijaEnvio: true, creaPago: true, vencimiento: "vaciar" };
const PUBLICACION_DIRECTA: Opciones = { fijaEnvio: true, fijaPublicacion: true, vencimiento: "calcular" };
/** Motivo obligatorio: [PROPUESTA] del PRD, aprobación pendiente (DA-29). */
const RECHAZO: Opciones = { motivoObligatorio: true, vencimiento: "vaciar" };

/**
 * Matriz del aviso como DATOS. Cada fila es una transición permitida; todo lo que no está
 * acá es inválido. T42 genera desde aquí la restricción en la base (ver `paresEstadosAviso`).
 *
 * Fuentes: PRD §9.1 y D-08 (decisión del fundador: el tipo sin precio se publica directo
 * y se revisa después).
 */
export const TRANSICIONES_AVISO: readonly FilaTransicionAviso[] = Object.freeze([
  // Alta
  fila(NUEVO, "guardar_borrador", "borrador", ANUNCIANTE, "todos", "PRD §9.1"),
  fila(NUEVO, "publicar", "pendiente", ANUNCIANTE, "con_precio", "PRD §9.1", ENVIO_A_REVISION),
  fila(NUEVO, "publicar", "activa", ANUNCIANTE, "sin_precio", "D-08", PUBLICACION_DIRECTA),
  fila("borrador", "publicar", "pendiente", ANUNCIANTE, "con_precio", "PRD §9.1", ENVIO_A_REVISION),
  fila("borrador", "publicar", "activa", ANUNCIANTE, "sin_precio", "D-08", PUBLICACION_DIRECTA),
  fila("borrador", "enviar", "pendiente", ANUNCIANTE, "todos", "PRD §9.1", ENVIO_A_REVISION),

  // Revisión
  fila("pendiente", "aprobar", "activa", BACKOFFICE, "todos", "PRD §9.1", {
    fijaPublicacion: true,
    vencimiento: "calcular",
  }),
  fila("pendiente", "rechazar", "rechazada", BACKOFFICE, "todos", "PRD §9.1", RECHAZO),
  // Revisión posterior del aviso sin precio, que se publicó directo. Para bajar un aviso con
  // precio activo (por ejemplo por una denuncia) se usa `pausar`.
  fila("activa", "rechazar", "rechazada", BACKOFFICE, "sin_precio", "D-08", RECHAZO),

  // Reenvío: NO se cobra otra vez y vence_en queda vacío.
  // Criterio provisorio: el aviso sin precio también vuelve a pendiente (PRD al pie de la letra).
  fila("rechazada", "reenviar", "pendiente", ANUNCIANTE, "todos", "PRD §9.1", { vencimiento: "vaciar" }),
  fila("rechazada", "restaurar", "pendiente", BACKOFFICE, "todos", "PRD §9.1", { vencimiento: "vaciar" }),

  // Pausa
  fila("activa", "pausar", "pausada", ANUNCIANTE_O_BACKOFFICE, "todos", "PRD §9.1"),
  fila("pausada", "reactivar", "activa", ANUNCIANTE_O_BACKOFFICE, "todos", "PRD §9.1 + DA-17 (pendiente)", {
    vencimiento: "politica_pausa",
  }),

  // Vencimiento (job diario)
  fila("activa", "vencer", "vencida", SISTEMA, "todos", "PRD §9.1", { requiereVencimientoCumplido: true }),
  fila("pausada", "vencer", "vencida", SISTEMA, "todos", "PRD §9.1", { requiereVencimientoCumplido: true }),

  // Después del vencimiento
  // Con precio exige el pago de la renovación ya acreditado; no lo crea (lo crea el flujo de cobro).
  fila("vencida", "renovar", "activa", BACKOFFICE, "todos", "PRD §9.1 + §9.4", {
    vencimiento: "calcular",
    pagoHabilitante: "renovacion",
  }),
  // Criterio provisorio: el aviso sin precio también vuelve a pendiente (PRD al pie de la letra).
  fila("vencida", "republicar", "pendiente", ANUNCIANTE, "todos", "PRD §9.1", {
    creaPago: true,
    vencimiento: "vaciar",
  }),
]);

export interface ContextoAviso {
  readonly tipo: TipoAviso;
  /** Pago vigente del aviso (null si no hay). En una renovación, es el del ciclo anterior. */
  readonly pago: PagoRef | null;
  /** Pago NUEVO de la renovación. Solo lo usa `renovar` cuando el tipo tiene precio. */
  readonly pagoRenovacion?: PagoRef | null;
  readonly actor: CategoriaActor;
  /** Instante de la operación. Se pasa por parámetro para que la función sea pura. */
  readonly ahora: Date;
  /** Obligatorio para `rechazar`. */
  readonly motivo?: string | null;
  /** `vence_en` actual del aviso (para `vencer` y la política de pausa). */
  readonly venceEn?: Date | null;
  /** Desde cuándo está pausado (solo lo usa la política alternativa de pausa). */
  readonly pausadaEn?: Date | null;
  /** Por defecto, POLITICA_PAUSA (pendiente de aprobación DA-17). */
  readonly politicaPausa?: PoliticaPausa;
}

/** Cambios que la transición pide aplicar. Lo que no aparece, no se toca. */
export interface EfectosAviso {
  readonly enviadoEn?: Date;
  readonly publicadoEn?: Date;
  /** null = vaciar. */
  readonly venceEn?: Date | null;
  readonly motivoRechazo?: string;
  readonly crearPago?: { readonly estado: "pendiente"; readonly montoArs: number };
  /** El pago que pasa a ser el vigente del aviso (al renovar con precio, el de la renovación). */
  readonly pagoVigenteId?: string;
}

export type ResultadoAviso = Resultado<
  { readonly estado: EstadoAviso; readonly efectos: EfectosAviso },
  OrigenAviso,
  EventoAviso
>;

export function admiteTipo(condicion: CondicionTipo, tipo: TipoAviso): boolean {
  if (condicion === "todos") return true;
  return condicion === "con_precio" ? requierePago(tipo) : !requierePago(tipo);
}

/**
 * Función única y pura que valida una transición del aviso y devuelve el estado nuevo con
 * sus efectos, o un error tipado. No escribe nada: aplicar los efectos es tarea de T42.
 *
 * Orden de validación (el primer error gana):
 * transicion_invalida → actor_no_permitido → motivo_obligatorio
 * → requiere_pago_acreditado → aun_vigente.
 */
export function transicionarAviso(
  origen: OrigenAviso,
  evento: EventoAviso,
  ctx: ContextoAviso,
): ResultadoAviso {
  const error = (codigo: CodigoError): ResultadoAviso => ({ ok: false, error: { codigo, origen, evento } });

  const f = TRANSICIONES_AVISO.find(
    (c) => c.origen === origen && c.evento === evento && admiteTipo(c.tipos, ctx.tipo),
  );
  if (!f) return error("transicion_invalida");

  if (!f.actores.includes(ctx.actor)) return error("actor_no_permitido");

  const motivo = ctx.motivo?.trim() ?? "";
  if (f.motivoObligatorio && motivo === "") return error("motivo_obligatorio");

  // Invariante: un aviso con precio NUNCA queda activa sin pago acreditado. Que el moderador
  // no apruebe con pago no acreditado es [PROPUESTA] del PRD (§9.4), aprobación pendiente (DA-29).
  if (f.destino === "activa" && requierePago(ctx.tipo) && !pagoHabilita(f, ctx)) {
    return error("requiere_pago_acreditado");
  }

  if (f.requiereVencimientoCumplido && !(ctx.venceEn && ctx.venceEn.getTime() < ctx.ahora.getTime())) {
    return error("aun_vigente");
  }

  return { ok: true, estado: f.destino, efectos: efectosDe(f, ctx, motivo) };
}

/** ¿El pago que corresponde a esta fila está acreditado? */
function pagoHabilita(f: FilaTransicionAviso, ctx: ContextoAviso): boolean {
  if (f.pagoHabilitante === "renovacion") {
    const nuevo = ctx.pagoRenovacion;
    return !!nuevo && nuevo.estado === "acreditado" && nuevo.id !== ctx.pago?.id;
  }
  return ctx.pago?.estado === "acreditado";
}

function efectosDe(f: FilaTransicionAviso, ctx: ContextoAviso, motivo: string): EfectosAviso {
  const efectos: {
    enviadoEn?: Date;
    publicadoEn?: Date;
    venceEn?: Date | null;
    motivoRechazo?: string;
    crearPago?: { readonly estado: "pendiente"; readonly montoArs: number };
    pagoVigenteId?: string;
  } = {};

  if (f.fijaEnvio) efectos.enviadoEn = new Date(ctx.ahora.getTime());
  if (f.fijaPublicacion) efectos.publicadoEn = new Date(ctx.ahora.getTime());

  switch (f.vencimiento) {
    case "calcular":
      efectos.venceEn = sumarDias(ctx.ahora, ctx.tipo.duracionDias);
      break;
    case "vaciar":
      efectos.venceEn = null;
      break;
    case "politica_pausa": {
      const v = vencimientoAlReactivar(ctx.politicaPausa ?? POLITICA_PAUSA, {
        venceEn: ctx.venceEn ?? null,
        pausadaEn: ctx.pausadaEn ?? null,
        ahora: ctx.ahora,
      });
      if (v) efectos.venceEn = v;
      break;
    }
    case "mantener":
      break;
  }

  if (f.motivoObligatorio) efectos.motivoRechazo = motivo;
  if (f.creaPago && requierePago(ctx.tipo)) {
    efectos.crearPago = { estado: "pendiente", montoArs: ctx.tipo.precioArs };
  }
  if (f.pagoHabilitante === "renovacion" && requierePago(ctx.tipo) && ctx.pagoRenovacion) {
    efectos.pagoVigenteId = ctx.pagoRenovacion.id;
  }
  return efectos;
}

/** Solo `activa` es pública. */
export function esPublico(estado: EstadoAviso): boolean {
  return estado === "activa";
}

/**
 * Cola de revisión: pendiente y, si el tipo tiene precio, con el pago ya acreditado
 * ("quedan pendientes hasta que el pago esté acreditado y luego pasan a revisión").
 */
export function listoParaRevision(
  estado: EstadoAviso,
  ctx: Pick<ContextoAviso, "tipo" | "pago">,
): boolean {
  if (estado !== "pendiente") return false;
  return !requierePago(ctx.tipo) || ctx.pago?.estado === "acreditado";
}

/**
 * Pares (origen, destino) permitidos, sin repetir, para que T42 genere la restricción en la
 * base. El origen "nuevo" corresponde al INSERT.
 */
export function paresEstadosAviso(): ReadonlyArray<readonly [OrigenAviso, EstadoAviso]> {
  const vistos = new Set<string>();
  const pares: Array<readonly [OrigenAviso, EstadoAviso]> = [];
  for (const f of TRANSICIONES_AVISO) {
    const clave = `${f.origen}>${f.destino}`;
    if (!vistos.has(clave)) {
      vistos.add(clave);
      pares.push([f.origen, f.destino] as const);
    }
  }
  return pares;
}
