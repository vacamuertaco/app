import { describe, expect, it } from "vitest";
import {
  ayudaOrdenHome,
  camposConError,
  diaEnArgentina,
  esFutura,
  faltantesParaPublicar,
  fechaCorta,
  fechaValida,
  mensajePublicarFalta,
  movimientosHome,
  resumenErrores,
  validarNota,
  type EntradaNota,
} from "./notas";
import { archivoImagenNota, imagenPermitida } from "./imagen-url";

const SUPABASE = "https://abc.supabase.co";
const larga = "x".repeat(320);
const completa: EntradaNota = {
  titulo: "Cuánto cobra un operario petrolero en 2026",
  bajada: "Repasamos los salarios de convenio, adicionales por diagrama y viandas.",
  seccion: "empleos",
  cuerpo: larga,
  imagenUrl: "",
  imagenMeta: null,
  alt: "",
  credito: "",
  fuente: "Sindicato de Petroleros Privados",
  fuenteUrl: "https://example.com/convenio",
  estado: "publicada",
  destacada: true,
  orden: "1",
  fecha: "2026-12-01",
};

describe("validarNota (textos y reglas de BONotaEditor)", () => {
  it("una nota completa no tiene errores", () => {
    expect(validarNota(completa)).toEqual({});
  });

  it("borrador: alcanza con el título", () => {
    const vacio: EntradaNota = { ...completa, titulo: "Guía para proveedores", bajada: "", seccion: "", cuerpo: "", fuente: "", fuenteUrl: "", destacada: false, orden: "", estado: "borrador" };
    expect(validarNota(vacio)).toEqual({});
    expect(validarNota({ ...vacio, titulo: "Corto" }).titulo).toBe("El título tiene que tener entre 10 y 120 caracteres.");
  });

  it("publicar exige todo y usa los textos del diseño", () => {
    const e = validarNota({ ...completa, bajada: "Corta", seccion: "", cuerpo: "poco", fuente: " a ", fuenteUrl: "www.ejemplo", orden: "", imagenUrl: "https://x/y.webp", alt: "" });
    expect(e).toEqual({
      bajada: "La bajada tiene que tener entre 20 y 220 caracteres.",
      seccion: "Elegí un tema.",
      cuerpo: "El cuerpo tiene que tener al menos 300 caracteres.",
      alt: "Describí la imagen en al menos 10 caracteres. Es obligatorio cuando hay imagen.",
      fuente: "Indicá la fuente de la nota.",
      fuenteUrl: "El enlace tiene que empezar con https://",
      orden: "Elegí en qué lugar aparece en la Home.",
    });
    expect(resumenErrores(e)).toBe("bajada, tema, cuerpo, texto alternativo, fuente, enlace a la fuente, orden en la Home.");
  });

  it("el título se mide sin espacios en los bordes y tiene tope", () => {
    expect(validarNota({ ...completa, titulo: "   corto   " }).titulo).toBeTruthy();
    expect(validarNota({ ...completa, titulo: "x".repeat(121) }).titulo).toBe("Máximo 120 caracteres.");
    expect(validarNota({ ...completa, titulo: "x".repeat(120) }).titulo).toBeUndefined();
  });

  it("los topes de la base también se validan (borrador incluido)", () => {
    const b = { ...completa, estado: "borrador" as const };
    expect(validarNota({ ...b, bajada: "x".repeat(221) }).bajada).toBeTruthy();
    expect(validarNota({ ...b, credito: "x".repeat(121) }).credito).toBe("Máximo 120 caracteres.");
    expect(validarNota({ ...b, fuente: "x".repeat(121) }).fuente).toBe("Máximo 120 caracteres.");
    expect(validarNota({ ...b, imagenUrl: "https://x/y.webp", alt: "x".repeat(201) }).alt).toBe("Máximo 200 caracteres.");
    expect(validarNota({ ...b, cuerpo: "a ".repeat(40000) }).cuerpo).toMatch(/demasiado largo/);
  });

  it("el enlace es https con un punto y sin espacios, como el control de la base", () => {
    for (const ok of ["https://example.com", "https://example.com/a?b=1#c"]) expect(validarNota({ ...completa, fuenteUrl: ok }).fuenteUrl).toBeUndefined();
    for (const mal of ["http://example.com", "https://example", "https://a.b c", "ftp://x.y", "javascript:alert(1)"]) {
      expect(validarNota({ ...completa, fuenteUrl: mal }).fuenteUrl, mal).toBeTruthy();
    }
    expect(validarNota({ ...completa, fuenteUrl: "" }).fuenteUrl).toBeUndefined();
  });

  it("la fecha tiene que existir", () => {
    expect(fechaValida("2026-02-28")).toBe(true);
    expect(fechaValida("2026-02-30")).toBe(false);
    expect(fechaValida("2026-2-3")).toBe(false);
    expect(validarNota({ ...completa, fecha: "2026-13-01" }).fecha).toBeTruthy();
    expect(validarNota({ ...completa, fecha: "" }).fecha).toBeUndefined();
  });

  it("destacada sin orden es un error aunque sea borrador", () => {
    expect(validarNota({ ...completa, estado: "borrador", orden: "" }).orden).toBeTruthy();
    expect(validarNota({ ...completa, estado: "borrador", orden: "6" }).orden).toBeTruthy();
    expect(validarNota({ ...completa, destacada: false, orden: "" }).orden).toBeUndefined();
  });

  it("camposConError respeta el orden del formulario", () => {
    expect(camposConError({ orden: "x", titulo: "x", cuerpo: "x" })).toEqual(["titulo", "cuerpo", "orden"]);
  });
});

