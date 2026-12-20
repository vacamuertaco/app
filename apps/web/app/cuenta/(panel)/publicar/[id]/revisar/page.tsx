import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sanearHtml } from "@vm/validacion";
import { diasDelSimple } from "@/lib/avisos/catalogo";
import { fichaEmpleo } from "@/lib/avisos/ficha";
import { atributosEmpleo } from "@/lib/avisos/formulario";
import { VistaPublicarRevisar } from "../../../../_vistas/VistaPublicarRevisar";
import { cargarPaso } from "../datos";

export const metadata: Metadata = { title: "Revisar y publicar" };

/** Publicar, paso 4 (PublicarRevisar.dc.html). Solo para borradores. */
export default async function PublicarRevisar({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { c, propio, catalogo } = await cargarPaso(id, "/revisar");
  const a = propio.aviso;
  if (a.estado !== "borrador") redirect(`/cuenta/publicar/${a.id}/publicado`);
  const f = fichaEmpleo(a, catalogo);
  const at = atributosEmpleo(a.atributos);
  const tipo = catalogo.tipos.find((t) => t.id === a.tipo_elegido_id) ?? catalogo.tipos.find((t) => t.codigo === "simple");
  const diagrama =
    (at.regimen && catalogo.listas.empleo_regimen?.find((o) => o.clave === at.regimen)?.etiqueta) || "Sin especificar";
  const jornada = [
    catalogo.listas.empleo_jornada?.find((o) => o.clave === at.jornada)?.etiqueta,
    catalogo.listas.empleo_presencialidad?.find((o) => o.clave === at.presencialidad)?.etiqueta,
  ]
    .filter(Boolean)
    .join(" · ");
  const email = a.contacto_email ?? "";
  const postulacion = a.redireccion_url
    ? `En la web de tu empresa: ${a.redireccion_url}. Avisos a ${email}.`
    : `${a.pedir_cv ? "Con CV desde el sitio." : "Desde el sitio, sin CV."} Avisos a ${email}.`;
  const n = propio.preguntas.length;
  const preguntas = a.redireccion_url
    ? "Las postulaciones se reciben en tu web."
    : n === 0
      ? "Sin preguntas para filtrar."
      : `${n} ${n === 1 ? "pregunta" : "preguntas"} para filtrar: ${propio.preguntas.join(" · ")}`;
  return (
    <VistaPublicarRevisar
      barra={c.barra}
      avisoId={a.id}
      tipo={{ codigo: tipo?.codigo ?? "simple", nombre: tipo?.nombre ?? "Simple" }}
      diasSimple={diasDelSimple(catalogo)}
      aviso={{
        titulo: f.titulo,
        cabecera: [f.empresa, f.lugar].filter(Boolean).join(" · "),
        confidencial: f.confidencial,
        iniciales: f.iniciales,
        nivel: f.experiencia || "Sin especificar",
        vacantes: String(at.vacantes ?? 1),
        jornada: jornada || "Sin especificar",
        diagrama,
        localidad: f.lugar || "Sin especificar",
        salario: f.salario,
        // Ya se saneó al guardar; se vuelve a sanear antes de mostrarlo (defensa en profundidad).
        descripcionHtml: sanearHtml(a.descripcion_html ?? ""),
        tareas: at.tareas ?? [],
        requisitos: at.requisitos ?? [],
        beneficios: at.beneficios ?? [],
        postulacion,
        preguntas,
      }}
    />
  );
}
