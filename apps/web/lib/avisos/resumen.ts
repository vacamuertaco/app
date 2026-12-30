import type { CategoriaResumen, Pendiente, PropsResumenPanel } from "../../app/cuenta/_vistas/ResumenPanel";
import { msg, msgCon } from "@vm/validacion";
import { fechaCorta, type AvisoPropio } from "./formulario";

/** Resumen del Panel a partir de los avisos del anunciante. Puro: lo prueban las pruebas unitarias. */

export interface Seccion {
  id: number;
  slug: string;
  nombre: string;
}

type AvisoResumido = Pick<AvisoPropio, "id" | "estado" | "seccion_id" | "titulo" | "pausada_por" | "actualizado_en"> &
  Partial<Pick<AvisoPropio, "moderacion_motivo" | "eliminado_en">>;

const MAX_PENDIENTES = 5;
/** Cuántos días se muestra en el Panel un aviso que eliminó la moderación. */
const DIAS_AVISO_ELIMINADO = 30;

const conMotivo = (texto: string, motivo: string | null | undefined) =>
  motivo ? `${texto} ${msgCon("moderacionMotivoLinea", { motivo })}` : texto;

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

export function resumirAvisos(
  avisos: readonly AvisoResumido[],
  secciones: readonly Seccion[],
  ahora: number = Date.now(),
): PropsResumenPanel {
  const vivos = avisos.filter((a) => a.estado !== "eliminada");
  const pendientes: Pendiente[] = [];

  for (const a of vivos) {
    const titulo = a.titulo || "Aviso sin título";
    if (a.estado === "pausada" && a.pausada_por === "reportes")
      pendientes.push({
        tono: "warning",
        marca: "!",
        titulo,
        chip: "Pausada por denuncias",
        texto: "Recibió denuncias y se pausó automáticamente. Revisá el aviso o escribinos desde Ayuda y consultas.",
        accion: "Ver aviso",
        href: `/cuenta/avisos?aviso=${a.id}`,
      });
    else if ((a.estado === "pausada" || a.estado === "vencida") && a.pausada_por === "moderacion")
      pendientes.push({
        tono: "danger",
        marca: "!",
        titulo,
        chip: "Pausada por moderación",
        texto: conMotivo("La moderación pausó el aviso. Escribinos desde Ayuda y consultas para revisarlo.", a.moderacion_motivo),
        accion: "Ver aviso",
        href: `/cuenta/avisos?aviso=${a.id}`,
      });
  }
  // Lo que eliminó la moderación no aparece en «Todos (sin eliminados)»: se avisa acá durante un mes.
  for (const a of avisos) {
    if (a.estado !== "eliminada" || !a.moderacion_motivo || !a.eliminado_en) continue;
    if (ahora - Date.parse(a.eliminado_en) > DIAS_AVISO_ELIMINADO * 86_400_000) continue;
    pendientes.push({
      tono: "danger",
      marca: "!",
      titulo: a.titulo || "Aviso sin título",
      chip: "Eliminada por moderación",
      texto: conMotivo(msg("moderacionPanelEliminado"), a.moderacion_motivo),
      accion: "Ver aviso",
      href: `/cuenta/avisos?aviso=${a.id}`,
    });
  }
  for (const a of vivos) {
    if (a.estado !== "borrador") continue;
    pendientes.push({
      tono: "neutral",
      marca: "…",
      titulo: a.titulo || "Aviso sin título",
      chip: "Borrador",
      texto: `Guardado el ${fechaCorta(a.actualizado_en)}. Completalo y publicalo: es gratis.`,
      accion: "Completar",
      href: `/cuenta/publicar/${a.id}`,
    });
  }

  const categorias: CategoriaResumen[] = secciones.map((s) => {
    const de = vivos.filter((a) => a.seccion_id === s.id);
    const n = (e: string) => de.filter((a) => a.estado === e).length;
    const chips: CategoriaResumen["chips"] = [];
    if (n("activa")) chips.push({ tono: "success", texto: plural(n("activa"), "activo", "activos") });
    if (n("pausada")) chips.push({ tono: "warning", texto: plural(n("pausada"), "pausado", "pausados") });
    if (n("vencida")) chips.push({ tono: "neutral", texto: plural(n("vencida"), "vencido", "vencidos") });
    if (n("borrador")) chips.push({ tono: "neutral", texto: plural(n("borrador"), "borrador", "borradores") });
    return { nombre: s.nombre, href: `/cuenta/avisos?categoria=${s.slug}`, total: de.length, chips };
  });

  return {
    activos: vivos.filter((a) => a.estado === "activa").length,
    total: vivos.length,
    pendientes: pendientes.slice(0, MAX_PENDIENTES),
    categorias,
  };
}
