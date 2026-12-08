import "server-only";
import { notFound } from "next/navigation";
import { leerCatalogoEmpleos, type CatalogoEmpleos } from "@/lib/avisos/catalogo";
import { idDeRuta, leerAvisoPropio, type AvisoConPreguntas } from "@/lib/avisos/propios";
import { contextoPanel } from "../../../_lib/panel";

/**
 * Carga común de los pasos 2 a 4 y de «Publicado»: sesión, aviso PROPIO (id + anunciante_id) y
 * catálogo. Un id ajeno, inexistente o eliminado da 404: no se distingue «no existe» de «no es tuyo».
 */
export async function cargarPaso(
  idCrudo: string,
  sufijo = "",
): Promise<{ c: Awaited<ReturnType<typeof contextoPanel>>; propio: AvisoConPreguntas; catalogo: CatalogoEmpleos }> {
  const id = idDeRuta(idCrudo);
  const c = await contextoPanel(`/cuenta/publicar/${id ?? ""}${sufijo}`);
  if (!id) notFound();
  const [propio, catalogo] = await Promise.all([leerAvisoPropio(c.db, c.usuario.id, id), leerCatalogoEmpleos(c.db)]);
  if (!propio || propio.aviso.estado === "eliminada" || !catalogo) notFound();
  return { c, propio, catalogo };
}
