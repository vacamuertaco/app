import { describe, expect, it } from "vitest";
import { avisosDestacados, contarAvisosActivos, notasRecientes, textoAvisosActivos } from "../catalogo";

describe("catálogo de la home (antes de la tabla de avisos)", () => {
  it("cuenta 0 avisos activos en cada categoría, sin inventar números", async () => {
    expect(await contarAvisosActivos()).toEqual({ empleos: 0, inmuebles: 0, vehiculos: 0, servicios: 0 });
  });
  it("no hay destacados ni notas", async () => {
    expect(await avisosDestacados("empleos")).toEqual([]);
    expect(await notasRecientes()).toEqual([]);
  });
  it("arma el texto del conteo como el diseño", () => {
    expect(textoAvisosActivos(0)).toBe("0 avisos activos");
    expect(textoAvisosActivos(1)).toBe("1 aviso activo");
    expect(textoAvisosActivos(1280)).toBe("1.280 avisos activos");
  });
});