describe("publicar desde el listado", () => {
  const guardada = {
    titulo: "Guía para proveedores nuevos",
    bajada: "Una guía corta para proveedores que recién empiezan a trabajar.",
    cuerpo_html: `<p>${larga}</p>`,
    seccion: "servicios",
    imagen_url: null,
    imagen_alt: null,
    imagen_credito: null,
    fuente_nombre: null,
    fuente_url: null,
    destacada: false,
    orden_home: null,
  };

  it("sin fuente: el mensaje del diseño", () => {
    const f = faltantesParaPublicar(guardada);
    expect(f).toEqual(["fuente"]);
    expect(mensajePublicarFalta(guardada.titulo, f)).toBe("Para publicar «Guía para proveedores nuevos» falta la fuente. Completala en el editor.");
  });

  it("varios faltantes se leen bien", () => {
    expect(mensajePublicarFalta("X", ["seccion", "fuente"])).toBe("Para publicar «X» falta el tema y la fuente. Completala en el editor.");
    expect(mensajePublicarFalta("X", ["bajada", "seccion", "fuente"])).toBe("Para publicar «X» falta la bajada, el tema y la fuente. Completala en el editor.");
  });

  it("con todo, no falta nada", () => {
    expect(faltantesParaPublicar({ ...guardada, fuente_nombre: "Cámara de empresas" })).toEqual([]);
  });

  it("el cuerpo se mide como texto, no como HTML", () => {
    expect(faltantesParaPublicar({ ...guardada, fuente_nombre: "Cámara", cuerpo_html: "<p>corto</p>" })).toEqual(["cuerpo"]);
  });
});

describe("fechas en hora de Argentina", () => {
  it("el día depende de la zona, no del servidor", () => {
    // 01:30 UTC del 2 de diciembre = 22:30 del 1 en Buenos Aires.
    expect(diaEnArgentina("2026-12-02T01:30:00Z")).toBe("2026-12-01");
    expect(diaEnArgentina("2026-12-02T03:00:00Z")).toBe("2026-12-02");
    expect(diaEnArgentina("no es una fecha")).toBe("");
  });
  it("dd/mm/aaaa", () => {
    expect(fechaCorta("2026-12-01")).toBe("01/12/2026");
    expect(fechaCorta("")).toBe("");
  });
  it("una fecha futura se publica sola", () => {
    expect(esFutura("2026-12-20T03:00:00Z", new Date("2026-12-11T12:00:00Z"))).toBe(true);
    expect(esFutura("2026-12-01T03:00:00Z", new Date("2026-12-11T12:00:00Z"))).toBe(false);
    expect(esFutura(null)).toBe(false);
  });
});

