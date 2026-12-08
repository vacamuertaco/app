import type { Metadata } from "next";
import { atributosEmpleo } from "@/lib/avisos/formulario";
import { VistaPublicarEmpleo } from "../../../_vistas/VistaPublicarEmpleo";
import { cargarPaso } from "./datos";

export const metadata: Metadata = { title: "Cargá el empleo" };

const aTexto = (n: number | null) => (n === null ? "" : n.toLocaleString("es-AR"));

/** Publicar, paso 2 (PublicarEmpleo.dc.html). También edita un aviso ya publicado. */
export default async function PublicarEmpleo({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { c, propio, catalogo } = await cargarPaso(id);
  const a = propio.aviso;
  const at = atributosEmpleo(a.atributos);
  const lista = (clave: string) => catalogo.listas[clave] ?? [];
  return (
    <VistaPublicarEmpleo
      barra={c.barra}
      aviso={{
        id: a.id,
        borrador: a.estado === "borrador",
        titulo: a.titulo ?? "",
        descripcionHtml: a.descripcion_html ?? "",
        categoriaId: a.categoria_id,
        localidadId: a.localidad_id,
        moneda: a.precio_moneda === "USD" ? "USD" : "ARS",
        desde: aTexto(a.precio_desde),
        hasta: aTexto(a.precio_hasta),
        oculto: a.precio_oculto,
        confidencial: a.ocultar_anunciante,
        nombre: a.nombre_anunciante ?? c.barra.empresa ?? c.barra.nombreCompleto,
        contactoEmail: a.contacto_email ?? c.usuario.email ?? "",
        contactoTelefono: a.contacto_telefono ?? "",
        redireccionUrl: a.redireccion_url,
        pedirCv: a.pedir_cv,
        experiencia: at.experiencia ?? "",
        jornada: at.jornada ?? "",
        regimen: at.regimen ?? "",
        presencialidad: at.presencialidad ?? "",
        vacantes: at.vacantes ? String(at.vacantes) : "",
        tareas: (at.tareas ?? []).join("\n"),
        requisitos: (at.requisitos ?? []).join("\n"),
        beneficios: at.beneficios ?? [],
        preguntas: propio.preguntas,
      }}
      rubros={catalogo.rubros.map((r) => ({ id: r.id, nombre: r.nombre }))}
      provincias={catalogo.provincias}
      listas={{
        experiencia: lista("empleo_experiencia"),
        jornada: lista("empleo_jornada"),
        regimen: lista("empleo_regimen"),
        presencialidad: lista("empleo_presencialidad"),
      }}
    />
  );
}
