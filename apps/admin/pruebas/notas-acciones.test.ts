import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg, type EntradaNota } from "@vm/validacion";

/*
 * Server actions de notas (mocks): cada una exige el acceso antes de tocar nada, valida de nuevo en el
 * servidor, escribe solo por las funciones SQL con el id del actor y nunca manda IP ni user agent.
 */

vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));

const SUPABASE = "https://abc.supabase.co";
const m = vi.hoisted(() => ({
  acceso: true,
  rpc: vi.fn(),
  rpcs: [] as { fn: string; args: Record<string, unknown> }[],
  respuesta: { data: null as unknown, error: null as null | { message?: string; code?: string } },
  tocoBase: 0,
  nota: null as null | Record<string, unknown>,
  temas: [{ id: 3, slug: "empleos", etiqueta: "Empleo" }],
  sitio: true,
  limite: { permitido: true, reintentarEn: 0 },
  borradas: [] as string[],
  enUso: 0,
  publicadaEn: null as string | null,
  subida: { ruta: "u1/x.jpg", urlSubida: "https://abc.supabase.co/up", token: "t" } as unknown,
  proceso: { ok: true, url: `https://abc.supabase.co/storage/v1/object/public/notas/${"a".repeat(24)}.webp`, meta: { nombre: "f.jpg", ancho: 1600, alto: 900, bytes: 1000 } } as unknown,
}));

vi.mock("@/lib/acceso", () => ({
  exigirBackoffice: async () => {
    if (!m.acceso) throw Object.assign(new Error("NEXT_REDIRECT"), { url: "/bo/ingresar" });
    return { usuario: { id: "u1", email: "ana@ejemplo.test", activado: true }, rol: "superadmin" };
  },
}));
vi.mock("@/lib/limitador", () => ({ claveLimite: (...p: string[]) => p.join(":"), consumirLimite: async () => m.limite }));
vi.mock("@/lib/notas/revalidar", () => ({ revalidarSitio: async () => m.sitio, urlNotaPublica: (n: { slug: string; id: number }) => `https://vacamuerta.co/notas/${n.slug}-${n.id}/` }));
vi.mock("@/lib/notas/datos", () => ({ listarTemas: async () => m.temas, leerNota: async () => m.nota }));
vi.mock("@/lib/notas/imagen", () => ({
  nombreVisible: (n: string) => n.slice(0, 80),
  pedirSubida: async () => m.subida,
  procesarImagen: async () => m.proceso,
  borrarImagenPublica: async (a: string) => void m.borradas.push(a),
}));
vi.mock("@vm/db/admin", () => ({
  crearClienteServicio: () => {
    m.tocoBase += 1;
    return {
      rpc: async (fn: string, args: Record<string, unknown>) => {
        m.rpcs.push({ fn, args });
        return m.respuesta;
      },
      from: () => ({
        select: () => {
          const q: Record<string, unknown> = {
            eq: () => q,
            neq: () => q,
            maybeSingle: async () => ({ data: { publicada_en: m.publicadaEn } }),
            then: (ok: (v: unknown) => void) => ok({ count: m.enUso, error: null }),
          };
          return q;
        },
      }),
    };
  },
}));

process.env.NEXT_PUBLIC_SUPABASE_URL = SUPABASE;
const acciones = await import("../app/_acciones/notas");

