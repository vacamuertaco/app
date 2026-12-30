"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { ETIQUETA_AVISOS } from "@/lib/listados/datos";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { accionesDisponibles, renovacionDisponible, type AccionAviso, type EstadoAviso, type OrigenPausa } from "@vm/reglas";
import { msg, msgCon, VIGENCIA_SIMPLE } from "@vm/validacion";
import { controlarRafaga, interpretarErrorAviso, publicarAviso } from "@/lib/avisos/publicacion";
import { idDeRuta, leerAvisoPropio } from "@/lib/avisos/propios";
import { fechaCorta } from "@/lib/avisos/formulario";

/*
 * Acciones de Mis avisos. El cliente manda solo el id del aviso y la acción: quién es lo saca el
 * servidor de getUser(), y la base (RLS + trigger) vuelve a decidir si el aviso es suyo y si la
 * transición se puede (F-02: lo pausado por la moderación no lo reactiva el anunciante).
 */

export interface EstadoAccion {
  ok: boolean;
  /** Texto del aviso (toast) o del error. */
  mensaje: string;
  /** Para «Deshacer»: la acción inversa sobre el mismo aviso. */
  deshacer?: { aviso: number; accion: AccionAviso } | null;
  /** Cambia en cada respuesta para que la vista muestre el toast aunque el texto se repita. */
  marca: number;
}

const ACCIONES = ["pausar", "reactivar", "republicar", "eliminar", "renovar"] as const;
type AccionMisAvisos = (typeof ACCIONES)[number];
type AccionDeEstado = Exclude<AccionMisAvisos, "renovar">;

const HACIA: Record<AccionDeEstado, EstadoAviso> = {
  pausar: "pausada",
  reactivar: "activa",
  republicar: "activa",
  eliminar: "eliminada",
};

/** Textos del diseño (MisAvisos.dc.html). */
function textoHecho(accion: AccionDeEstado, titulo: string): string {
  switch (accion) {
    case "pausar":
      return `Pausaste «${titulo}». Ya no aparece en los resultados.`;
    case "reactivar":
    case "republicar":
      return `Reactivaste «${titulo}». Ya aparece de nuevo en los resultados.`;
    case "eliminar":
      return `Eliminaste «${titulo}».`;
  }
}

const falla = (mensaje: string): EstadoAccion => ({ ok: false, mensaje, marca: Date.now() });

export async function cambiarEstadoAviso(_: EstadoAccion | null, fd: FormData): Promise<EstadoAccion> {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/cuenta/ingresar?next=/cuenta/avisos");
  const db = await crearClienteServidor();
  if (!db) return falla(msg("errorServidor"));

  const accion = fd.get("accion");
  const id = idDeRuta(typeof fd.get("aviso") === "string" ? (fd.get("aviso") as string) : null);
  if (!id || typeof accion !== "string" || !(ACCIONES as readonly string[]).includes(accion))
    return falla(msg("avisoNoDisponible"));
  const a = accion as AccionMisAvisos;

  const actual = await leerAvisoPropio(db, usuario.id, id);
  if (!actual) return falla(msg("avisoNoDisponible"));
  const { aviso } = actual;
  const ctx = {
    actor: "anunciante" as const,
    requierePago: false,
    pago: null,
    pausadaPor: aviso.pausada_por as OrigenPausa | null,
    venceEn: aviso.vence_en ? new Date(aviso.vence_en) : null,
  };
  // Renovar no cambia el estado: tiene su propia regla (renovacionDisponible) dentro de renovar().
  if (a === "renovar") return renovar(db, usuario.id, id, aviso);
  if (!accionesDisponibles(aviso.estado, ctx).includes(a)) {
    return falla(
      (a === "reactivar" || a === "republicar") && aviso.pausada_por === "moderacion" ? msg("avisoPausadoModeracion") : msg("avisoNoDisponible"),
    );
  }

  if (a === "republicar") {
    const r = await publicarAviso(db, usuario.id, id);
    if (!r.ok) return falla(r.mensaje);
  } else {
    const rafaga = await controlarRafaga("aviso_guardar_usuario", usuario.id);
    if (!rafaga.ok) return falla(rafaga.mensaje);
    // `estado` actual en el filtro: si cambió en el medio (otra pestaña, la moderación), no se pisa.
    const { data, error } = await db
      .from("aviso")
      .update({ estado: HACIA[a] })
      .eq("id", id)
      .eq("anunciante_id", usuario.id)
      .eq("estado", aviso.estado)
      .select("id")
      .maybeSingle();
    if (error) {
      const e = interpretarErrorAviso(error);
      if (error.message === "aviso_pausado_por_moderacion") return falla(msg("avisoPausadoModeracion"));
      return falla(e.mensaje);
    }
    if (!data) return falla(msg("avisoNoDisponible"));
  }

  revalidatePath("/cuenta", "layout");
  // Listado, ficha y relacionados públicos: el cambio se ve al instante.
  updateTag(ETIQUETA_AVISOS);
  const titulo = aviso.titulo ?? aviso.codigo ?? "tu aviso";
  return {
    ok: true,
    mensaje: textoHecho(a, titulo),
    deshacer: a === "pausar" ? { aviso: id, accion: "reactivar" } : a === "reactivar" ? { aviso: id, accion: "pausar" } : null,
    marca: Date.now(),
  };
}

type Db = NonNullable<Awaited<ReturnType<typeof crearClienteServidor>>>;
type AvisoLeido = NonNullable<Awaited<ReturnType<typeof leerAvisoPropio>>>["aviso"];

/**
 * T109 · Renovar el Simple (gratis): los días vuelven a contar desde hoy. El cliente solo pide la
 * renovación; la base decide si se puede (Simple activo, dentro de los 7 días previos al
 * vencimiento, del propio anunciante) y pone la fecha real (trigger del aviso).
 */
async function renovar(db: Db, usuarioId: string, id: number, aviso: AvisoLeido): Promise<EstadoAccion> {
  const { data: tipo } = await db.from("tipo_aviso").select("precio_ars").eq("id", aviso.tipo_aviso_id).maybeSingle();
  const disponible = renovacionDisponible({
    estado: aviso.estado,
    requierePago: (tipo?.precio_ars ?? 0) > 0,
    venceEn: aviso.vence_en ? new Date(aviso.vence_en) : null,
    ahora: new Date(),
    ventanaDias: VIGENCIA_SIMPLE.avisoPrevioDias,
  });
  if (!tipo || !disponible) return falla(msg("avisoRenovacionNoDisponible"));
  const rafaga = await controlarRafaga("aviso_guardar_usuario", usuarioId);
  if (!rafaga.ok) return falla(rafaga.mensaje);

  const { data, error } = await db
    .from("aviso")
    .update({ renovado_en: new Date().toISOString() })
    .eq("id", id)
    .eq("anunciante_id", usuarioId)
    .eq("estado", "activa")
    .select("vence_en")
    .maybeSingle();
  if (error) {
    if (error.message === "aviso_renovacion_no_disponible") return falla(msg("avisoRenovacionNoDisponible"));
    return falla(interpretarErrorAviso(error).mensaje);
  }
  if (!data) return falla(msg("avisoNoDisponible"));

  revalidatePath("/cuenta", "layout");
  const titulo = aviso.titulo ?? aviso.codigo ?? "tu aviso";
  return {
    ok: true,
    mensaje: msgCon("avisoRenovado", { titulo, fecha: fechaCorta(data.vence_en) }),
    deshacer: null,
    marca: Date.now(),
  };
}
