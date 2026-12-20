import type { Metadata } from "next";
import { diasDelSimple, leerCatalogoEmpleos } from "@/lib/avisos/catalogo";
import { idDeRuta } from "@/lib/avisos/propios";
import { precioTexto, duracionTexto } from "@/lib/avisos/textos";
import { contextoPanel } from "../../_lib/panel";
import { VistaPublicar } from "../../_vistas/VistaPublicar";

export const metadata: Metadata = { title: "Publicar un aviso" };

/** Publicar, paso 1 (Publicar.dc.html). `?aviso=` vuelve con el borrador de la pasada actual. */
export default async function Publicar({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const c = await contextoPanel("/cuenta/publicar");
  const catalogo = await leerCatalogoEmpleos(c.db);
  const mios: Record<string, number> = {};
  for (const s of c.secciones)
    mios[s.slug] = (c.avisos ?? []).filter((a) => a.seccion_id === s.id && a.estado !== "eliminada").length;
  const tipo = (codigo: string) => catalogo?.tipos.find((t) => t.codigo === codigo);
  const avisoId = idDeRuta(typeof sp.aviso === "string" ? sp.aviso : null) ?? undefined;
  const actual = avisoId ? (c.avisos ?? []).find((a) => a.id === avisoId && a.estado === "borrador") : undefined;
  return (
    <VistaPublicar
      barra={c.barra}
      rubros={catalogo?.rubros ?? []}
      mios={mios}
      precios={{ destacado: precioTexto(tipo("destacado")?.precio ?? 0), premium: precioTexto(tipo("premium")?.precio ?? 0) }}
      duraciones={{
        destacado: duracionTexto(tipo("destacado")?.duracionDias ?? null),
        premium: duracionTexto(tipo("premium")?.duracionDias ?? null),
      }}
      diasSimple={diasDelSimple(catalogo)}
      avisoId={actual?.id}
      error={typeof sp.error === "string" ? sp.error : null}
      rubroInicial={catalogo?.rubros.find((r) => r.id === actual?.categoria_id)?.slug ?? null}
    />
  );
}
