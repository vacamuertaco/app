import type { Metadata } from "next";
import { RUTAS_SITIO } from "@vm/ui/diseno";
import { origenSitio } from "@/lib/cuenta/origen";
import { leerCatalogoPublico, leerListadoEmpleos } from "@/lib/listados/datos";
import { escribirFiltros, esVariante, leerFiltros, MAX_PAGINA, POR_PAGINA } from "@/lib/listados/filtros";
import { RUTA_EMPLEOS } from "@/lib/listados/rutas";
import { chipsFiltros, gruposFiltros, tarjetaEmpleo, textoMostrando } from "@/lib/listados/vista";
import { EstructuraSitio, usuarioSitio } from "../../_componentes/EstructuraSitio";
import { VistaEmpleos } from "./VistaEmpleos";

type Params = Promise<Record<string, string | string[] | undefined>>;

const DESCRIPCION = "Buscá empleo en Añelo, Neuquén y toda la cuenca de Vaca Muerta. Avisos de empresas y particulares de la zona.";

/**
 * Las combinaciones de filtros, búsqueda, orden o página no se indexan (noindex, follow) y su
 * canonical es el listado sin filtros: una sola URL indexable para el listado (las páginas por
 * rubro y localidad son T53, fuera de esta fase).
 */
export async function generateMetadata({ searchParams }: { searchParams: Params }): Promise<Metadata> {
  const f = leerFiltros(await searchParams);
  return {
    title: "Empleos en Vaca Muerta",
    description: DESCRIPCION,
    alternates: { canonical: `${origenSitio()}${RUTA_EMPLEOS}` },
    robots: esVariante(f) ? { index: false, follow: true } : undefined,
    openGraph: { title: "Empleos en Vaca Muerta", description: DESCRIPCION, url: `${origenSitio()}${RUTA_EMPLEOS}`, type: "website" },
  };
}

/** Listado de Empleos (docs/design/vacamuerta-diseno/pantallas/Empleos.dc.html, T49). */
export default async function Empleos({ searchParams }: { searchParams: Params }) {
  const f = leerFiltros(await searchParams);
  const [catalogo, resultado, usuario] = await Promise.all([leerCatalogoPublico(), leerListadoEmpleos(f), usuarioSitio()]);
  const hrefPublicar = usuario ? "/cuenta/publicar" : RUTAS_SITIO.crearCuenta;

  const provincias = (catalogo?.provincias ?? []).map((p) => ({
    nombre: p.nombre,
    localidades: p.localidades.map((l) => ({ slug: l.slug, etiqueta: l.etiqueta })),
  }));

  if (!catalogo || !resultado) {
    return (
      <EstructuraSitio pantalla="empleos" actual="empleos">
        <VistaEmpleos
          filtros={f}
          provincias={provincias}
          grupos={[]}
          chips={[]}
          total={0}
          mostrando=""
          tarjetas={[]}
          siguiente={null}
          estado="error"
          hrefPublicar={hrefPublicar}
        />
      </EstructuraSitio>
    );
  }

  const ahora = new Date();
  const grupos = gruposFiltros(f, resultado.facetas, catalogo);
  const tarjetas = resultado.filas.map((fila) => tarjetaEmpleo(fila, catalogo, ahora));
  const siguiente =
    resultado.hayMas && f.pagina < MAX_PAGINA ? escribirFiltros({ ...f, pagina: f.pagina + 1 }, { conPagina: true }) : null;
  return (
    <EstructuraSitio pantalla="empleos" actual="empleos">
      <VistaEmpleos
        filtros={f}
        provincias={provincias}
        grupos={grupos}
        chips={chipsFiltros(f, grupos)}
        total={resultado.total}
        mostrando={textoMostrando(Math.min(tarjetas.length, f.pagina * POR_PAGINA), resultado.filas, ahora)}
        tarjetas={tarjetas}
        siguiente={siguiente}
        estado={tarjetas.length ? "lista" : "vacio"}
        hrefPublicar={hrefPublicar}
      />
    </EstructuraSitio>
  );
}
