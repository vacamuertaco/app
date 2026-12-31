import type { Metadata } from "next";
import { siglaProvincia } from "@vm/db/catalogo";
import { diaEnArgentina, fechaCorta } from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { listarAvisos } from "@/lib/moderacion/datos";
import { ESTADOS_AVISO } from "@/lib/moderacion/estados";
import { comunesDeUrl, deLista, hrefPagina, uno, type Parametros } from "@/lib/moderacion/parametros";
import { urlFichaPublica, venceEn } from "@/lib/moderacion/aviso";
import { moderarAviso } from "@/app/_acciones/moderacion";
import { VistaPublicaciones, type FilaAviso } from "@/app/_vistas/moderacion/VistaPublicaciones";

export const metadata: Metadata = { title: "Publicaciones" };

const RUTA = "/bo/publicaciones";
const dia = (instante: string | null) => (instante ? fechaCorta(diaEnArgentina(instante)) : "");

/** Todos los avisos (BOPublicaciones). Filtros y paginación en la URL: todo se resuelve en el servidor. */
export default async function PaginaPublicaciones({ searchParams }: { searchParams: Promise<Parametros> }) {
  await exigirBackoffice();
  const sp = await searchParams;
  const { q, despues, antes } = comunesDeUrl(sp);
  const filtros = { estado: deLista(sp.estado, ESTADOS_AVISO), q };
  const pagina = await listarAvisos({ ...filtros, despues, antes });

  const filas = pagina.filas.map((a): FilaAviso => ({
    id: a.id,
    codigo: a.codigo,
    titulo: a.titulo || "Sin título",
    descripcion: a.descripcion || null,
    categoria: a.seccion,
    lugar: a.localidad ? `${a.localidad} (${siglaProvincia(a.provincia_slug, a.provincia)})` : (a.provincia ?? ""),
    anunciante: a.anunciante ?? "",
    email: a.email ?? "",
    estado: a.estado,
    pausadaPor: a.estado === "pausada" || a.estado === "vencida" ? a.pausada_por : null,
    tipo: { codigo: a.tipo_codigo, nombre: a.tipo_nombre },
    vence: a.estado === "activa" ? venceEn(a.vence_en) : "",
    publicado: dia(a.publicado_en),
    vistas: a.vistas,
    interesados: a.interesados,
    reportes: a.reportes_abiertos,
    historial: (Array.isArray(a.historial) ? a.historial : []).flatMap((h) => {
      const o = h as Record<string, unknown>;
      return typeof o.accion === "string" && typeof o.en === "string"
        ? [{ accion: o.accion, fecha: dia(o.en), motivo: typeof o.motivo === "string" ? o.motivo : null }]
        : [];
    }),
    url: a.estado === "activa" ? urlFichaPublica(a.seccion_slug, a.slug) : null,
  }));

  return (
    <VistaPublicaciones
      // «Ver aviso» desde Reportes: el detalle ya abierto. La clave lo vuelve a aplicar en cada búsqueda.
      key={uno(sp.ver) === "1" ? `ver-${q}` : "listado"}
      abierta={uno(sp.ver) === "1" && filas.length === 1 ? filas[0]!.id : null}
      filas={filas}
      total={pagina.total}
      antes={pagina.antes}
      filtros={filtros}
      hrefAnterior={hrefPagina(RUTA, filtros, "antes", pagina.anterior)}
      hrefSiguiente={hrefPagina(RUTA, filtros, "despues", pagina.siguiente)}
      moderar={moderarAviso}
    />
  );
}
