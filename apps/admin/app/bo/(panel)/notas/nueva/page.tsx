import type { Metadata } from "next";
import { exigirBackoffice } from "@/lib/acceso";
import { destacadasHome, listarTemas } from "@/lib/notas/datos";
import { entradaNueva } from "@/lib/notas/pagina-editor";
import { EditorNota } from "@/app/_vistas/notas/EditorNota";

export const metadata: Metadata = { title: "Nueva nota" };

/** Nota nueva (BONotaEditor, estado «nueva»). */
export default async function PaginaNotaNueva() {
  await exigirBackoffice();
  const [temas, destacadas] = await Promise.all([listarTemas(), destacadasHome()]);
  return (
    <EditorNota
      id={null}
      inicial={entradaNueva()}
      temas={temas.map((t) => ({ slug: t.slug, etiqueta: t.etiqueta }))}
      destacadas={destacadas}
      perdidas={{ formatos: [], estructura: false }}
      guardadoInicial={null}
    />
  );
}
