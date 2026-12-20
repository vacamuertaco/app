import { describe, expect, it } from "vitest";
import { escribirFiltros, esVariante, leerFiltros, MAX_PAGINA } from "@/lib/listados/filtros";
import { leerSlugId, rutaConBarraCorrecta, rutaFichaEmpleo } from "@/lib/listados/rutas";
import { antiguedad, fichaPublica, jobPosting, jsonLd, salarioPublico, tarjetaEmpleo } from "@/lib/listados/vista";
import type { AvisoPublico, CatalogoPublico, FilaListado } from "@/lib/listados/datos";

const CATALOGO: CatalogoPublico = {
  seccionId: 1,
  rubros: [{ id: 3, slug: "hse-calidad-y-ambiente", nombre: "HSE, calidad y ambiente" }],
  provincias: [{ nombre: "Neuquén", sigla: "NQ", localidades: [{ id: 21, slug: "anelo", etiqueta: "Añelo (NQ)" }] }],
  listas: {
    experiencia: [{ clave: "senior", etiqueta: "Senior" }],
    jornada: [{ clave: "completa", etiqueta: "Completa" }],
    regimen: [{ clave: "rotativo_14x14", etiqueta: "Rotativo 14x14" }],
    presencialidad: [{ clave: "presencial", etiqueta: "Presencial" }],
  },
  tipos: [{ id: 1, codigo: "simple", nombre: "Simple" }],
};

const AVISO: AvisoPublico = {
  id: 1048,
  codigo: "VM-1048",
  slug: "supervisor-de-seguridad-anelo-1048",
  seccion_id: 1,
  categoria_id: 3,
  localidad_id: 21,
  titulo: "Supervisor de seguridad",
  descripcion_html: '<p>Hola<script>alert(1)</script><img src=x onerror="alert(1)"><a href="javascript:alert(1)">x</a></p>',
  descripcion_texto: "Hola x",
  precio_moneda: "USD",
  precio_desde: 2800,
  precio_hasta: 3400,
  precio_oculto: false,
  nombre_publico: "Petro Servicios SA",
  ocultar_anunciante: false,
  logo_url: null,
  redireccion_url: null,
  atributos: { experiencia: "senior", jornada: "completa", regimen: "rotativo_14x14", presencialidad: "presencial", requisitos: ["Matrícula"] },
  tipo_aviso_id: 1,
  publicado_en: "2026-11-20T12:00:00Z",
  vence_en: null,
  actualizado_en: "2026-11-20T12:00:00Z",
  pedir_cv: true,
  preguntas: [{ id: 7, texto: "¿Tenés carnet?" }],
};

describe("filtros en la URL", () => {
  it("ida y vuelta en orden fijo, compartible", () => {
    const f = leerFiltros(new URLSearchParams("rubro=hse,petroleo-y-gas&q=  soldador  &localidad=anelo&orden=salario&pagina=3"));
    expect(f.q).toBe("soldador");
    expect(f.listas.rubro).toEqual(["hse", "petroleo-y-gas"]);
    expect(escribirFiltros(f)).toBe("q=soldador&localidad=anelo&rubro=hse,petroleo-y-gas&orden=salario");
    expect(escribirFiltros(f, { conPagina: true })).toContain("pagina=3");
    expect(esVariante(f)).toBe(true);
    expect(esVariante(leerFiltros(new URLSearchParams("")))).toBe(false);
  });

  it("ignora valores inválidos y acota la página", () => {
    const f = leerFiltros({ rubro: ["<script>", "OK", "a'or'1=1"], orden: "drop", fecha: "999", pagina: "100000" });
    expect(f.listas.rubro).toEqual(["ok"]);
    expect(f.orden).toBe("relevancia");
    expect(f.fecha).toBeNull();
    expect(f.pagina).toBe(MAX_PAGINA);
    expect(leerFiltros({ pagina: "-4" }).pagina).toBe(1);
  });
});

describe("URLs de la ficha (DA-37 A)", () => {
  it("lee el id del final del slug", () => {
    expect(leerSlugId("supervisor-de-seguridad-anelo-1048")).toEqual({ id: 1048, slug: "supervisor-de-seguridad-anelo-1048" });
    expect(leerSlugId("1048")).toEqual({ id: 1048, slug: "1048" });
    expect(leerSlugId("sin-id")).toBeNull();
    expect(leerSlugId("Mayus-1")).toBeNull();
    expect(leerSlugId("x-0")).toBeNull();
    expect(leerSlugId("x-99999999999999999999")).toBeNull();
    expect(rutaFichaEmpleo(AVISO)).toBe("/empleo/ofertas/supervisor-de-seguridad-anelo-1048/");
  });

  it("barra final solo en las secciones con URL amigable", () => {
    expect(rutaConBarraCorrecta("/empleo/ofertas")).toBe("/empleo/ofertas/");
    expect(rutaConBarraCorrecta("/empleo/ofertas/x-1")).toBe("/empleo/ofertas/x-1/");
    expect(rutaConBarraCorrecta("/empleo/ofertas/x-1/")).toBeNull();
    expect(rutaConBarraCorrecta("/notas")).toBe("/notas/");
    expect(rutaConBarraCorrecta("/contacto/")).toBe("/contacto");
    expect(rutaConBarraCorrecta("/contacto")).toBeNull();
    expect(rutaConBarraCorrecta("/")).toBeNull();
  });
});

