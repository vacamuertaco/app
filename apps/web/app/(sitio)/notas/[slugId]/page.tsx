import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { origenSitio } from "@/lib/cuenta/origen";
import { leerSlugId } from "@/lib/listados/rutas";
import { jsonLd } from "@/lib/listados/vista";
import { leerNota, leerRelacionadas, type NotaCompleta } from "@/lib/notas/datos";
import { articulo, fichaNota, rutaNota, tarjetaNota } from "@/lib/notas/vista";
import { EstructuraSitio } from "../../_componentes/EstructuraSitio";
import { VistaFichaNota } from "./VistaFichaNota";

type Params = Promise<{ slugId: string }>;

/** Nota publicada por la URL `/notas/{slug}-{id}/`, o null (id inválido, no existe o no es pública). */
async function notaDeUrl(slugId: string): Promise<NotaCompleta | null> {
  const pedido = leerSlugId(slugId);
  if (!pedido) return null;
  return leerNota(pedido.id);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slugId } = await params;
  let nota: NotaCompleta | null = null;
  try {
    nota = await notaDeUrl(slugId);
  } catch {
    return { title: "Notas", robots: { index: false, follow: true } };
  }
  if (!nota) return { title: "Nota no disponible", robots: { index: false, follow: true } };
  const url = `${origenSitio()}${rutaNota(nota)}`;
  const description = nota.bajada ?? undefined;
  return {
    title: nota.titulo,
    description,
    alternates: { canonical: url },
    openGraph: { title: nota.titulo, description, url, type: "article", publishedTime: nota.publicada_en },
  };
}

/** Ficha de una nota (docs/design/vacamuerta-diseno/pantallas/FichaNota.dc.html). Solo lectura. */
export default async function FichaNotaPagina({ params }: { params: Params }) {
  const { slugId } = await params;
  const nota = await notaDeUrl(slugId);
  if (!nota) notFound();

  // Como los avisos (DA-37 A): se busca por id; si el slug cambió, redirección permanente.
  const canonica = rutaNota(nota);
  if (`/notas/${slugId}/` !== canonica) permanentRedirect(canonica);

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const ficha = fichaNota(nota, supabaseUrl);
  const [filas, nonce] = await Promise.all([
    leerRelacionadas(nota.id, nota.seccion_id),
    headers().then((h) => h.get("x-nonce") ?? undefined),
  ]);
  const relacionadas = filas.map((n, i) => tarjetaNota(n, i, supabaseUrl));
  const url = `${origenSitio()}${canonica}`;

  return (
    <EstructuraSitio pantalla="ficha-nota">
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: jsonLd(articulo(ficha, url, nota.publicada_en, nota.actualizado_en)) }}
      />
      <VistaFichaNota n={ficha} relacionadas={relacionadas} />
    </EstructuraSitio>
  );
}
