import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { diasDelSimple } from "@/lib/avisos/catalogo";
import { fichaEmpleo } from "@/lib/avisos/ficha";
import { precioTexto } from "@/lib/avisos/textos";
import { VistaPublicarTipo } from "../../../../_vistas/VistaPublicarTipo";
import { cargarPaso } from "../datos";

export const metadata: Metadata = { title: "Tipo de aviso" };

/** Publicar, paso 3 (PublicarTipo.dc.html). Solo para borradores. */
export default async function PublicarTipo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { c, propio, catalogo } = await cargarPaso(id, "/tipo");
  const a = propio.aviso;
  if (a.estado !== "borrador") redirect("/cuenta/avisos");
  const f = fichaEmpleo(a, catalogo);
  const elegido = catalogo.tipos.find((t) => t.id === a.tipo_elegido_id)?.codigo ?? "simple";
  return (
    <VistaPublicarTipo
      barra={c.barra}
      avisoId={a.id}
      inicial={elegido}
      diasSimple={diasDelSimple(catalogo)}
      tipos={catalogo.tipos.map((t) => ({
        codigo: t.codigo,
        nombre: t.nombre,
        precio: precioTexto(t.precio),
        dias: t.precio > 0 ? t.duracionDias : null,
      }))}
      aviso={{
        titulo: f.titulo,
        donde: f.lugar,
        linea: f.lineaResultado,
        salario: f.salario,
        confidencial: f.confidencial,
        iniciales: f.iniciales,
      }}
    />
  );
}
