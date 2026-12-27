import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, permanentRedirect } from "next/navigation";
import { configRecaptchaCliente } from "@/lib/contactos/recaptcha";
import { origenSitio } from "@/lib/cuenta/origen";
import { leerAvisoPublico, leerCatalogoPublico, leerRelacionados, type AvisoPublico, type CatalogoPublico } from "@/lib/listados/datos";
import { leerSlugId, rutaFichaEmpleo } from "@/lib/listados/rutas";
import { fichaPublica, jobPosting, jsonLd, metadatosFicha, relacionado } from "@/lib/listados/vista";
import { VistaFichaEmpleo } from "./VistaFichaEmpleo";

type Params = Promise<{ slugId: string }>;

/**
 * Aviso público de Empleos, o null si no corresponde mostrarlo (id inválido, no existe, no es
 * público o es de otra sección). Si la base no responde, lanza: lo muestra error.tsx.
 */
async function avisoDeEmpleos(slugId: string): Promise<{ aviso: AvisoPublico; catalogo: CatalogoPublico } | null> {
  const pedido = leerSlugId(slugId);
  if (!pedido) return null;
  const [aviso, catalogo] = await Promise.all([leerAvisoPublico(pedido.id), leerCatalogoPublico()]);
  if (!catalogo) throw new Error("catálogo no disponible");
  if (!aviso || aviso.seccion_id !== catalogo.seccionId) return null;
  return { aviso, catalogo };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slugId } = await params;
  let datos: Awaited<ReturnType<typeof avisoDeEmpleos>> = null;
  try {
    datos = await avisoDeEmpleos(slugId);
  } catch {
    return { title: "Empleo", robots: { index: false, follow: true } };
  }
  if (!datos) return { title: "Aviso no disponible", robots: { index: false, follow: true } };
  const f = fichaPublica(datos.aviso, datos.catalogo);
  const { title, description } = metadatosFicha(f, datos.aviso);
  const url = `${origenSitio()}${rutaFichaEmpleo(datos.aviso)}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, type: "article" },
  };
}

/** Ficha de un aviso de Empleos (docs/design/vacamuerta-diseno/pantallas/FichaEmpleo.dc.html, T51). */
export default async function FichaEmpleo({ params }: { params: Params }) {
  const { slugId } = await params;
  const datos = await avisoDeEmpleos(slugId);
  if (!datos) notFound();
  const { aviso, catalogo } = datos;

  // DA-37 (A): se busca por id; si el slug cambió, redirección permanente a la URL canónica.
  const canonica = rutaFichaEmpleo(aviso);
  if (`/empleo/ofertas/${slugId}/` !== canonica) permanentRedirect(canonica);

  const ficha = fichaPublica(aviso, catalogo);
  const rubroSlug = catalogo.rubros.find((r) => r.id === aviso.categoria_id)?.slug ?? null;
  const [filas, nonce] = await Promise.all([leerRelacionados(aviso.id, rubroSlug), headers().then((h) => h.get("x-nonce") ?? undefined)]);
  const relacionados = filas.map((f) => relacionado(f, catalogo));
  const url = `${origenSitio()}${canonica}`;

  return (
    <>
      <script
        type="application/ld+json"
        nonce={nonce}
        dangerouslySetInnerHTML={{ __html: jsonLd(jobPosting(ficha, aviso, url)) }}
      />
      <VistaFichaEmpleo ficha={ficha} relacionados={relacionados} url={url} recaptcha={configRecaptchaCliente()} />
    </>
  );
}
