import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { diasDelSimple } from "@/lib/avisos/catalogo";
import { fichaEmpleo } from "@/lib/avisos/ficha";
import { iniciales } from "@/lib/avisos/formulario";
import { precioTexto } from "@/lib/avisos/textos";
import { VistaAvisoPublicado } from "../../../../_vistas/VistaAvisoPublicado";
import { cargarPaso } from "../datos";

export const metadata: Metadata = { title: "Aviso publicado" };

/** AvisoPublicado.dc.html (variante Simple). Solo para un aviso propio ya activo. */
export default async function AvisoPublicado({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { c, propio, catalogo } = await cargarPaso(id, "/publicado");
  const a = propio.aviso;
  if (a.estado === "borrador") redirect(`/cuenta/publicar/${a.id}/revisar`);
  if (a.estado !== "activa") redirect("/cuenta/avisos");
  const f = fichaEmpleo(a, catalogo);
  const elegido = catalogo.tipos.find((t) => t.id === a.tipo_elegido_id && t.precio > 0);
  const destacado = catalogo.tipos.find((t) => t.codigo === "destacado");
  const premium = catalogo.tipos.find((t) => t.codigo === "premium");
  return (
    <VistaAvisoPublicado
      barra={c.barra}
      aviso={{
        titulo: f.titulo,
        codigo: a.codigo ?? "",
        donde: ["Empleos", f.lugar].filter(Boolean).join(" · "),
        iniciales: iniciales(f.titulo),
      }}
      elegido={elegido?.nombre ?? null}
      diasSimple={diasDelSimple(catalogo)}
      precios={{
        destacado: precioTexto(destacado?.precio ?? 0),
        premium: precioTexto(premium?.precio ?? 0),
        dias: destacado?.duracionDias ?? 30,
      }}
    />
  );
}
