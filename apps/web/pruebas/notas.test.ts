import { describe, expect, it } from "vitest";
import { escribirFiltrosNotas, leerFiltrosNotas, MAX_PAGINA_NOTAS } from "@/lib/notas/filtros";
import { articulo, fichaNota, imagenPermitida, rutaNota, tarjetaNota, textoMostrandoNotas } from "@/lib/notas/vista";
import { leerSlugId, rutaConBarraCorrecta } from "@/lib/listados/rutas";
import { jsonLd, publicadosEstaSemana, tarjetaInicio } from "@/lib/listados/vista";
import type { NotaCompleta } from "@/lib/notas/datos";
import type { CatalogoPublico, FilaListado } from "@/lib/listados/datos";

const SUPABASE = "https://abcd.supabase.co";

const NOTA: NotaCompleta = {
  id: 12,
  slug: "cv-yacimiento",
  titulo: "Cómo armar tu CV para trabajar en yacimiento",
  bajada: "Qué datos poner primero.",
  imagen_url: null,
  imagen_alt: null,
  imagen_credito: null,
  fuente_nombre: "Redacción vacamuerta.co",
  fuente_url: null,
  destacada: true,
  orden_home: 1,
  publicada_en: "2026-11-18T12:00:00Z",
  actualizado_en: "2026-11-19T12:00:00Z",
  seccion: { slug: "empleos", nombre: "Empleos" },
  localidad: { nombre: "Neuquén Capital", provincia: { slug: "neuquen" } },
  seccion_id: 1,
  cuerpo_html: '<h2>Lo primero</h2><p>Hola<script>alert(1)</script><img src=x onerror="alert(1)"><a href="javascript:alert(1)">x</a></p>',
};

describe("notas: filtros en la URL", () => {
  it("sección y página válidas, compartibles; el resto se ignora", () => {
    expect(leerFiltrosNotas({ seccion: "empleos", pagina: "2" })).toEqual({ seccion: "empleos", pagina: 2 });
    expect(leerFiltrosNotas({ seccion: "<script>", pagina: "-3" })).toEqual({ seccion: "", pagina: 1 });
    expect(leerFiltrosNotas({ pagina: "9999" }).pagina).toBe(MAX_PAGINA_NOTAS);
    expect(escribirFiltrosNotas({ seccion: "vehiculos", pagina: 3 })).toBe("?seccion=vehiculos&pagina=3");
    expect(escribirFiltrosNotas({ seccion: "", pagina: 1 })).toBe("");
  });
});

describe("notas: URL, tarjeta y ficha", () => {
  it("URL /notas/{slug}-{id}/ con barra final, legible por id", () => {
    expect(rutaNota(NOTA)).toBe("/notas/cv-yacimiento-12/");
    expect(leerSlugId("cv-yacimiento-12")).toEqual({ id: 12, slug: "cv-yacimiento-12" });
    expect(rutaConBarraCorrecta("/notas/cv-yacimiento-12")).toBe("/notas/cv-yacimiento-12/");
    expect(rutaConBarraCorrecta("/notas")).toBe("/notas/");
  });

  it("tarjeta con los textos del diseño y sin foto: degradé decorativo", () => {
    const t = tarjetaNota(NOTA, 1, SUPABASE);
    expect(t.meta).toBe("Empleos · Neuquén Capital (NQ)");
    expect(t.fechas).toBe("Publicado el 18/11/2026 · Actualizado el 19/11/2026");
    expect(t.fuente).toBe("Fuente: Redacción vacamuerta.co");
    expect(t.imagen).toEqual({ fondo: "linear-gradient(135deg, #5c7780 0%, #0b555f 100%)", alt: null, src: null });
  });

  it("«Actualizado» nunca queda antes de «Publicado» (nota programada)", () => {
    const t = tarjetaNota({ ...NOTA, publicada_en: "2026-12-01T12:00:00Z", actualizado_en: "2026-11-20T12:00:00Z" }, 0, SUPABASE);
    expect(t.fechas).toBe("Publicado el 01/12/2026 · Actualizado el 01/12/2026");
  });

  it("solo fotos del Storage público de Supabase (lo único que deja la CSP)", () => {
    const ok = `${SUPABASE}/storage/v1/object/public/notas/cv.jpg`;
    expect(imagenPermitida(ok, SUPABASE)).toBe(ok);
    expect(imagenPermitida("https://otro.example/cv.jpg", SUPABASE)).toBeNull();
    expect(imagenPermitida(`${SUPABASE}/storage/v1/object/sign/notas/cv.jpg`, SUPABASE)).toBeNull();
    expect(imagenPermitida(`http://abcd.supabase.co/storage/v1/object/public/x.jpg`, SUPABASE)).toBeNull();
    expect(imagenPermitida(ok, undefined)).toBeNull();
    // Con foto y texto alternativo: el fondo es la URL entre comillas, sin forma de cerrar el url().
    const t = tarjetaNota({ ...NOTA, imagen_url: `${ok}?a=")x`, imagen_alt: "Equipo" }, 0, SUPABASE);
    expect(t.imagen.alt).toBe("Equipo");
    expect(t.imagen.fondo).toBe(`url("${ok}?a=%22)x")`);
    // Sin texto alternativo, la foto no se muestra.
    expect(tarjetaNota({ ...NOTA, imagen_url: ok }, 0, SUPABASE).imagen.src).toBeNull();
  });

  it("sanea el cuerpo (lista blanca, sin atributos) y la fuente solo https", () => {
    const f = fichaNota({ ...NOTA, fuente_url: "javascript:alert(1)" }, SUPABASE);
    expect(f.cuerpoHtml).toContain("<h2>Lo primero</h2>");
    expect(f.cuerpoHtml).not.toMatch(/<script|<img|onerror|javascript:|href=/i);
    expect(f.fuenteUrl).toBeNull();
    expect(fichaNota({ ...NOTA, fuente_url: "https://www.example.com/x" }, SUPABASE).fuenteUrl).toBe("https://www.example.com/x");
  });

  it("Article JSON-LD que no puede cerrar el <script>", () => {
    const f = fichaNota({ ...NOTA, titulo: "</script><script>alert(1)</script>" }, SUPABASE);
    const ld = jsonLd(articulo(f, "https://vacamuerta.co/notas/x-12/", NOTA.publicada_en, NOTA.actualizado_en));
    expect(ld).not.toContain("<");
    const o = JSON.parse(ld);
    expect(o["@type"]).toBe("Article");
    expect(o.headline).toBe("</script><script>alert(1)</script>");
    expect(o.dateModified).toBe(NOTA.actualizado_en);
    expect(o.author).toBeUndefined();
  });

  it("texto del conteo", () => {
    expect(textoMostrandoNotas(6, 9)).toBe("Mostrando 6 de 9 notas");
    expect(textoMostrandoNotas(1, 1)).toBe("Mostrando 1 de 1 nota");
  });
});

