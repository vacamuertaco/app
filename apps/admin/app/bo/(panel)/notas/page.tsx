import type { Metadata } from "next";
import { diaEnArgentina, esFutura, fechaCorta } from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { leerCursor, listarNotas, listarTemas, type FiltrosNotas } from "@/lib/notas/datos";
import { ListadoNotas } from "@/app/_vistas/notas/ListadoNotas";
import type { FilaVista } from "@/app/_vistas/notas/VistaNotas";

export const metadata: Metadata = { title: "Notas" };

type Parametros = Record<string, string | string[] | undefined>;

const uno = (v: string | string[] | undefined): string => (typeof v === "string" ? v : "");

function hrefPagina(f: { estado: string; tema: string; q: string }, clave: "despues" | "antes", cursor: string): string {
  const p = new URLSearchParams();
  if (f.estado) p.set("estado", f.estado);
  if (f.tema) p.set("tema", f.tema);
  if (f.q) p.set("q", f.q);
  p.set(clave, cursor);
  return `/bo/notas?${p.toString()}`;
}

/** Listado de notas (BONotas). Filtros y paginación en la URL: todo se resuelve en el servidor. */
export default async function PaginaNotas({ searchParams }: { searchParams: Promise<Parametros> }) {
  const { usuario } = await exigirBackoffice();
  const sp = await searchParams;
  const temas = await listarTemas();

  const estadoCrudo = uno(sp.estado);
  const temaCrudo = uno(sp.tema);
  const filtros = {
    estado: estadoCrudo === "publicada" || estadoCrudo === "borrador" ? estadoCrudo : "",
    tema: temas.some((t) => t.slug === temaCrudo) ? temaCrudo : "",
    q: uno(sp.q).trim().slice(0, 120),
  };
  const despues = uno(sp.despues);
  const antes = uno(sp.antes);
  const consulta: FiltrosNotas = {
    ...filtros,
    estado: filtros.estado as FiltrosNotas["estado"],
    despues: leerCursor(despues) ? despues : "",
    antes: leerCursor(antes) ? antes : "",
  };

  const pagina = await listarNotas(usuario.id, consulta, temas);
  const etiqueta = new Map(temas.map((t) => [t.slug, t.etiqueta]));
  const filas: FilaVista[] = pagina.filas.map((f) => ({
    id: f.id,
    titulo: f.titulo,
    tema: etiqueta.get(f.tema) ?? "",
    estado: f.estado,
    destacada: f.destacada,
    orden: f.orden,
    fecha: fechaCorta(diaEnArgentina(f.publicadaEn ?? f.creadoEn)),
    programada: f.estado === "publicada" && esFutura(f.publicadaEn),
    fuente: f.fuente,
  }));

  return (
    <ListadoNotas
      filas={filas}
      total={pagina.total}
      antes={pagina.antes}
      filtros={filtros}
      temas={temas.map((t) => ({ slug: t.slug, etiqueta: t.etiqueta }))}
      hrefAnterior={pagina.anterior ? hrefPagina(filtros, "antes", pagina.anterior) : null}
      hrefSiguiente={pagina.siguiente ? hrefPagina(filtros, "despues", pagina.siguiente) : null}
    />
  );
}