describe("orden en la Home", () => {
  const d = (id: number, orden: number) => ({ id, titulo: `Nota ${id}`, orden });

  it("lugar libre: no mueve a nadie", () => {
    expect(movimientosHome([d(1, 1), d(2, 2)], null, 3)).toEqual([]);
  });
  it("lugar ocupado: la corre y sigue hasta el primer lugar libre", () => {
    expect(movimientosHome([d(1, 1), d(2, 2), d(3, 4)], null, 1)).toEqual([
      { id: 1, titulo: "Nota 1", de: 1, a: 2 },
      { id: 2, titulo: "Nota 2", de: 2, a: 3 },
    ]);
  });
  it("con los cinco ocupados, la del 5 deja de ser destacada", () => {
    const todas = [d(1, 1), d(2, 2), d(3, 3), d(4, 4), d(5, 5)];
    expect(movimientosHome(todas, null, 2)).toEqual([
      { id: 2, titulo: "Nota 2", de: 2, a: 3 },
      { id: 3, titulo: "Nota 3", de: 3, a: 4 },
      { id: 4, titulo: "Nota 4", de: 4, a: 5 },
      { id: 5, titulo: "Nota 5", de: 5, a: null },
    ]);
  });
  it("mover una que ya estaba libera su lugar primero", () => {
    // La 3 pasa del 3 al 1: corre la 1 y la 2 y queda libre el 3.
    expect(movimientosHome([d(1, 1), d(2, 2), d(3, 3)], 3, 1)).toEqual([
      { id: 1, titulo: "Nota 1", de: 1, a: 2 },
      { id: 2, titulo: "Nota 2", de: 2, a: 3 },
    ]);
    expect(movimientosHome([d(1, 1)], 1, 1)).toEqual([]);
  });

  it("la ayuda usa el texto del diseño", () => {
    expect(ayudaOrdenHome([d(1, 1)], null, "")).toBe("La Home muestra hasta 5 notas destacadas, de 1 a 5.");
    expect(ayudaOrdenHome([d(1, 1)], null, "2")).toBe("La Home muestra hasta 5 notas destacadas, de 1 a 5.");
    expect(ayudaOrdenHome([{ id: 1, titulo: "Cuánto cobra un operario petrolero en 2026", orden: 1 }], null, "1")).toBe(
      "«Cuánto cobra un operario petrolero en 2026» está en el orden 1: la corremos al 2.",
    );
    expect(ayudaOrdenHome([d(1, 1), d(2, 2)], null, "1")).toContain("Las que siguen también se corren un lugar.");
    expect(ayudaOrdenHome([d(1, 1), d(2, 2), d(3, 3), d(4, 4), d(5, 5)], null, "5")).toBe("«Nota 5» deja de ser destacada: la Home muestra hasta 5.");
  });
});

describe("la imagen final tiene que pasar imagenPermitida", () => {
  const archivo = "0123456789abcdef01234567.webp";
  const url = `${SUPABASE}/storage/v1/object/public/notas/${archivo}`;
  it("una URL del bucket notas de este Supabase", () => {
    expect(imagenPermitida(url, SUPABASE)).toBe(url);
    expect(archivoImagenNota(url, SUPABASE)).toBe(archivo);
  });
  it("las de ejemplo y las ajenas no se tocan al borrar", () => {
    expect(archivoImagenNota(`${SUPABASE}/storage/v1/object/public/notas/ejemplos/cv-yacimiento.webp`, SUPABASE)).toBeNull();
    expect(archivoImagenNota(`${SUPABASE}/storage/v1/object/public/logos/${archivo}`, SUPABASE)).toBeNull();
    expect(archivoImagenNota("https://otro.example/storage/v1/object/public/notas/" + archivo, SUPABASE)).toBeNull();
    expect(archivoImagenNota(null, SUPABASE)).toBeNull();
  });
});