describe("Home: tarjetas de Empleos", () => {
  const CATALOGO: CatalogoPublico = {
    seccionId: 1,
    rubros: [{ id: 3, slug: "petroleo-y-gas", nombre: "Petróleo y gas" }],
    provincias: [{ nombre: "Neuquén", sigla: "NQ", localidades: [{ id: 21, slug: "anelo", etiqueta: "Añelo (NQ)" }] }],
    listas: {
      experiencia: [],
      jornada: [{ clave: "completa", etiqueta: "Completa" }],
      regimen: [{ clave: "rotativo_14x14", etiqueta: "Rotativo 14x14" }],
      presencialidad: [{ clave: "presencial", etiqueta: "Presencial" }],
    },
    tipos: [{ id: 1, codigo: "simple", nombre: "Simple" }],
  };
  const FILA = {
    id: 7,
    codigo: "VM-7",
    slug: "operador-anelo-7",
    titulo: "Operador",
    categoria_id: 3,
    localidad_id: 21,
    precio_moneda: "ARS",
    precio_desde: null,
    precio_hasta: null,
    precio_oculto: false,
    nombre_publico: "Andes Wellservice S.A.",
    ocultar_anunciante: false,
    atributos: { regimen: "rotativo_14x14", presencialidad: "presencial", jornada: "completa" },
    tipo_aviso_id: 1,
    publicado_en: "2026-11-30T15:00:00Z",
    actualizado_en: "2026-12-01T15:00:00Z",
    cursor: "x",
  } as FilaListado;

  it("variante Simple con diagrama, lugar y fechas", () => {
    const t = tarjetaInicio(FILA, CATALOGO);
    expect(t.href).toBe("/empleo/ofertas/operador-anelo-7/");
    expect(t.subtitulo).toBe("Andes Wellservice S.A.");
    expect(t.iniciales).toBe("AW");
    expect(t.icono).toBe("diagrama");
    expect(t.condiciones).toBe("Rotativo 14x14 · Presencial");
    expect(t.lugar).toBe("Añelo (NQ)");
    expect([t.publicado, t.pub, t.upd]).toEqual(["Publicado 30/11/2026", "30/11/2026", "01/12/2026"]);
  });

  it("confidencial: sin el nombre de la empresa, con el rubro; sin régimen, la jornada", () => {
    const t = tarjetaInicio({ ...FILA, ocultar_anunciante: true, atributos: { jornada: "completa" } }, CATALOGO);
    expect(t.subtitulo).toBe("Empresa confidencial · Petróleo y gas");
    expect(t.iniciales).toBe("");
    expect(JSON.stringify(t)).not.toContain("Andes");
    expect(t.icono).toBe("jornada");
    expect(t.condiciones).toBe("Jornada completa");
  });

  it("«esta semana» solo si todos tienen 7 días o menos", () => {
    const ahora = new Date("2026-12-08T12:00:00Z");
    expect(publicadosEstaSemana([{ publicado_en: "2026-12-02T12:00:00Z" }], ahora)).toBe(true);
    expect(publicadosEstaSemana([{ publicado_en: "2026-12-02T12:00:00Z" }, { publicado_en: "2026-11-20T12:00:00Z" }], ahora)).toBe(false);
  });
});