const completa: EntradaNota = {
  titulo: "Cuánto cobra un operario petrolero en 2026",
  bajada: "Repasamos los salarios de convenio, adicionales por diagrama y viandas.",
  seccion: "empleos",
  cuerpo: "x".repeat(320),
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
const borrador: EntradaNota = { ...completa, titulo: "Guía para proveedores", bajada: "", seccion: "", cuerpo: "", fuente: "", fuenteUrl: "", estado: "borrador", destacada: false, orden: "" };
const CON_IMG = { alt: "Dos operarios junto a un equipo", credito: "Archivo" };
const IMG_PROPIA = `${SUPABASE}/storage/v1/object/public/notas/${"b".repeat(24)}.webp`;

beforeEach(() => {
  m.acceso = true;
  m.rpcs = [];
  m.tocoBase = 0;
  m.respuesta = { data: { id: 7, slug: "guia-para-proveedores", estado: "borrador", imagen_anterior: null }, error: null };
  m.nota = null;
  m.sitio = true;
  m.limite = { permitido: true, reintentarEn: 0 };
  m.borradas = [];
  m.enUso = 0;
  m.publicadaEn = null;
});

describe("sin acceso no se hace nada", () => {
  const casos: [string, () => Promise<unknown>][] = [
    ["guardarNota", () => acciones.guardarNota(completa, null)],
    ["publicarNota", () => acciones.publicarNota(1)],
    ["despublicarNota", () => acciones.despublicarNota(1)],
    ["eliminarNota", () => acciones.eliminarNota(1)],
    ["pedirSubidaImagen", () => acciones.pedirSubidaImagen("image/jpeg")],
    ["procesarImagenSubida", () => acciones.procesarImagenSubida("u1/x.jpg", "f.jpg")],
    ["descartarImagen", () => acciones.descartarImagen(IMG_PROPIA)],
  ];
  for (const [nombre, llamar] of casos) {
    it(`${nombre} corta antes de usar la base`, async () => {
      m.acceso = false;
      await expect(llamar()).rejects.toThrow("NEXT_REDIRECT");
      expect(m.tocoBase).toBe(0);
      expect(m.rpcs).toEqual([]);
    });
  }
});

describe("guardarNota", () => {
  it("guarda un borrador con el id del actor y sin IP ni user agent", async () => {
    const r = await acciones.guardarNota(borrador, null);
    expect(r).toMatchObject({ tipo: "ok", id: 7, estado: "borrador", programada: false, urlSitio: null, sitioAvisado: true });
    expect(m.rpcs).toHaveLength(1);
    const { fn, args } = m.rpcs[0]!;
    expect(fn).toBe("bo_guardar_nota");
    expect(args.p_actor).toBe("u1");
    expect(JSON.stringify(args)).not.toMatch(/ip|user.?agent/i);
  });

  it("publicar valida todo en el servidor (como el editor)", async () => {
    const r = await acciones.guardarNota({ ...completa, fuente: "", bajada: "corta" }, null);
    expect(r.tipo).toBe("validacion");
    if (r.tipo === "validacion") expect(Object.keys(r.errores).sort()).toEqual(["bajada", "fuente"]);
    expect(m.rpcs).toEqual([]);
  });

  it("rechaza entradas con forma inesperada", async () => {
    expect((await acciones.guardarNota({ ...borrador, titulo: 5 }, null)).tipo).toBe("servidor");
    expect((await acciones.guardarNota({ ...borrador, estado: "archivada" }, null)).tipo).toBe("servidor");
    expect((await acciones.guardarNota(null, null)).tipo).toBe("servidor");
    expect((await acciones.guardarNota(borrador, -3)).tipo).toBe("servidor");
    expect(m.rpcs).toEqual([]);
  });

  it("un borrador no ocupa lugar en la Home aunque venga marcado como destacado", async () => {
    await acciones.guardarNota({ ...borrador, destacada: true, orden: "2" }, null);
    const datos = m.rpcs[0]!.args.p_datos as Record<string, unknown>;
    expect(datos.destacada).toBe(false);
    expect(datos.orden_home).toBeNull();
  });

  it("publicada y destacada manda el orden como número", async () => {
    m.respuesta = { data: { id: 7, slug: "cuanto-cobra", estado: "publicada" }, error: null };
    const r = await acciones.guardarNota(completa, null);
    const datos = m.rpcs[0]!.args.p_datos as Record<string, unknown>;
    expect(datos).toMatchObject({ destacada: true, orden_home: 1, estado: "publicada", seccion_id: 3 });
    expect(r).toMatchObject({ tipo: "ok", estado: "publicada", urlSitio: "https://vacamuerta.co/notas/cuanto-cobra-7/" });
  });

  it("fecha futura: queda programada y sin enlace al sitio", async () => {
    m.respuesta = { data: { id: 7, slug: "cuanto-cobra", estado: "publicada" }, error: null };
    m.publicadaEn = new Date(Date.now() + 86_400_000).toISOString();
    const r = await acciones.guardarNota({ ...completa, fecha: "2099-01-01" }, null);
    expect(r).toMatchObject({ tipo: "ok", programada: true, urlSitio: null });
  });

  it("el tema tiene que existir", async () => {
    const r = await acciones.guardarNota({ ...borrador, seccion: "politica" }, null);
    expect(r).toEqual({ tipo: "validacion", errores: { seccion: msg("notaTema") } });
  });

  it("nota que no existe", async () => {
    expect((await acciones.guardarNota(borrador, 99)).tipo).toBe("no_existe");
    expect(m.rpcs).toEqual([]);
  });

  it("si el aviso al sitio falla, la nota se guarda igual", async () => {
    m.sitio = false;
    expect(await acciones.guardarNota(borrador, null)).toMatchObject({ tipo: "ok", sitioAvisado: false });
  });

  it("el error de la base no llega crudo al navegador", async () => {
    m.respuesta = { data: null, error: { message: 'new row violates "secreto_interno"', code: "23514" } };
    const r = await acciones.guardarNota(borrador, null);
    expect(r).toEqual({ tipo: "servidor" });
  });

  it("imagen: solo una que generó el BackOffice", async () => {
    expect((await acciones.guardarNota({ ...borrador, ...CON_IMG, imagenUrl: "https://malo.example/x.webp" }, null)).tipo).toBe("servidor");
    expect((await acciones.guardarNota({ ...borrador, ...CON_IMG, imagenUrl: `${SUPABASE}/storage/v1/object/public/notas/ejemplos/otra.webp` }, null)).tipo).toBe("servidor");
    expect(m.rpcs).toEqual([]);
    const ok = await acciones.guardarNota({ ...borrador, ...CON_IMG, imagenUrl: IMG_PROPIA, imagenMeta: { nombre: "f.jpg", ancho: 1600, alto: 900, bytes: 100 } }, null);
    expect(ok.tipo).toBe("ok");
    expect((m.rpcs[0]!.args.p_datos as Record<string, unknown>).imagen_url).toBe(IMG_PROPIA);
  });

  it("al cambiar la imagen borra la anterior solo si nadie más la usa", async () => {
    const anterior = `${SUPABASE}/storage/v1/object/public/notas/${"c".repeat(24)}.webp`;
    m.respuesta = { data: { id: 7, slug: "g", estado: "borrador", imagen_anterior: anterior }, error: null };
    m.nota = { id: 7, cuerpoHtml: null, imagenUrl: anterior, imagenMeta: null };
    m.enUso = 1;
    await acciones.guardarNota(borrador, 7);
    expect(m.borradas).toEqual([]);
    m.enUso = 0;
    await acciones.guardarNota(borrador, 7);
    expect(m.borradas).toEqual([`${"c".repeat(24)}.webp`]);
  });

  it("formato que el texto no conserva: pide confirmar y, si el texto no cambió, conserva el HTML", async () => {
    const html = "<p>Hola <strong>mundo</strong></p>";
    m.nota = { id: 7, cuerpoHtml: html, imagenUrl: null, imagenMeta: null };
    const cambio = await acciones.guardarNota({ ...borrador, cuerpo: "Otro texto" }, 7);
    expect(cambio).toEqual({ tipo: "confirmar_formato" });
    expect(m.rpcs).toEqual([]);
    await acciones.guardarNota({ ...borrador, cuerpo: "Hola mundo" }, 7);
    expect((m.rpcs[0]!.args.p_datos as Record<string, unknown>).cuerpo_html).toBe(html);
    m.rpcs = [];
    await acciones.guardarNota({ ...borrador, cuerpo: "Otro texto" }, 7, true);
    expect((m.rpcs[0]!.args.p_datos as Record<string, unknown>).cuerpo_html).toBe("<p>Otro texto</p>");
  });
});

describe("publicar, despublicar y eliminar", () => {
  const notaCompleta = {
    id: 4, titulo: "Guía para proveedores", bajada: "x".repeat(40), cuerpoHtml: `<p>${"x".repeat(320)}</p>`, tema: "servicios",
    imagenUrl: null, imagenAlt: null, imagenCredito: null, imagenMeta: null, fuente: "Cámara", fuenteUrl: "https://example.com/a",
    estado: "borrador", destacada: false, orden: null, publicadaEn: null, primeraPublicacionEn: null,
  };

  it("publicarNota revalida en el servidor lo que falta", async () => {
    m.nota = { ...notaCompleta, fuente: null };
    const r = await acciones.publicarNota(4);
    expect(r.tipo).toBe("faltan");
    expect(m.rpcs).toEqual([]);
  });

  it("publicarNota completa llama a la función SQL con el actor", async () => {
    m.nota = notaCompleta;
    m.respuesta = { data: null, error: null };
    expect(await acciones.publicarNota(4)).toMatchObject({ tipo: "ok", id: 4, sitioAvisado: true });
    expect(m.rpcs).toEqual([{ fn: "bo_publicar_nota", args: { p_actor: "u1", p_id: 4 } }]);
  });

  it("ids inválidos o inexistentes", async () => {
    expect((await acciones.publicarNota(0)).tipo).toBe("no_existe");
    expect((await acciones.despublicarNota(1.5)).tipo).toBe("no_existe");
    expect((await acciones.eliminarNota(Number.NaN)).tipo).toBe("no_existe");
    expect((await acciones.publicarNota(4)).tipo).toBe("no_existe");
    expect(m.rpcs).toEqual([]);
  });

  it("despublicarNota", async () => {
    m.nota = notaCompleta;
    m.respuesta = { data: null, error: null };
    expect(await acciones.despublicarNota(4)).toMatchObject({ tipo: "ok", titulo: "Guía para proveedores" });
    expect(m.rpcs[0]).toEqual({ fn: "bo_despublicar_nota", args: { p_actor: "u1", p_id: 4 } });
  });

  it("eliminarNota borra la imagen propia y avisa al sitio", async () => {
    m.respuesta = { data: { titulo: "Guía", imagen_url: IMG_PROPIA }, error: null };
    expect(await acciones.eliminarNota(4)).toMatchObject({ tipo: "ok", titulo: "Guía", sitioAvisado: true });
    expect(m.borradas).toEqual([`${"b".repeat(24)}.webp`]);
  });

  it("eliminarNota no toca las imágenes de ejemplo", async () => {
    m.respuesta = { data: { titulo: "Guía", imagen_url: `${SUPABASE}/storage/v1/object/public/notas/ejemplos/a.webp` }, error: null };
    await acciones.eliminarNota(4);
    expect(m.borradas).toEqual([]);
  });

  it("nota_no_existe de la base", async () => {
    m.respuesta = { data: null, error: { message: "nota_no_existe" } };
    expect((await acciones.eliminarNota(4)).tipo).toBe("no_existe");
  });
});

describe("imagen", () => {
  it("solo JPG o PNG", async () => {
    expect(await acciones.pedirSubidaImagen("image/gif")).toEqual({ tipo: "error", error: "tipo" });
    expect(await acciones.pedirSubidaImagen({})).toEqual({ tipo: "error", error: "tipo" });
    expect((await acciones.pedirSubidaImagen("image/png")).tipo).toBe("ok");
  });

  it("límite por usuario", async () => {
    m.limite = { permitido: false, reintentarEn: 60 };
    expect(await acciones.pedirSubidaImagen("image/jpeg")).toEqual({ tipo: "error", error: "limite" });
    expect(await acciones.procesarImagenSubida("u1/x.jpg", "f.jpg")).toEqual({ tipo: "error", error: "limite" });
  });

  it("procesar valida los tipos de lo que llega", async () => {
    expect(await acciones.procesarImagenSubida(5, "f.jpg")).toEqual({ tipo: "error", error: "error" });
    expect(await acciones.procesarImagenSubida("u1/x.jpg", "f.jpg")).toMatchObject({ tipo: "ok" });
  });

  it("descartarImagen no borra lo que otra nota usa ni lo ajeno", async () => {
    m.enUso = 1;
    await acciones.descartarImagen(IMG_PROPIA);
    await acciones.descartarImagen("https://malo.example/x.webp");
    await acciones.descartarImagen(3);
    expect(m.borradas).toEqual([]);
    m.enUso = 0;
    await acciones.descartarImagen(IMG_PROPIA);
    expect(m.borradas).toEqual([`${"b".repeat(24)}.webp`]);
  });
});
