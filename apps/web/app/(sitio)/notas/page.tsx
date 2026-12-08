import type { Metadata } from "next";
import { origenSitio } from "@/lib/cuenta/origen";
import { RUTA_NOTAS } from "@/lib/listados/rutas";
import { leerNotas } from "@/lib/notas/datos";
import { escribirFiltrosNotas, leerFiltrosNotas, MAX_PAGINA_NOTAS } from "@/lib/notas/filtros";
import { tarjetaNota, textoMostrandoNotas } from "@/lib/notas/vista";
import { EstructuraSitio } from "../_componentes/EstructuraSitio";
import { VistaNotas } from "./VistaNotas";

type Params = Promise<Record<string, string | string[] | undefined>>;

const DESCRIPCION =
  "Guías y novedades para quien vive, trabaja o se muda a la cuenca de Vaca Muerta. Cuando una nota se basa en otro medio, lo citamos.";

/** Con sección o página: noindex, follow y canonical al listado sin filtros (como Empleos). */
export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const f = leerFiltrosNotas(await searchParams);
  const url = `${origenSitio()}${RUTA_NOTAS}`;
  return {
    title: "Notas",
    description: DESCRIPCION,
    alternates: { canonical: url },
    robots: f.seccion || f.pagina > 1 ? { index: false, follow: true } : undefined,
    openGraph: { title: "Notas", description: DESCRIPCION, url, type: "website" },
  };
}

/** Listado público de notas (docs/design/vacamuerta-diseno/pantallas/Notas.dc.html). Solo lectura. */
export default async function Notas({ searchParams }: { searchParams: Params }) {
  const f = leerFiltrosNotas(await searchParams);
  const r = await leerNotas(f);
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const notas = (r?.notas ?? []).map((n, i) => tarjetaNota(n, i, supabaseUrl));
  const texto = !r
    ? "No pudimos cargar las notas. Probá de nuevo en unos minutos."
    : r.total === 0
      ? f.seccion
        ? "Todavía no hay notas de esta sección."
        : "Todavía no hay notas publicadas."
      : textoMostrandoNotas(notas.length, r.total);
  const siguiente = r?.hayMas && f.pagina < MAX_PAGINA_NOTAS ? escribirFiltrosNotas({ ...f, pagina: f.pagina + 1 }) : null;
  return (
    <EstructuraSitio pantalla="notas">
      <VistaNotas
        seccion={f.seccion}
        hrefSeccion={(slug) => `${RUTA_NOTAS}${escribirFiltrosNotas({ seccion: slug, pagina: 1 })}`}
        notas={notas}
        texto={texto}
        siguiente={siguiente}
      />
    </EstructuraSitio>
  );
}
