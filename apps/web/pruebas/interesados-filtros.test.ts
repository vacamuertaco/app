import { describe, expect, it } from "vitest";
import {
  codificarCursor,
  consultaInteresados,
  contarInteresados,
  decodificarCursor,
  enteroPositivo,
  fechaInteresado,
  hayFiltros,
  hrefInteresados,
  inicialesDe,
  leerFiltros,
  limpiarBusqueda,
} from "../lib/contactos/interesados-filtros";

/* T63 · Lo puro de la bandeja de Interesados: filtros desde la URL, cursor, enlaces y fechas. */

describe("filtros desde la URL", () => {
  it("lee categoría, aviso, estado y búsqueda válidos", () => {
    expect(leerFiltros({ categoria: "empleos", aviso: "42", estado: "respondido", q: "  María   Pérez " })).toEqual({
      categoria: "empleos",
      aviso: 42,
      estado: "respondido",
      q: "María Pérez",
    });
  });

  it("ignora lo inválido en lugar de fallar o dejarlo pasar", () => {
    const f = leerFiltros({ categoria: "../etc;DROP", aviso: "-3", estado: "borrado", q: "" });
    expect(f).toEqual({ categoria: undefined, aviso: undefined, estado: undefined, q: undefined });
    expect(hayFiltros(f)).toBe(false);
    expect(leerFiltros({ aviso: ["1", "2"], estado: ["nuevo"] })).toEqual({
      categoria: undefined,
      aviso: undefined,
      estado: undefined,
      q: undefined,
    });
  });

  it("enteroPositivo: solo enteros seguros y positivos", () => {
    expect(enteroPositivo("7")).toBe(7);
    for (const v of ["0", "-1", "1.5", "1e3", "abc", "", undefined, "9".repeat(20), " 7", "7 "]) {
      expect(enteroPositivo(v)).toBeUndefined();
    }
  });

  it("la búsqueda se corta, sin caracteres de control ni espacios de más", () => {
    expect(limpiarBusqueda("a\u0000b\r\nc")).toBe("a b c");
    expect(limpiarBusqueda("x".repeat(500))).toHaveLength(80);
    expect(limpiarBusqueda("   ")).toBeUndefined();
  });
});

describe("cursor de paginación", () => {
  const C = { creado: "2026-12-10T10:00:00.123456+00:00", id: 321 };

  it("ida y vuelta conserva los microsegundos y el id", () => {
    expect(decodificarCursor(codificarCursor(C))).toEqual(C);
  });

  it("un cursor inventado, cortado o con otra forma es «sin cursor»", () => {
    const malos = [
      undefined,
      "",
      "no es base64!",
      "a".repeat(200),
      Buffer.from("hola").toString("base64url"),
      Buffer.from("2026-12-10T10:00:00Z|abc").toString("base64url"),
      Buffer.from("2026-12-10T10:00:00Z|0").toString("base64url"),
      Buffer.from("fecha-mala|5").toString("base64url"),
      Buffer.from("2026-12-10T10:00:00Z|5|extra").toString("base64url"),
      Buffer.from("2026-12-10T10:00:00Z'; drop table contacto;--|5").toString("base64url"),
      ["a", "b"],
    ];
    for (const m of malos) expect(decodificarCursor(m as string | undefined)).toBeUndefined();
  });
});

describe("enlaces", () => {
  it("la consulta sale en orden fijo y sin vacíos", () => {
    expect(consultaInteresados({})).toBe("");
    expect(hrefInteresados({})).toBe("/cuenta/interesados");
    expect(hrefInteresados({ q: "a b", estado: "nuevo", aviso: 3, categoria: "empleos" }, { ver: 9 })).toBe(
      "/cuenta/interesados?categoria=empleos&aviso=3&estado=nuevo&q=a+b&ver=9",
    );
  });
});

describe("presentación", () => {
  it("iniciales de las dos primeras palabras, en mayúscula", () => {
    expect(inicialesDe("Lucas Ferreyra")).toBe("LF");
    expect(inicialesDe("  ana   maría   pérez ")).toBe("AM");
    expect(inicialesDe("Compras · Servicios del Norte")).toBe("C·");
    expect(inicialesDe("Ñandú")).toBe("Ñ");
    expect(inicialesDe("   ")).toBe("?");
  });

  it("fecha como en el diseño, en hora argentina (el servidor corre en UTC)", () => {
    // 27/12/2026 13:00 UTC = 10:00 en Argentina.
    const ahora = new Date("2026-12-27T13:00:00Z");
    expect(fechaInteresado("2026-12-27T13:42:00Z", ahora)).toBe("Hoy, 10:42");
    expect(fechaInteresado("2026-12-26T19:30:00Z", ahora)).toBe("Ayer, 16:30");
    expect(fechaInteresado("2026-12-02T15:00:00Z", ahora)).toBe("02/12/2026");
    // 02:30 UTC del 27 todavía es el 26 a las 23:30 en Argentina: «Ayer».
    expect(fechaInteresado("2026-12-27T02:30:00Z", ahora)).toBe("Ayer, 23:30");
    expect(fechaInteresado("no es fecha", ahora)).toBe("");
  });

  it("el contador de interesados", () => {
    expect(contarInteresados(1)).toBe("1 interesado");
    expect(contarInteresados(0)).toBe("0 interesados");
    expect(contarInteresados(1234)).toBe("1.234 interesados");
  });
});
