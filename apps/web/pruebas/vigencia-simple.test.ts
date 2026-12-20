import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { msg, msgCon } from "@vm/validacion";

/*
 * T109 · El Simple dura los días de BackOffice › Configuración: ninguna pantalla del anunciante
 * dice «no vence», los días salen de la base (nada fijo) y «Renovar» aparece solo cuando la regla
 * lo permite.
 */

vi.mock("server-only", () => ({}));
vi.mock("../app/cuenta/(panel)/avisos/acciones", () => ({ cambiarEstadoAviso: vi.fn() }));
vi.mock("../app/cuenta/(panel)/publicar/acciones", () => ({ guardarTipo: vi.fn(), publicar: vi.fn() }));

const { VistaMisAvisos } = await import("../app/cuenta/_vistas/VistaMisAvisos");
const { VistaPublicarTipo } = await import("../app/cuenta/_vistas/VistaPublicarTipo");
const { VistaAvisoPublicado } = await import("../app/cuenta/_vistas/VistaAvisoPublicado");
const { diasDelSimple } = await import("../lib/avisos/catalogo");

const BARRA = { nombreCompleto: "Mariela Gómez", iniciales: "MG" };

const AVISO = {
  id: 7,
  codigo: "VM-0007",
  titulo: "Chofer con carnet",
  categoria: "Empleos",
  lugar: "Añelo (NQ)",
  estado: "activa",
  pausadaPor: null,
  tipo: "simple",
  diasDestaque: null,
  publicado: "20/06/2026",
  guardado: "20/06/2026",
  eliminado: "",
  editar: "/cuenta/publicar/7",
  acciones: ["pausar", "eliminar"],
  venceEl: "17/12/2026",
  renovable: false,
} as const;

const misAvisos = (avisos: unknown[] | null, diasSimple = 120) =>
  renderToStaticMarkup(
    createElement(VistaMisAvisos, { barra: BARRA, avisos: avisos as never, diasSimple, inicial: { abrir: 7 } }),
  );

describe("Mis avisos (T109)", () => {
  it("el Simple muestra su vencimiento, no «no vence»", () => {
    const h = misAvisos([AVISO]);
    expect(h).toContain(msgCon("simpleChipVence", { fecha: "17/12/2026" }));
    expect(h).not.toMatch(/no vence/i);
  });

  it("«Renovar» aparece solo si el servidor lo habilitó", () => {
    expect(misAvisos([AVISO])).not.toContain(`>${msg("avisoRenovar")}</button>`);
    expect(misAvisos([{ ...AVISO, renovable: true }])).toContain(`>${msg("avisoRenovar")}</button>`);
  });

  it("vacío: dice cuántos días dura el Simple (de la configuración)", () => {
    const h = misAvisos([], 45);
    expect(h).toContain(msgCon("simpleMisAvisosVacio", { n: 45 }));
  });
});

describe("Publicar (T109)", () => {
  it("Tipo de aviso: el Simple dura los días configurados", () => {
    const h = renderToStaticMarkup(
      createElement(VistaPublicarTipo, {
        barra: BARRA,
        avisoId: 7,
        inicial: "simple",
        diasSimple: 90,
        tipos: [
          { codigo: "simple", nombre: "Simple", precio: "Gratis", dias: null },
          { codigo: "destacado", nombre: "Destacado", precio: "$ 18.000", dias: 30 },
        ],
        aviso: { titulo: "Chofer", donde: "Añelo", linea: "", salario: "", confidencial: false, iniciales: "CH" },
      }),
    );
    expect(h).toContain(msgCon("simpleGratisPorDias", { n: 90 }));
    expect(h).toContain(msgCon("simpleCaracteristica", { n: 90 }));
    expect(h).toContain(msgCon("simpleTipoGratis", { n: 90 }));
    expect(h).not.toMatch(/no vence|sin vencimiento/i);
  });

  it("Aviso publicado: dice los días, con y sin destaque elegido", () => {
    for (const elegido of [null, "Destacado"]) {
      const h = renderToStaticMarkup(
        createElement(VistaAvisoPublicado, {
          barra: BARRA,
          aviso: { titulo: "Chofer", codigo: "VM-0007", donde: "Empleos", iniciales: "CH" },
          elegido,
          diasSimple: 200,
          precios: { destacado: "$ 18.000", premium: "$ 45.000", dias: 30 },
        }),
      );
      expect(h).toContain("200 días");
      expect(h).not.toMatch(/no vence/i);
    }
  });

  it("diasDelSimple lee el tipo sin pago del catálogo y, sin catálogo, usa 180", () => {
    expect(
      diasDelSimple({
        tipos: [
          { id: 1, codigo: "simple", nombre: "Simple", precio: 0, duracionDias: 75 },
          { id: 2, codigo: "destacado", nombre: "Destacado", precio: 18000, duracionDias: 30 },
        ],
      }),
    ).toBe(75);
    expect(diasDelSimple(null)).toBe(180);
  });
});
