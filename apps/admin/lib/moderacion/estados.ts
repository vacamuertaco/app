/** Estados que se pueden filtrar, con su etiqueta y su tono (BOPublicaciones, BOReportes). */
export type TonoChip = "success" | "neutral" | "warning" | "danger" | "premium" | "dest";
interface Estado {
  etiqueta: string;
  tono: TonoChip;
}

export const ESTADO_AVISO: Record<string, Estado> = {
  activa: { etiqueta: "Activa", tono: "success" },
  pausada: { etiqueta: "Pausada", tono: "warning" },
  borrador: { etiqueta: "Borrador", tono: "neutral" },
  vencida: { etiqueta: "Vencida", tono: "neutral" },
  eliminada: { etiqueta: "Eliminada", tono: "danger" },
};
export const ESTADO_REPORTE: Record<string, Estado> = {
  abierto: { etiqueta: "Abierto", tono: "warning" },
  pausado: { etiqueta: "Pausó el aviso", tono: "danger" },
  resuelto: { etiqueta: "Resuelto", tono: "success" },
  descartado: { etiqueta: "Descartado", tono: "neutral" },
};

export const ESTADOS_AVISO: readonly string[] = Object.keys(ESTADO_AVISO);
export const ESTADOS_REPORTE: readonly string[] = Object.keys(ESTADO_REPORTE);

/** El chip del tipo de aviso: Simple, Destacado o Premium. */
export const tonoTipo = (codigo: string): TonoChip => (codigo === "premium" ? "premium" : codigo === "destacado" ? "dest" : "neutral");
