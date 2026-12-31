import type { Metadata } from "next";
import { accionesDisponibles, renovacionDisponible, type OrigenPausa } from "@vm/reglas";
import { VIGENCIA_SIMPLE } from "@vm/validacion";
import { fechaCorta } from "@/lib/avisos/formulario";
import { idDeRuta } from "@/lib/avisos/propios";
import { leerDiasSimple } from "@/lib/avisos/vigencia";
import { contextoPanel } from "../../_lib/panel";
import { VistaMisAvisos, type AvisoLista } from "../../_vistas/VistaMisAvisos";

export const metadata: Metadata = { title: "Mis avisos" };

/** Mis avisos (MisAvisos.dc.html): solo los avisos del usuario (RLS + filtro por anunciante). */
export default async function MisAvisos({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const c = await contextoPanel("/cuenta/avisos");
  const avisos = c.avisos;

  const diasSimple = await leerDiasSimple();
  let lista: AvisoLista[] | null = null;
  if (avisos) {
    const ids = [...new Set(avisos.map((a) => a.localidad_id).filter((x): x is number => x !== null))];
    const [loc, prov, tipos] = await Promise.all([
      ids.length ? c.db.from("localidad").select("id, nombre, provincia_id").in("id", ids) : Promise.resolve({ data: [] }),
      c.db.from("provincia").select("id, slug"),
      c.db.from("tipo_aviso").select("id, codigo, precio_ars"),
    ]);
    const siglas: Record<string, string> = { neuquen: "NQ", "rio-negro": "RN", mendoza: "MZ", "la-pampa": "LP" };
    const SIGLAS: Record<number, string> = {};
    for (const p of prov.data ?? []) SIGLAS[p.id] = siglas[p.slug] ?? "";
    const lugar = new Map((loc.data ?? []).map((l) => [l.id, `${l.nombre} (${SIGLAS[l.provincia_id] ?? ""})`]));
    const tipo = new Map((tipos.data ?? []).map((t) => [t.id, t.codigo]));
    const conPago = new Set((tipos.data ?? []).filter((t) => t.precio_ars > 0).map((t) => t.id));
    const seccion = new Map(c.secciones.map((s) => [s.id, s.nombre]));
    const ahora = instante();

    lista = avisos.map((a) => {
      const presencialidad = (a.atributos as Record<string, unknown> | null)?.presencialidad;
      const diasDestaque = a.destaque_vence_en
        ? Math.max(0, Math.ceil((new Date(a.destaque_vence_en).getTime() - ahora) / 86_400_000))
        : null;
      return {
        id: a.id,
        codigo: a.codigo ?? "",
        titulo: a.titulo ?? "",
        categoria: seccion.get(a.seccion_id) ?? "",
        lugar: presencialidad === "remoto" ? "Remoto" : a.localidad_id ? (lugar.get(a.localidad_id) ?? "") : "Sin localidad",
        estado: a.estado,
        pausadaPor: a.pausada_por,
        motivoModeracion: a.moderacion_motivo,
        tipo: tipo.get(a.tipo_aviso_id) ?? "simple",
        diasDestaque,
        publicado: fechaCorta(a.publicado_en),
        guardado: fechaCorta(a.actualizado_en),
        eliminado: fechaCorta(a.eliminado_en),
        editar: `/cuenta/publicar/${a.id}`,
        venceEl: fechaCorta(a.vence_en),
        // La base vuelve a decidirlo al renovar (trigger del aviso); esto solo muestra el botón.
        renovable: renovacionDisponible({
          estado: a.estado,
          requierePago: conPago.has(a.tipo_aviso_id),
          venceEn: a.vence_en ? new Date(a.vence_en) : null,
          ahora: new Date(ahora),
          ventanaDias: VIGENCIA_SIMPLE.avisoPrevioDias,
        }),
        acciones: accionesDisponibles(a.estado, {
          actor: "anunciante",
          requierePago: false,
          pago: null,
          pausadaPor: a.pausada_por as OrigenPausa | null,
          venceEn: a.vence_en ? new Date(a.vence_en) : null,
        }),
      };
    });
  }

  const uno = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined);
  const editado = uno(sp.hecho) === "editado";
  const abrir = idDeRuta(uno(sp.aviso)) ?? undefined;
  return (
    <VistaMisAvisos
      barra={c.barra}
      avisos={lista}
      diasSimple={diasSimple}
      inicial={{
        categoria: uno(sp.categoria),
        abrir: editado ? undefined : abrir,
        toast: editado ? "Guardamos los cambios del aviso." : undefined,
      }}
    />
  );
}

/** Milisegundos actuales (fuera del componente: es impuro a propósito, se calcula por pedido). */
function instante(): number {
  return Date.now();
}
