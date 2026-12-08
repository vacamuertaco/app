import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { validarAviso, type EntradaAviso } from "./aviso";
import { DEFINICION_EMPLEOS, LISTAS_EMPLEOS_SEMBRADAS, RUBROS_EMPLEOS_SEMBRADOS } from "./empleos";
import { sanearHtml } from "./html";

/**
 * La semilla de Empleos de staging (supabase/semillas/staging_empleos.sql) tiene que pasar por las
 * mismas reglas que un aviso publicado desde la app: validarAviso en modo publicar y la
 * descripción ya saneada (sanearHtml no la cambia). La base vuelve a validar al aplicarla.
 */

interface AvisoSemilla {
  titulo: string;
  rubro: string;
  localidad: string | null;
  dias: number;
  horas: number;
  empresa: string;
  confidencial: boolean;
  moneda: "ARS" | "USD";
  desde: number | null;
  hasta: number | null;
  oculto: boolean;
  pedir_cv: boolean;
  atributos: Record<string, string | number | string[]>;
  preguntas: string[];
  descripcion_html: string;
}

const raiz = join(__dirname, "../../..");
const semilla = readFileSync(join(raiz, "supabase/semillas/staging_empleos.sql"), "utf8");
const json = /\$avisos\$([\s\S]*?)\$avisos\$/.exec(semilla)?.[1];
const avisos = JSON.parse(json ?? "[]") as AvisoSemilla[];

// Localidad -> provincia, de la migración que les puso slug y coordenadas.
const geografia = readFileSync(join(raiz, "supabase/migrations/20261130185136_coordenadas_localidades.sql"), "utf8");
const provinciaDe = new Map(
  [...geografia.matchAll(/\('([a-z-]+)', '([a-z0-9-]+)', -?\d/g)].map((m) => [m[2]!, m[1]!] as const),
);

function entrada(a: AvisoSemilla): EntradaAviso {
  return {
    titulo: a.titulo,
    descripcionHtml: a.descripcion_html,
    categoriaId: String(RUBROS_EMPLEOS_SEMBRADOS.indexOf(a.rubro as (typeof RUBROS_EMPLEOS_SEMBRADOS)[number]) + 1),
    localidadId: a.localidad ? "1" : "",
    precioMoneda: a.moneda,
    precioDesde: a.desde === null ? "" : String(a.desde),
    precioHasta: a.hasta === null ? "" : String(a.hasta),
    precioOculto: a.oculto,
    nombreAnunciante: a.empresa,
    ocultarAnunciante: a.confidencial,
    contactoEmail: "postulaciones@semilla.example.com",
    recibirEmail: true,
    pedirCv: a.pedir_cv,
    conPreguntas: a.preguntas.length > 0,
    preguntas: a.preguntas,
    atributos: Object.fromEntries(
      Object.entries(a.atributos).map(([k, v]) => [k, typeof v === "number" ? String(v) : v]),
    ),
    tipoElegido: "simple",
    terminos: true,
  };
}

describe("semilla de Empleos de staging", () => {
  it("trae entre 12 y 15 avisos con títulos distintos", () => {
    expect(avisos.length).toBeGreaterThanOrEqual(12);
    expect(avisos.length).toBeLessThanOrEqual(15);
    expect(new Set(avisos.map((a) => a.titulo)).size).toBe(avisos.length);
  });

  it.each(avisos.map((a) => [a.titulo, a] as const))("«%s» pasa la validación de publicación", (_t, a) => {
    const r = validarAviso(DEFINICION_EMPLEOS, entrada(a), {
      modo: "publicar",
      listas: LISTAS_EMPLEOS_SEMBRADAS,
      categorias: RUBROS_EMPLEOS_SEMBRADOS.map((_, i) => i + 1),
      tipos: ["simple", "destacado", "premium"],
      tipoPermiteWhatsapp: false,
    });
    expect(r.ok ? null : r.errores).toBeNull();
    if (!r.ok) return;
    // Nada que el servidor normalice: lo que carga la semilla es lo mismo que guardaría la app.
    expect(r.datos.fila.titulo).toBe(a.titulo);
    expect(r.datos.fila.descripcion_html).toBe(a.descripcion_html);
    expect(sanearHtml(a.descripcion_html)).toBe(a.descripcion_html);
    expect(r.datos.fila.atributos).toEqual(a.atributos);
    expect(r.datos.preguntas).toEqual(a.preguntas);
    expect(r.datos.fila.localidad_id === null).toBe(a.localidad === null);
  });

  it("usa rubros y localidades del catálogo, de Neuquén, Río Negro y Mendoza", () => {
    expect(provinciaDe.size).toBeGreaterThan(20);
    for (const a of avisos) {
      expect(RUBROS_EMPLEOS_SEMBRADOS).toContain(a.rubro);
      if (a.localidad) expect(provinciaDe.has(a.localidad), a.localidad).toBe(true);
    }
    const provincias = new Set(avisos.flatMap((a) => (a.localidad ? [provinciaDe.get(a.localidad)] : [])));
    expect(provincias).toEqual(new Set(["neuquen", "rio-negro", "mendoza"]));
  });

  it("tiene la variedad pedida", () => {
    const recientes = avisos.filter((a) => a.dias <= 6);
    expect(recientes.length).toBeGreaterThan(0);
    expect(recientes.length).toBeLessThan(avisos.length);
    expect(avisos.every((a) => a.dias >= 0 && a.horas >= 1)).toBe(true);
    expect(new Set(avisos.map((a) => a.rubro)).size).toBeGreaterThanOrEqual(8);
    expect(avisos.some((a) => a.atributos.presencialidad === "remoto" && a.localidad === null)).toBe(true);
    expect(avisos.some((a) => a.atributos.presencialidad === "presencial")).toBe(true);
    for (const r of ["rotativo_14x14", "rotativo_7x7", "dias_fijos"]) {
      expect(avisos.some((a) => a.atributos.regimen === r)).toBe(true);
    }
    expect(new Set(avisos.map((a) => a.atributos.jornada))).toEqual(new Set(["completa", "parcial"]));
    expect(avisos.some((a) => a.desde === null && a.hasta === null)).toBe(true);
    expect(avisos.some((a) => a.desde !== null && !a.oculto)).toBe(true);
    expect(avisos.some((a) => a.confidencial)).toBe(true);
    expect(avisos.some((a) => a.preguntas.length > 0)).toBe(true);
  });

  it("no trae contactos reales", () => {
    expect(semilla).not.toMatch(/@(?!semilla\.example\.com)[\w.-]+\.\w+/);
    // Sin teléfonos: ninguna tira de 8 o más dígitos (con espacios o guiones) fuera del id de la cuenta.
    const sinUuid = semilla.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/g, "");
    expect(sinUuid.replace(/[\s-]/g, "")).not.toMatch(/\d{8,}/);
  });
});