describe("ficha pública", () => {
  it("sanea la descripción (lista blanca) y no expone contacto", () => {
    const f = fichaPublica(AVISO, CATALOGO);
    expect(f.descripcionHtml).not.toMatch(/script|onerror|javascript|<img|<a /i);
    expect(f.descripcionHtml).toContain("Hola");
    expect(JSON.stringify(f)).not.toMatch(/@|contacto/);
    expect(f.salario).toBe("U$S 2.800 a 3.400");
    expect(f.preguntas).toEqual([{ id: 7, texto: "¿Tenés carnet?" }]);
    expect(f.pedirCv).toBe(true);
    expect(f.resumen.find((r) => r.clave === "carga")?.dd).toBe("Completa · Rotativo 14x14");
  });

  it("confidencial: sin el nombre de la empresa en la ficha ni en el JobPosting", () => {
    const a = { ...AVISO, ocultar_anunciante: true };
    const f = fichaPublica(a, CATALOGO);
    expect(f.empresa).toBe("Empresa confidencial");
    const ld = jsonLd(jobPosting(f, a, "https://vacamuerta.co/x/"));
    expect(ld).not.toContain("Petro");
  });

  it("solo redirecciones http(s)", () => {
    expect(fichaPublica({ ...AVISO, redireccion_url: "javascript:alert(1)" }, CATALOGO).redireccion).toBeNull();
    expect(fichaPublica({ ...AVISO, redireccion_url: "https://empresa.com/empleos" }, CATALOGO).redireccion).toBe("https://empresa.com/empleos");
  });

  it("JobPosting con salario, lugar y JSON que no puede cerrar el <script>", () => {
    const f = fichaPublica({ ...AVISO, titulo: "</script><script>alert(1)</script>" }, CATALOGO);
    const datos = jobPosting(f, AVISO, "https://vacamuerta.co/empleo/ofertas/x-1048/");
    expect(datos["@type"]).toBe("JobPosting");
    expect(datos.employmentType).toBe("FULL_TIME");
    expect(datos.baseSalary).toMatchObject({ currency: "USD", value: { minValue: 2800, maxValue: 3400 } });
    expect(datos.jobLocation).toMatchObject({ address: { addressLocality: "Añelo", addressRegion: "Neuquén" } });
    const ld = jsonLd(datos);
    expect(ld).not.toContain("<");
    expect(JSON.parse(ld).title).toBe("</script><script>alert(1)</script>");
  });

  it("salario y antigüedad", () => {
    expect(salarioPublico({ precio_moneda: "ARS", precio_desde: 2500000, precio_hasta: null, precio_oculto: false })).toBe("$ 2.500.000");
    expect(salarioPublico({ precio_moneda: "ARS", precio_desde: 1, precio_hasta: 2, precio_oculto: true })).toBeNull();
    const ahora = new Date("2026-12-08T15:00:00Z");
    expect(antiguedad("2026-12-08T04:00:00Z", ahora)).toBe("hoy");
    expect(antiguedad("2026-12-07T15:00:00Z", ahora)).toBe("ayer");
    expect(antiguedad("2026-11-28T15:00:00Z", ahora)).toBe("hace 10 días");
  });

  it("fechas de la tarjeta: «Actualizado» compara fechas, no texto dd/mm/aaaa", () => {
    const fila = { ...AVISO, cursor: "x", publicado_en: "2026-11-30T15:00:00Z", actualizado_en: "2026-12-01T15:00:00Z" } as FilaListado;
    expect(tarjetaEmpleo(fila, CATALOGO).fechas).toBe("Publicado el 30/11/2026 · Actualizado el 01/12/2026");
  });

  it("logo de «Mi empresa»: en tarjeta, ficha y JobPosting; nunca si es confidencial", () => {
    const original = process.env.NEXT_PUBLIC_SUPABASE_URL;
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://proyecto.supabase.co";
    try {
      const logo = "https://proyecto.supabase.co/storage/v1/object/public/logos/u/0123456789abcdef.png";
      const fila = { ...AVISO, cursor: "x", logo_url: logo } as FilaListado;
      expect(tarjetaEmpleo(fila, CATALOGO).logo).toBe(logo);
      const f = fichaPublica({ ...AVISO, logo_url: logo }, CATALOGO);
      expect(f.logo).toBe(logo);
      expect(jobPosting(f, AVISO, "https://vacamuerta.co/x/").hiringOrganization).toMatchObject({ logo });

      const conf = { ...AVISO, ocultar_anunciante: true, logo_url: logo };
      expect(tarjetaEmpleo({ ...conf, cursor: "x" } as FilaListado, CATALOGO)).toMatchObject({ logo: null, confidencial: true, empresa: "Empresa confidencial" });
      const fc = fichaPublica(conf, CATALOGO);
      expect(fc.logo).toBeNull();
      expect(JSON.stringify(jobPosting(fc, conf, "https://vacamuerta.co/x/"))).not.toContain("logos/");
    } finally {
      if (original === undefined) delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      else process.env.NEXT_PUBLIC_SUPABASE_URL = original;
    }
  });
});
