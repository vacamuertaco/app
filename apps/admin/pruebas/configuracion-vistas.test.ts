import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

vi.mock("next/navigation", () => ({
  usePathname: () => "/bo/configuracion",
  useRouter: () => ({ push: () => undefined, replace: () => undefined, refresh: () => undefined }),
}));

const { VistaConfiguracion } = await import("../app/_vistas/configuracion/VistaConfiguracion");
const { EsqueletoConfiguracion } = await import("../app/_vistas/configuracion/EstadoCargando");

const acciones = { vistaPrevia: vi.fn(), guardar: vi.fn() };
const base = {
  acciones,
  dias: 180,
  simplesVigentes: 42,
  ultimoCambio: null as null | { fecha: string; por: string; antes: number | null; despues: number | null },
};
const html = (p: Partial<typeof base> = {}) => renderToStaticMarkup(createElement(VistaConfiguracion, { ...base, ...p }));

describe("BOConfiguracion · con datos", () => {
  const h = html();
  it("título, bajada y la tarjeta «Duración de los avisos» con el Simple obligatorio", () => {
    expect(h).toContain(">Configuración</h1>");
    expect(h).toContain("Parámetros del sitio. Los cambios se aplican al instante, sin tareas manuales.");
    expect(h).toContain('<h2 id="h-dur"');
    expect(h).toContain(">Duración de los avisos</h2>");
    expect(h).toContain("Duración del aviso Simple");
    expect(h).toContain('<span class="req" aria-hidden="true">*</span>');
    expect(h).toContain('<span class="sr"> (obligatorio)</span>');
    expect(h).not.toContain("(opcional)");
  });
  it("el campo trae el valor guardado, está etiquetado y describe su ayuda", () => {
    expect(h).toMatch(/<input id="cf-simple"[^>]*value="180"/);
    expect(h).toContain('for="cf-simple"');
    expect(h).toContain('inputMode="numeric"');
    expect(h).toContain('aria-describedby="h-simple i-simple e-simple"');
    expect(h).toContain('aria-invalid="false"');
    expect(h).toContain("Valor por defecto: 180 días.");
    expect(h).toContain("Hoy hay 42 avisos Simple publicados que siguen esta duración.");
    expect(h).toContain(msg("configSinCambios"));
  });
  it("trae Guardar y Descartar (apagado mientras no haya cambios) y no hay modales", () => {
    expect(h).toContain(">Guardar cambios</button>");
    expect(h).toMatch(/<button type="button" disabled=""[^>]*>Descartar cambios<\/button>/);
    expect(h).not.toContain('role="dialog"');
    expect(h).not.toContain("aria-modal");
    expect(h).not.toContain('role="alert"');
  });
  it("muestra el último cambio auditado (quién, cuándo, antes y después)", () => {
    const c = html({ dias: 150, ultimoCambio: { fecha: "14/12/2026", por: "ana@ejemplo.test", antes: 180, despues: 150 } });
    expect(c).toContain("Último cambio: 14/12/2026, de 180 a 150 días, por ana@ejemplo.test.");
  });
  it("singular: «1 aviso Simple publicado»", () => {
    expect(html({ simplesVigentes: 1 })).toContain("Hoy hay 1 aviso Simple publicado que sigue esta duración.");
  });
  it("no deja datos de ejemplo del diseño (franja ni cifras inventadas)", () => {
    expect(h).not.toMatch(/Datos de ejemplo|Moderación automática|Publicidad|Reportes para pausar/);
  });
});

describe("BOConfiguracion · cargando", () => {
  it("esqueleto accesible con aria-busy y «Cargando…»", () => {
    const h = renderToStaticMarkup(createElement(EsqueletoConfiguracion));
    expect(h).toContain('aria-busy="true"');
    expect(h).toContain('role="status"');
    expect(h).toContain("Cargando…");
    expect((h.match(/class="sk"/g) ?? []).length).toBe(6);
  });
});

describe("texto de los mensajes de T109", () => {
  it("los textos nuevos están marcados «Propio» y el recalculo se explica", () => {
    expect(msg("configGuardado")).toContain("recalcularon");
    expect(msg("configConfirmarCambio")).toContain("{nuevo}");
  });
});
