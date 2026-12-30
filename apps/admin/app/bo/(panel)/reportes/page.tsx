import type { Metadata } from "next";
import { MOTIVOS_DENUNCIA } from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { listarReportes } from "@/lib/moderacion/datos";
import { ESTADOS_REPORTE } from "@/lib/moderacion/estados";
import { comunesDeUrl, deLista, fechaHora, hrefPagina, type Parametros } from "@/lib/moderacion/parametros";
import { descartarReporte, moderarAviso } from "@/app/_acciones/moderacion";
import { VistaReportes, type FilaReporte } from "@/app/_vistas/moderacion/VistaReportes";

export const metadata: Metadata = { title: "Reportes" };

const RUTA = "/bo/reportes";

/** Bandeja de denuncias (BOReportes). Filtros y paginación en la URL: todo se resuelve en el servidor. */
export default async function PaginaReportes({ searchParams }: { searchParams: Promise<Parametros> }) {
  await exigirBackoffice();
  const sp = await searchParams;
  const { q, despues, antes } = comunesDeUrl(sp);
  const filtros = {
    estado: deLista(sp.estado, ESTADOS_REPORTE),
    motivo: deLista(sp.motivo, MOTIVOS_DENUNCIA.map((m) => m.clave)),
    q,
  };
  const pagina = await listarReportes({ ...filtros, despues, antes });
  const filas = pagina.filas.map((r): FilaReporte => ({
    id: r.id,
    codigo: r.codigo,
    motivo: r.motivo,
    descripcion: r.descripcion,
    email: r.email,
    estado: r.estado,
    fecha: fechaHora(r.creado_en),
    aviso: { id: r.aviso_id, codigo: r.aviso_codigo, titulo: r.aviso_titulo, estado: r.aviso_estado },
    abiertos: r.reportes_abiertos,
  }));

  return (
    <VistaReportes
      filas={filas}
      total={pagina.total}
      antes={pagina.antes}
      filtros={filtros}
      hrefAnterior={hrefPagina(RUTA, filtros, "antes", pagina.anterior)}
      hrefSiguiente={hrefPagina(RUTA, filtros, "despues", pagina.siguiente)}
      moderar={moderarAviso}
      descartar={descartarReporte}
    />
  );
}
