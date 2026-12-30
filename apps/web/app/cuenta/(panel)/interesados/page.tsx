import type { Metadata } from "next";
import { enteroPositivo, leerFiltros } from "@/lib/contactos/interesados-filtros";
import { detalleInteresado } from "@/lib/contactos/interesados";
import { aDetalle } from "@/lib/contactos/interesados-vista";
import { contextoPanel } from "../../_lib/panel";
import { VistaInteresados } from "../../_vistas/VistaInteresados";

export const metadata: Metadata = { title: "Interesados" };

/**
 * Interesados (Interesados.dc.html, PRD §7.7): los contactos de los avisos de quien tiene la sesión, los más
 * nuevos primero. Filtros en la URL. `?ver=<id>` abre el detalle de un contacto (lo usa el botón
 * «Ver interesado» del email). Todo se consulta con la sesión de la persona: la RLS de la base decide qué ve.
 */
export default async function Interesados({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const ver = enteroPositivo(sp.ver);
  const volverA = ver ? `/cuenta/interesados?ver=${ver}` : "/cuenta/interesados";
  const c = await contextoPanel(volverA);

  const filtros = leerFiltros(sp);
  // Una categoría que no existe se ignora (no se queda a medias en el selector).
  const seccion = filtros.categoria ? c.secciones.find((s) => s.slug === filtros.categoria) : undefined;
  if (!seccion) filtros.categoria = undefined;

  const detalle = ver ? await detalleInteresado(c.db, ver) : null;
  const avisos = (c.avisos ?? [])
    .filter((a) => a.estado !== "eliminada" && a.codigo)
    .map((a) => ({ id: a.id, texto: `${a.titulo ?? "Sin título"} (#${a.codigo})` }));

  return (
    <VistaInteresados
      barra={c.barra}
      db={c.db}
      filtros={filtros}
      seccionId={seccion?.id}
      categorias={c.secciones.map((s) => ({ slug: s.slug, nombre: s.nombre }))}
      avisos={avisos}
      detalleInicial={detalle ? aDetalle(detalle.interesado, detalle.respuestas, new Date()) : null}
    />
  );
}
