"use client";

import { MOTIVOS_DENUNCIA, etiquetaMotivoDenuncia, msg } from "@vm/validacion";
import type { ResultadoModeracion } from "../../_acciones/tipos";
import { ESTADO_REPORTE } from "../../../lib/moderacion/estados";
import { ListadoModeracion, type AccionFila, type DatosListado } from "./ListadoModeracion";
import type { ModerarAviso } from "./VistaPublicaciones";

/*
 * BackOffice › Reportes (BOReportes.dc.html): las denuncias, con pausar o eliminar el aviso, o
 * descartar el reporte. Diferencias declaradas: no hay pausa automática («2 de 3», «Llegó al
 * límite»), no se promete un email, los motivos son los del formulario del sitio, se suma «Eliminar
 * aviso» y falta «Reabrir» (fuera del alcance).
 */

export interface FilaReporte {
  id: number;
  codigo: string;
  motivo: string;
  descripcion: string;
  /** Solo si lo dejó. */
  email: string | null;
  estado: string;
  /** `dd/mm/aaaa hh:mm`. */
  fecha: string;
  aviso: { id: number; codigo: string; titulo: string; estado: string };
  /** Reportes abiertos del mismo aviso. */
  abiertos: number;
}

export function accionesReporte(
  f: FilaReporte,
  moderar: ModerarAviso,
  descartar: (id: number) => Promise<ResultadoModeracion>,
): AccionFila[] {
  if (f.estado !== "abierto") return [];
  const aviso = `#${f.aviso.codigo}`;
  const lista: AccionFila[] = [];
  if (f.aviso.estado === "activa") {
    lista.push({
      etiqueta: "Pausar aviso",
      tono: "g",
      confirmacion: { texto: `¿Pausar ${aviso}? Deja de verse al instante.`, etiqueta: "Sí, pausar", ayuda: msg("modMotivoAyuda"), peligrosa: true },
      ejecutar: (m) => moderar(f.aviso.id, "pausar", m, f.id),
      exito: () => `Pausaste ${aviso} por el reporte ${f.codigo}.`,
    });
  }
  lista.push({
    etiqueta: "Descartar",
    tono: "g",
    ejecutar: () => descartar(f.id),
    exito: (estado) => `Descartaste el reporte ${f.codigo}.${estado === "activa" ? " El aviso sigue publicado." : ""}`,
  });
  if (f.aviso.estado !== "eliminada") {
    lista.push({
      etiqueta: "Eliminar aviso",
      tono: "r",
      confirmacion: { texto: `¿Eliminar ${aviso}? No se puede deshacer.`, etiqueta: "Sí, eliminar", ayuda: msg("modMotivoAyuda"), peligrosa: true },
      ejecutar: (m) => moderar(f.aviso.id, "eliminar", m, f.id),
      exito: () => `Eliminaste ${aviso} por el reporte ${f.codigo}.`,
    });
  }
  return lista;
}

export function VistaReportes({
  moderar,
  descartar,
  ...datos
}: DatosListado<FilaReporte> & { moderar: ModerarAviso; descartar: (id: number) => Promise<ResultadoModeracion> }) {
  return (
    <ListadoModeracion
      {...datos}
      de="reportes"
      ruta="/bo/reportes"
      sustantivo={["reporte", "reportes"]}
      columnas={["Reporte", "Aviso", "Motivo", "Reportes del aviso", "Fecha", "Estado"]}
      opcionesFiltros={[
        { clave: "estado", etiqueta: "Estado", opciones: Object.entries(ESTADO_REPORTE).map(([valor, e]) => ({ valor, etiqueta: e.etiqueta })) },
        { clave: "motivo", etiqueta: "Motivo", opciones: MOTIVOS_DENUNCIA.map((m) => ({ valor: m.clave, etiqueta: m.etiqueta })) },
      ]}
      buscar="Número de reporte, aviso o código"
      vacio={["No hay reportes", "Cuando alguien use «Denunciar» en un aviso, el reporte llega acá con su número R-xxxx."]}
      celdas={(f) => [
        { texto: f.codigo },
        { texto: f.aviso.titulo, secundario: `#${f.aviso.codigo}` },
        { texto: etiquetaMotivoDenuncia(f.motivo) },
        { texto: String(f.abiertos), negrita: f.abiertos >= 2 },
        { texto: f.fecha },
        { chip: ESTADO_REPORTE[f.estado] ?? { etiqueta: f.estado, tono: "neutral" } },
      ]}
      acciones={(f) => accionesReporte(f, moderar, descartar)}
      detalle={(f) => ({
        titulo: `Reporte ${f.codigo}`,
        subtitulo: `${etiquetaMotivoDenuncia(f.motivo)} · ${f.fecha}`,
        campos: [
          { k: "Aviso", v: `${f.aviso.titulo} (#${f.aviso.codigo})` },
          { k: "Motivo", v: etiquetaMotivoDenuncia(f.motivo) },
          { k: "Reportes abiertos del aviso", v: String(f.abiertos) },
          { k: "Email del denunciante", v: f.email || "No lo dejó" },
          { k: "Estado", v: ESTADO_REPORTE[f.estado]?.etiqueta ?? f.estado },
        ],
        textos: [{ etiqueta: "Descripción", texto: f.descripcion }],
      })}
      enlaces={(f) => [{ etiqueta: "Ver aviso", href: `/bo/publicaciones?q=${f.aviso.codigo}&ver=1` }]}
    />
  );
}
