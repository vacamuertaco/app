import { describe, expect, it } from "vitest";
import { conteoPorCategoria, textoAvisosActivos } from "../catalogo";

describe("catálogo de la home", () => {
  it("arma el conteo por categoría desde contar_avisos_publicos, sin inventar números", () => {
    expect(conteoPorCategoria([])).toEqual({ empleos: 0, inmuebles: 0, vehiculos: 0, servicios: 0 });
    expect(
      conteoPorCategoria([
        { seccion: "empleos", cantidad: "12" },
        { seccion: "vehiculos", cantidad: 3 },
        { seccion: "otra", cantidad: 9 },
        { seccion: "servicios", cantidad: "x" },
      ]),
    ).toEqual({ empleos: 12, inmuebles: 0, vehiculos: 3, servicios: 0 });
  });
  it("arma el texto del conteo como el diseño", () => {
    expect(textoAvisosActivos(0)).toBe("0 avisos activos");
    expect(textoAvisosActivos(1)).toBe("1 aviso activo");
    expect(textoAvisosActivos(1280)).toBe("1.280 avisos activos");
  });
});
