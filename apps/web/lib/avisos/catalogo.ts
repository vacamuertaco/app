import "server-only";
import type { ClienteDb } from "@vm/db";
import { DEFINICION_EMPLEOS, VIGENCIA_SIMPLE } from "@vm/validacion";

/**
 * Catálogo que necesitan las pantallas de publicación de Empleos, leído de la base con el cliente
 * del usuario (las tablas de catálogo son de lectura pública por RLS). Es la fuente de verdad de
 * rubros (DA-06), listas (`lista_item`), localidades y tipos de aviso con su precio y duración.
 */

export interface Opcion {
  clave: string;
  etiqueta: string;
}

export interface Rubro {
  id: number;
  slug: string;
  nombre: string;
}

export interface ProvinciaConLocalidades {
  id: number;
  nombre: string;
  /** Sufijo del diseño: «Añelo (NQ)». */
  sigla: string;
  localidades: { id: number; nombre: string }[];
}

export interface TipoAviso {
  id: number;
  codigo: string;
  nombre: string;
  precio: number;
  /** Días de vigencia: del destaque, o del Simple (T109, `configuracion.simple_duracion_dias`). */
  duracionDias: number | null;
}

export interface CatalogoEmpleos {
  seccionId: number;
  rubros: Rubro[];
  listas: Record<string, Opcion[]>;
  provincias: ProvinciaConLocalidades[];
  tipos: TipoAviso[];
}

/** Siglas de provincia que usa el diseño junto a cada localidad. */
const SIGLAS: Record<string, string> = { neuquen: "NQ", "rio-negro": "RN", mendoza: "MZ", "la-pampa": "LP" };

const LISTAS = DEFINICION_EMPLEOS.atributos.flatMap((a) => ("lista" in a ? [a.lista] : []));

export async function leerCatalogoEmpleos(db: ClienteDb): Promise<CatalogoEmpleos | null> {
  const { data: seccion } = await db.from("seccion").select("id").eq("slug", DEFINICION_EMPLEOS.seccion).maybeSingle();
  if (!seccion) return null;

  const [rubros, items, provincias, localidades, tipos, conf] = await Promise.all([
    db.from("categoria").select("id, slug, nombre").eq("seccion_id", seccion.id).eq("activo", true).order("orden"),
    db.from("lista_item").select("lista, clave, etiqueta").in("lista", LISTAS).eq("activo", true).order("orden"),
    db.from("provincia").select("id, slug, nombre").order("id"),
    db.from("localidad").select("id, nombre, provincia_id").eq("activo", true).order("orden").order("nombre"),
    db.from("tipo_aviso").select("id, codigo, nombre, precio_ars, duracion_config").eq("activo", true).order("orden"),
    db.from("configuracion").select("simple_duracion_dias, destacado_duracion_dias, premium_duracion_dias").maybeSingle(),
  ]);
  if (rubros.error || items.error || provincias.error || localidades.error || tipos.error) return null;

  const listas: Record<string, Opcion[]> = {};
  for (const l of LISTAS) listas[l] = [];
  for (const i of items.data) (listas[i.lista] ??= []).push({ clave: i.clave, etiqueta: i.etiqueta });

  const duracion = (clave: string | null): number | null => {
    if (!clave || !conf.data) return null;
    const v = (conf.data as Record<string, number | null>)[clave];
    return typeof v === "number" ? v : null;
  };

  return {
    seccionId: seccion.id,
    rubros: rubros.data,
    listas,
    provincias: agruparLocalidades(provincias.data, localidades.data),
    tipos: tipos.data.map((t) => ({
      id: t.id,
      codigo: t.codigo,
      nombre: t.nombre,
      precio: t.precio_ars,
      duracionDias: duracion(t.duracion_config),
    })),
  };
}

/**
 * Días que dura el aviso sin pago (Simple), leídos de `configuracion` con el catálogo: lo cambia
 * el SuperAdmin en BackOffice › Configuración. Sin catálogo, el valor por defecto (solo texto: la
 * fecha real la calcula la base).
 */
export function diasDelSimple(c: Pick<CatalogoEmpleos, "tipos"> | null): number {
  return c?.tipos.find((t) => t.precio === 0)?.duracionDias ?? VIGENCIA_SIMPLE.porDefecto;
}

/** Provincias con sus localidades activas (selector «Localidad» con grupos y sigla). */
export async function leerProvincias(db: ClienteDb): Promise<ProvinciaConLocalidades[] | null> {
  const [provincias, localidades] = await Promise.all([
    db.from("provincia").select("id, slug, nombre").order("id"),
    db.from("localidad").select("id, nombre, provincia_id").eq("activo", true).order("orden").order("nombre"),
  ]);
  if (provincias.error || localidades.error) return null;
  return agruparLocalidades(provincias.data, localidades.data);
}

function agruparLocalidades(
  provincias: { id: number; slug: string; nombre: string }[],
  localidades: { id: number; nombre: string; provincia_id: number }[],
): ProvinciaConLocalidades[] {
  return provincias
    .map((p) => ({
      id: p.id,
      nombre: p.nombre,
      sigla: SIGLAS[p.slug] ?? p.nombre.slice(0, 2).toUpperCase(),
      localidades: localidades.filter((l) => l.provincia_id === p.id).map((l) => ({ id: l.id, nombre: l.nombre })),
    }))
    .filter((p) => p.localidades.length > 0);
}

/** Claves vigentes por lista, para `validarAviso`. */
export function clavesDeListas(c: CatalogoEmpleos): Record<string, string[]> {
  return Object.fromEntries(Object.entries(c.listas).map(([k, v]) => [k, v.map((o) => o.clave)]));
}
