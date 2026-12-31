import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";
import type { FilaAviso } from "../app/_vistas/moderacion/VistaPublicaciones";
import type { FilaReporte } from "../app/_vistas/moderacion/VistaReportes";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  usePathname: () => "/bo/reportes",
  useRouter: () => ({ push: () => undefined, refresh: () => undefined }),
}));

const { VistaPublicaciones, accionesAviso, textoHistorial } = await import("../app/_vistas/moderacion/VistaPublicaciones");
const { VistaReportes, accionesReporte } = await import("../app/_vistas/moderacion/VistaReportes");
const { Confirmacion } = await import("../app/_vistas/moderacion/ListadoModeracion");
const { ShellBo } = await import("../app/_vistas/ShellBo");
const { urlFichaPublica, venceEn } = await import("../lib/moderacion/aviso");
const { hrefPagina, comunesDeUrl, fechaHora } = await import("../lib/moderacion/parametros");

const AVISO: FilaAviso = {
  id: 1, codigo: "VM-1048", titulo: "Supervisor de seguridad", descripcion: "Buscamos…", categoria: "Empleos", lugar: "Añelo (NQ)",
  anunciante: "Servicios Patagónicos", email: "rrhh@ejemplo.test", estado: "activa", pausadaPor: null, tipo: { codigo: "simple", nombre: "Simple" },
  vence: "Vence en 26 días", publicado: "03/12/2026", vistas: 812, interesados: 9, reportes: 2, historial: [], url: null,
};
const REPORTE: FilaReporte = {
  id: 9, codigo: "R-0418", motivo: "pide_dinero", descripcion: "Pide seña.", email: null, estado: "abierto", fecha: "05/12/2026 09:30",
  aviso: { id: 1, codigo: "VM-1048", titulo: "Supervisor de seguridad", estado: "activa" }, abiertos: 2,
};
const moderar = vi.fn(async () => ({ tipo: "ok" as const, avisoEstado: "pausada", sitio: true }));
const descartar = vi.fn(async () => ({ tipo: "ok" as const, avisoEstado: "activa", sitio: true }));
const base = { total: 1, antes: 0, hrefAnterior: null, hrefSiguiente: null };
const publicaciones = (filas: FilaAviso[], filtros = { estado: "", q: "" }) =>
  renderToStaticMarkup(createElement(VistaPublicaciones, { ...base, total: filas.length, filas, filtros, moderar, abierta: null }));
const reportes = (filas: FilaReporte[], filtros = { estado: "", motivo: "", q: "" }) =>
  renderToStaticMarkup(createElement(VistaReportes, { ...base, total: filas.length, filas, filtros, moderar, descartar }));
const etiquetas = (a: { etiqueta: string }[]) => a.map((x) => x.etiqueta);

describe("Publicaciones", () => {
  it("columnas, chips y textos del diseño", () => {
    const h = publicaciones([AVISO]);
    for (const c of ["Aviso", "Categoría", "Estado", "Tipo", "Reportes", "Publicado", "Acciones"]) expect(h).toContain(`>${c}</th>`);
    for (const t of ["Todos los avisos del sitio. Se publican al instante, sin revisión previa.", "#VM-1048 · Servicios Patagónicos", "2 reportes", "1 aviso", "Título o código"]) {
      expect(h).toContain(t);
    }
  });
  it("vacío y sin resultados", () => {
    expect(publicaciones([])).toContain("Todavía no hay publicaciones");
    expect(publicaciones([], { estado: "pausada", q: "" })).toContain("No hay resultados con estos filtros");
  });
  it("acciones según el estado: lo que pausó el anunciante no se reactiva acá", () => {
    const de = (x: Partial<FilaAviso>) => etiquetas(accionesAviso({ ...AVISO, ...x }, moderar));
    expect(de({})).toEqual(["Pausar", "Eliminar"]);
    expect(de({ estado: "pausada", pausadaPor: "moderacion" })).toEqual(["Reactivar", "Eliminar"]);
    expect(de({ estado: "vencida", pausadaPor: "moderacion" })).toEqual(["Reactivar", "Eliminar"]);
    expect(de({ estado: "pausada", pausadaPor: "anunciante" })).toEqual(["Eliminar"]);
    expect(de({ estado: "vencida" })).toEqual(["Eliminar"]);
    expect(de({ estado: "eliminada" })).toEqual([]);
  });
  it("las tres acciones piden confirmación con motivo", () => {
    const todas = [...accionesAviso(AVISO, moderar), ...accionesAviso({ ...AVISO, estado: "pausada", pausadaPor: "moderacion" }, moderar)];
    expect(todas.every((a) => a.confirmacion)).toBe(true);
    const h = renderToStaticMarkup(
      createElement(Confirmacion, { accion: todas[0]!, ocupado: false, errorServidor: msg("modMotivoDatos"), enFila: true, confirmar: () => undefined, cancelar: () => undefined }),
    );
    expect(h).toContain("Deja de verse al instante.");
    expect(h).not.toMatch(/email al anunciante|le avisamos/i);
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain(msg("modMotivoDatos"));
    expect(h).toContain("(obligatorio)");
  });
  it("historial con las decisiones de moderación", () => {
    expect(textoHistorial({ publicado: "03/12/2026", historial: [{ accion: "aviso_pausar", fecha: "05/12/2026", motivo: "Pide dinero" }, { accion: "otra", fecha: "x", motivo: null }] })).toBe(
      "Publicado al instante el 03/12/2026.\nPausado por moderación el 05/12/2026. Motivo: Pide dinero",
    );
    expect(textoHistorial({ publicado: "", historial: [] })).toBe("Guardado como borrador.");
  });
});

