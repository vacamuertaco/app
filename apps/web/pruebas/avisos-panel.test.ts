import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { msg } from "@vm/validacion";
import { RegionAvisos, type AvisoDatos } from "../app/cuenta/_vistas/AvisoPanel";

/*
 * Aviso de «Mi empresa» (éxito y error tras guardar, subir, cambiar o quitar el logo y pedir la
 * verificación): regiones vivas siempre presentes, un solo aviso a la vez, sin depender del color.
 */

const html = (aviso: AvisoDatos | null) => renderToStaticMarkup(createElement(RegionAvisos, { aviso, onCerrar: () => {} }));
const aviso = (tipo: AvisoDatos["tipo"], texto: string, id = 1): AvisoDatos => ({ tipo, texto, origen: "datos", id });

/** Contenido de la región con ese rol (las dos regiones son hermanas, no se anidan). */
function region(marcado: string, rol: "status" | "alert"): string {
  const m = marcado.match(new RegExp(`<div role="${rol}">(.*?)</div></div>|<div role="${rol}"></div>`, "s"));
  expect(m, `región ${rol}`).not.toBeNull();
  return m![0];
}

describe("RegionAvisos", () => {
  it("sin aviso deja las dos regiones vivas vacías (para que el lector de pantalla las conozca antes)", () => {
    const h = html(null);
    expect(h).toContain('<div role="status"></div>');
    expect(h).toContain('<div role="alert"></div>');
    expect(h).not.toContain("data-aviso");
  });

  it("el éxito va en la región «status», con ✓, el texto y el botón para cerrar", () => {
    const h = html(aviso("exito", msg("empresaGuardada")));
    const [status, alerta] = [h.indexOf('role="status"'), h.indexOf('role="alert"')];
    const marca = h.indexOf('data-aviso="exito"');
    expect(marca).toBeGreaterThan(status);
    expect(marca).toBeLessThan(alerta);
    expect(h).toContain("✓");
    expect(h).toContain("Cambios guardados.");
    expect(h).toContain('aria-label="Cerrar aviso"');
    expect(h).not.toContain('data-aviso="error"');
  });

  it("el error va en la región «alert», con «!» (no depende solo del color) y el texto", () => {
    const h = html(aviso("error", msg("errorServidor")));
    expect(h.indexOf('data-aviso="error"')).toBeGreaterThan(h.indexOf('role="alert"'));
    expect(h).toContain(">!<");
    expect(h).toContain("No pudimos completar el pedido.");
    expect(h).not.toContain("✓");
    expect(h).not.toContain('data-aviso="exito"');
  });

  it("usa solo tokens del diseño (sin colores sueltos) y los íconos son decorativos", () => {
    for (const tipo of ["exito", "error"] as const) {
      const h = html(aviso(tipo, "Texto"));
      expect(h).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(h).toContain('aria-hidden="true"');
    }
  });

  it("el aviso flota sobre la barra de guardado y no recibe clics cuando está vacío", () => {
    const h = html(null);
    expect(h).toContain("position:absolute");
    expect(h).toContain("pointer-events:none");
  });

  it("cada aviso se monta de nuevo (key por id): un mismo texto repetido se vuelve a anunciar", () => {
    // Con ids distintos React crea nodos nuevos; el HTML es igual, la diferencia está en la key.
    const a = html(aviso("exito", "Cambios guardados.", 1));
    const b = html(aviso("exito", "Cambios guardados.", 2));
    expect(a).toBe(b);
    expect(region(a, "status")).toContain("Cambios guardados.");
  });
});
