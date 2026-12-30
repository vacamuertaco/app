"use client";

import { msg, msgCon, type AccionModeracion } from "@vm/validacion";
import type { ResultadoModeracion } from "../../_acciones/tipos";
import { ESTADO_AVISO, tonoTipo } from "../../../lib/moderacion/estados";
import { ListadoModeracion, type AccionFila, type DatosListado } from "./ListadoModeracion";

/*
 * BackOffice › Publicaciones (BOPublicaciones.dc.html): todos los avisos, con pausar, reactivar y
 * eliminar. Diferencias declaradas: el motivo es obligatorio en las tres acciones, no se promete un
 * email al anunciante (lo ve en Mis avisos), «Vencida» es un estado más, y faltan los filtros de
 * categoría, tipo y reportes y «Exportar CSV» (fuera del alcance).
 */

export interface FilaAviso {
  id: number;
  codigo: string;
  titulo: string;
  descripcion: string | null;
  categoria: string;
  lugar: string;
  anunciante: string;
  email: string;
  estado: string;
  /** Quién lo pausó, si está pausado o venció estando pausado. */
  pausadaPor: string | null;
  tipo: { codigo: string; nombre: string };
  /** «Vence en 26 días»; vacío si no corre la vigencia. */
  vence: string;
  /** `dd/mm/aaaa`; vacío si nunca se publicó. */
  publicado: string;
  vistas: number;
  interesados: number;
  reportes: number;
  historial: { accion: string; fecha: string; motivo: string | null }[];
  /** La ficha pública; null si hoy no se ve. */
  url: string | null;
}

export type ModerarAviso = (id: number, accion: AccionModeracion, motivo: string, reporteId?: number) => Promise<ResultadoModeracion>;

const HISTORIAL: Record<string, string> = { aviso_pausar: "Pausado", aviso_reactivar: "Reactivado", aviso_eliminar: "Eliminado" };

export function textoHistorial(f: Pick<FilaAviso, "publicado" | "historial">): string {
  return [
    f.publicado ? `Publicado al instante el ${f.publicado}.` : "Guardado como borrador.",
    ...f.historial.flatMap((h) => {
      const hecho = HISTORIAL[h.accion];
      return hecho ? [`${hecho} por moderación el ${h.fecha}.${h.motivo ? ` Motivo: ${h.motivo}` : ""}`] : [];
    }),
  ].join("\n");
}

const porModeracion = (f: FilaAviso) => f.pausadaPor !== null && f.pausadaPor !== "anunciante";

export function accionesAviso(f: FilaAviso, moderar: ModerarAviso): AccionFila[] {
  const lista: AccionFila[] = [];
  if (f.estado === "activa") {
    lista.push({
      etiqueta: "Pausar",
      tono: "g",
      confirmacion: { texto: `¿Pausar «${f.titulo}»? Deja de verse al instante.`, etiqueta: "Sí, pausar", ayuda: msg("modMotivoAyuda") },
      ejecutar: (m) => moderar(f.id, "pausar", m),
      exito: () => `Pausaste «${f.titulo}».`,
    });
  }
  // Lo que pausó el anunciante lo reactiva él; acá se levanta solo lo que se pausó acá.
  if ((f.estado === "pausada" || f.estado === "vencida") && porModeracion(f)) {
    lista.push({
      etiqueta: "Reactivar",
      tono: "g",
      confirmacion: { texto: msgCon("modReactivar", { titulo: f.titulo }), etiqueta: "Sí, reactivar", ayuda: msg("modMotivoAyudaReactivar") },
      ejecutar: (m) => moderar(f.id, "reactivar", m),
      exito: () => `Reactivaste «${f.titulo}». Ya se ve de nuevo.`,
    });
  }
  if (f.estado !== "eliminada") {
    lista.push({
      etiqueta: "Eliminar",
      tono: "r",
      confirmacion: { texto: `¿Eliminar «${f.titulo}»? No se puede deshacer.`, etiqueta: "Sí, eliminar", ayuda: msg("modMotivoAyuda"), peligrosa: true },
      ejecutar: (m) => moderar(f.id, "eliminar", m),
      exito: () => `Eliminaste «${f.titulo}».`,
    });
  }
  return lista;
}

const minuscula = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function VistaPublicaciones({ moderar, abierta, ...datos }: DatosListado<FilaAviso> & { moderar: ModerarAviso; abierta: number | null }) {
  return (
    <ListadoModeracion
      {...datos}
      abierta={abierta}
      de="publicaciones"
      ruta="/bo/publicaciones"
      sustantivo={["aviso", "avisos"]}
      columnas={["Aviso", "Categoría", "Estado", "Tipo", "Reportes", "Publicado"]}
      opcionesFiltros={[
        { clave: "estado", etiqueta: "Estado", opciones: Object.entries(ESTADO_AVISO).map(([valor, e]) => ({ valor, etiqueta: e.etiqueta })) },
      ]}
      buscar="Título o código"
      vacio={["Todavía no hay publicaciones", "Cuando los anunciantes publiquen, los avisos aparecen acá al instante."]}
      celdas={(f) => [
        { texto: f.titulo, secundario: `#${f.codigo} · ${f.anunciante}` },
        { texto: f.categoria, secundario: f.lugar },
        {
          chip: ESTADO_AVISO[f.estado] ?? { etiqueta: f.estado, tono: "neutral" },
          secundario: f.pausadaPor === null ? "" : msg(porModeracion(f) ? "modPorModeracion" : "modPorAnunciante"),
        },
        { chip: { etiqueta: f.tipo.nombre, tono: tonoTipo(f.tipo.codigo) }, secundario: f.vence },
        { texto: f.reportes ? `${f.reportes} ${f.reportes === 1 ? "reporte" : "reportes"}` : "—", negrita: f.reportes >= 2 },
        { texto: f.publicado || "Sin publicar" },
      ]}
      acciones={(f) => accionesAviso(f, moderar)}
      detalle={(f) => ({
        titulo: f.titulo,
        subtitulo: `Publicación #${f.codigo} · ${ESTADO_AVISO[f.estado]?.etiqueta ?? f.estado}`,
        campos: [
          { k: "Anunciante", v: f.anunciante },
          { k: "Email", v: f.email || "—" },
          { k: "Categoría", v: f.categoria },
          { k: "Localidad", v: f.lugar || "—" },
          { k: "Tipo de aviso", v: f.vence ? `${f.tipo.nombre} · ${minuscula(f.vence)}` : f.tipo.nombre },
          { k: "Publicado", v: f.publicado || "Sin publicar" },
          { k: "Vistas (30 días)", v: f.vistas.toLocaleString("es-AR") },
          { k: "Interesados", v: String(f.interesados) },
          { k: "Reportes abiertos", v: String(f.reportes) },
        ],
        textos: [
          ...(f.descripcion ? [{ etiqueta: "Descripción", texto: f.descripcion }] : []),
          { etiqueta: "Historial", texto: textoHistorial(f) },
        ],
      })}
      enlaces={(f) => (f.url ? [{ etiqueta: "Ver en el sitio", href: f.url, externo: true }] : [])}
    />
  );
}