describe("Reportes", () => {
  it("columnas y textos, sin el límite de 3 ni la pausa automática", () => {
    const h = reportes([REPORTE]);
    for (const c of ["Reporte", "Aviso", "Motivo", "Reportes del aviso", "Fecha", "Estado"]) expect(h).toContain(`>${c}</th>`);
    expect(h).toContain("R-0418");
    expect(h).toContain("Pide dinero por adelantado");
    expect(h).not.toMatch(/de 3|Llegó al límite|automátic/i);
    expect(reportes([])).toContain("No hay reportes");
  });
  it("acciones: pausar solo si está activo; un reporte cerrado no tiene ninguna", () => {
    const de = (x: Partial<FilaReporte>) => etiquetas(accionesReporte({ ...REPORTE, ...x }, moderar, descartar));
    expect(de({})).toEqual(["Pausar aviso", "Descartar", "Eliminar aviso"]);
    expect(de({ aviso: { ...REPORTE.aviso, estado: "pausada" } })).toEqual(["Descartar", "Eliminar aviso"]);
    expect(de({ aviso: { ...REPORTE.aviso, estado: "eliminada" } })).toEqual(["Descartar"]);
    expect(de({ estado: "descartado" })).toEqual([]);
  });
  it("pausar manda el aviso y el reporte de origen", async () => {
    await accionesReporte(REPORTE, moderar, descartar)[0]!.ejecutar("Pide dinero");
    expect(moderar).toHaveBeenLastCalledWith(1, "pausar", "Pide dinero", 9);
  });
});

describe("menú", () => {
  const menu = (n: number) =>
    renderToStaticMarkup(createElement(ShellBo as unknown as (p: Record<string, unknown>) => React.ReactElement, { email: null, rolEtiqueta: "SuperAdmin", reportesAbiertos: n }));
  it("cuántos reportes esperan una decisión", () => {
    expect(menu(3)).toContain('aria-label="3 pendientes"');
    expect(menu(1)).toContain('aria-label="1 pendiente"');
    expect(menu(0)).not.toContain("pendiente");
  });
});

describe("ayudas", () => {
  it("dirección pública solo para secciones con ficha", () => {
    process.env.WEB_URL = "https://sitio.test";
    expect(urlFichaPublica("empleos", "operador-7")).toBe("https://sitio.test/empleo/ofertas/operador-7/");
    expect(urlFichaPublica("inmuebles", "depto-8")).toBeNull();
    delete process.env.WEB_URL;
    expect(urlFichaPublica("empleos", "operador-7")).toBeNull();
  });
  it("vencimiento, cursor y fecha con hora de Argentina", () => {
    const ahora = new Date("2026-12-01T12:00:00Z");
    expect(venceEn("2026-12-02T12:00:00Z", ahora)).toBe("Vence en 1 día");
    expect(venceEn("2026-12-27T12:00:00Z", ahora)).toBe("Vence en 26 días");
    expect(venceEn(null)).toBe("");
    expect(hrefPagina("/bo/reportes", { estado: "abierto", q: "" }, "despues", 40)).toBe("/bo/reportes?estado=abierto&despues=40");
    expect(comunesDeUrl({ q: "  VM-1 ", despues: "1;drop", antes: "12" })).toEqual({ q: "VM-1", despues: null, antes: 12 });
    expect(fechaHora("2026-12-05T12:30:00Z")).toBe("05/12/2026 09:30");
  });
});
