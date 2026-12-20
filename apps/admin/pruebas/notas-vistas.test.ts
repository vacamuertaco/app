import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  usePathname: () => "/bo/notas/12",
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
}));

const { ShellBo } = await import("../app/_vistas/ShellBo");
const { VistaNotas } = await import("../app/_vistas/notas/VistaNotas");

const acciones = { publicar: vi.fn(), despublicar: vi.fn(), eliminar: vi.fn() };
const lista = {
  acciones,
  filas: [
    { id: 1, titulo: "Cuánto cobra un operario petrolero en 2026", tema: "Empleo", estado: "publicada" as const, destacada: true, orden: 1, fecha: "01/12/2026", programada: false, fuente: "Sindicato" },
    { id: 2, titulo: "Guía para proveedores nuevos", tema: "Servicios", estado: "borrador" as const, destacada: false, orden: null, fecha: "04/12/2026", programada: false, fuente: null },
  ],
  total: 2,
  antes: 0,
  filtros: { estado: "", tema: "", q: "" },
  temas: [{ slug: "empleos", etiqueta: "Empleo" }],
  hrefAnterior: null,
  hrefSiguiente: null,
};
const html = (p: Partial<typeof lista> = {}) => renderToStaticMarkup(createElement(VistaNotas, { ...lista, ...p }));

describe("ShellBo", () => {
  const h = renderToStaticMarkup(createElement(ShellBo as unknown as (p: Record<string, unknown>) => React.ReactElement, { email: "ana@ejemplo.test", rolEtiqueta: "SuperAdmin" }, createElement("p", null, "contenido")));
  it("muestra solo lo que existe: Notas, Configuración y Cerrar sesión, sin contadores ni enlaces rotos", () => {
    const enlaces = [...h.matchAll(/<a [^>]*href="([^"]+)"/g)].map((m) => m[1]);
    expect(enlaces).toContain("/bo/notas");
    for (const e of enlaces) expect(["/bo", "/bo/notas", "/bo/configuracion", "/bo/contrasena"]).toContain(e);
    expect(h).toContain("Contenido");
    expect(h).toContain(">Notas<");
    expect(enlaces).toContain("/bo/configuracion");
    expect(h).toContain("Sistema");
    expect(h).toContain(">Configuración<");
    expect(h).toContain("Cerrar sesión");
    expect(h).toContain('action="/auth/salir"');
    expect(h).not.toMatch(/Avisos|Usuarios|Pagos|Reportes|Moderación|<span[^>]*class="[^"]*count/i);
    expect(h).toContain("ana@ejemplo.test");
    expect(h).toContain("SuperAdmin");
  });
  it("marca la sección actual para lectores de pantalla", () => {
    expect(h).toMatch(/<a [^>]*href="\/bo\/notas"[^>]*aria-current="page"|<a [^>]*aria-current="page"[^>]*href="\/bo\/notas"/);
  });
});

describe("VistaNotas", () => {
  it("con datos: título, filtros, columnas, estados y acciones por fila", () => {
    const h = html();
    expect(h).toContain(">Notas</h1>");
    expect(h).toContain("Artículos de la sección Notas. Las destacadas se muestran en la Home por orden.");
    expect(h).toContain("Nueva nota");
    expect(h).toContain("2 notas");
    for (const c of ["Nota", "Tema", "Estado", "Destacada", "Fecha", "Fuente", "Acciones"]) expect(h).toContain(`>${c}</th>`);
    expect(h).toContain("Sí · orden 1");
    expect(h).toContain("Falta la fuente");
    expect(h).toContain("Obligatoria para publicar");
    expect(h).toContain(">Despublicar<");
    expect(h).toContain(">Publicar<");
    expect(h).toContain(">Eliminar<");
    expect(h).toContain("Mostrando 1–2 de 2");
  });
  it("vacío (sin notas) y sin resultados (con filtros) usan textos distintos", () => {
    const vacio = html({ filas: [], total: 0 });
    expect(vacio).toContain("Todavía no hay notas");
    expect(vacio).toContain("Escribí la primera: aparecen en la sección Notas del sitio.");
    const sin = html({ filas: [], total: 0, filtros: { estado: "borrador", tema: "", q: "zzz" } });
    expect(sin).not.toContain("Todavía no hay notas");
    expect(sin).toMatch(/No encontramos|Sin resultados|resultados/i);
  });
  it("una programada avisa que se publica sola y sigue siendo publicada", () => {
    const h = html({ filas: [{ ...lista.filas[0]!, programada: true }] });
    expect(h).toContain("Se publica sola");
    expect(h).toContain(">Publicada<");
  });
});
