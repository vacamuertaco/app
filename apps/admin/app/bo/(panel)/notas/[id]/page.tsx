import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirBackoffice } from "@/lib/acceso";
import { destacadasHome, leerNota, listarTemas } from "@/lib/notas/datos";
import { entradaDeNota, guardadoDesdeUrl } from "@/lib/notas/pagina-editor";
import { EditorNota } from "@/app/_vistas/notas/EditorNota";

export const metadata: Metadata = { title: "Editar nota" };

/** Edición de una nota (BONotaEditor, estado «con datos»). */
export default async function PaginaNotaEditar({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await exigirBackoffice();
  const { id: crudo } = await params;
  if (!/^[1-9][0-9]{0,14}$/.test(crudo)) notFound();
  const id = Number(crudo);
  const [nota, temas, destacadas, sp] = await Promise.all([leerNota(id), listarTemas(), destacadasHome(), searchParams]);
  if (!nota) notFound();
  const { entrada, perdidas } = entradaDeNota(nota);
  return (
    <EditorNota
      key={nota.id}
      id={nota.id}
      inicial={entrada}
      temas={temas.map((t) => ({ slug: t.slug, etiqueta: t.etiqueta }))}
      destacadas={destacadas}
      perdidas={perdidas}
      guardadoInicial={guardadoDesdeUrl(sp, nota)}
    />
  );
}
