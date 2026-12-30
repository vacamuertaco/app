import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * T63 · Bandeja de Interesados: acciones de servidor (cambiar estado, ver más, abrir), descarga del CV y lecturas.
 * La base es un doble; lo que se prueba es qué se le pide y qué se devuelve (el dueño lo decide la base con la RLS).
 */

vi.mock("server-only", () => ({}));
const m = vi.hoisted(() => ({
  usuario: vi.fn(),
  rpc: vi.fn(),
  vista: vi.fn(),
  tabla: vi.fn(),
  urlCv: vi.fn(),
  redirigir: vi.fn((ruta: string) => {
    throw new Error(`REDIRECT:${ruta}`);
  }),
}));
vi.mock("next/navigation", () => ({ redirect: m.redirigir }));
vi.mock("@vm/db/next", () => ({
  obtenerUsuario: m.usuario,
  crearClienteServidor: async () => ({ rpc: m.rpc, from: m.tabla }),
}));
vi.mock("@/lib/contactos/cv", () => ({ urlDescargaCv: m.urlCv }));

const { cambiarEstadoInteresado, masInteresados, abrirInteresado } = await import(
  "../app/cuenta/(panel)/interesados/acciones"
);
const { GET } = await import("../app/cuenta/(panel)/interesados/[id]/cv/route");
const { aInteresado, contarNuevos, listarInteresados, detalleInteresado } = await import("../lib/contactos/interesados");
const { aFila, aDetalle } = await import("../lib/contactos/interesados-vista");
const { codificarCursor, POR_PAGINA_INTERESADOS } = await import("../lib/contactos/interesados-filtros");

function fila(id: number, extra: Record<string, unknown> = {}) {
  return {
    id,
    aviso_id: 7,
    aviso_codigo: "VM-0007",
    aviso_titulo: "Operador de grúa",
    seccion_id: 1,
    medio: "postulacion",
    nombre: "Lucía Gómez",
    email: "lucia@ejemplo.com",
    telefono: "2995550101",
    mensaje: "Hola, me interesa.",
    estado: "nuevo",
    tiene_cv: true,
    cv_nombre: "Lucia.pdf",
    cv_bytes: 1234,
    creado_en: `2026-12-10T10:00:0${id % 10}.123456+00:00`,
    ...extra,
  };
}

/** Consulta encadenable de PostgREST que termina en `maybeSingle()` o en `await`. */
function consulta(resultado: { data?: unknown; error?: unknown; count?: number | null }) {
  const q: Record<string, unknown> = {};
  for (const k of ["select", "eq", "order", "limit"]) q[k] = () => q;
  q.maybeSingle = async () => ({ data: resultado.data ?? null, error: resultado.error ?? null });
  q.then = (ok: (v: unknown) => unknown) =>
    Promise.resolve({ data: resultado.data ?? null, error: resultado.error ?? null, count: resultado.count ?? null }).then(ok);
  return q;
}

beforeEach(() => {
  vi.clearAllMocks();
  m.usuario.mockResolvedValue({ id: "u1", email: "a@b.com", activado: true });
  m.rpc.mockResolvedValue({ data: null, error: null });
  m.tabla.mockImplementation(() => consulta({}));
});

describe("cambiar el estado", () => {
  it("sin sesión manda a ingresar y no toca la base", async () => {
    m.usuario.mockResolvedValue(null);
    await expect(cambiarEstadoInteresado(5, "archivado")).rejects.toThrow("REDIRECT:/cuenta/ingresar?next=/cuenta/interesados");
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("estados que no existen o ids raros no llegan a la base", async () => {
    for (const [id, estado] of [
      [5, "borrado"],
      [5, ""],
      [0, "nuevo"],
      [-2, "nuevo"],
      [1.5, "nuevo"],
      [Number.NaN, "nuevo"],
    ] as const) {
      expect(await cambiarEstadoInteresado(id, estado)).toEqual({ ok: false, error: msg("errorServidor") });
    }
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("pide el cambio con el id y el estado, y no manda quién es el usuario (lo decide la sesión en la base)", async () => {
    m.rpc.mockResolvedValue({ data: "respondido", error: null });
    expect(await cambiarEstadoInteresado(5, "respondido")).toEqual({ ok: true, estado: "respondido" });
    expect(m.rpc).toHaveBeenCalledWith("contacto_cambiar_estado", { p_contacto_id: 5, p_estado: "respondido" });
  });

  it("si la base responde null (no es suyo o no existe) o falla, es un error genérico: no distingue un caso del otro", async () => {
    m.rpc.mockResolvedValue({ data: null, error: null });
    const ajeno = await cambiarEstadoInteresado(5, "archivado");
    m.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    const roto = await cambiarEstadoInteresado(5, "archivado");
    expect(ajeno).toEqual({ ok: false, error: msg("errorServidor") });
    expect(roto).toEqual(ajeno);
  });
});

describe("lecturas con la sesión de la persona", () => {
  it("aInteresado descarta filas incompletas o con estado/medio desconocido", () => {
    expect(aInteresado(fila(1))?.id).toBe(1);
    expect(aInteresado(fila(1, { id: null }) as never)).toBeNull();
    expect(aInteresado(fila(1, { estado: "raro" }) as never)).toBeNull();
    expect(aInteresado(fila(1, { medio: "whatsapp" }) as never)).toBeNull();
    expect(aInteresado(fila(1, { creado_en: null }) as never)).toBeNull();
  });

  it("listarInteresados pide una fila de más para saber si hay otra página, y trae el total con los mismos filtros", async () => {
    const filas = Array.from({ length: POR_PAGINA_INTERESADOS + 1 }, (_, i) => fila(100 - i));
    m.rpc.mockImplementation(async (nombre: string) =>
      nombre === "interesados_buscar" ? { data: filas, error: null } : { data: 57, error: null },
    );
    const p = await listarInteresados(
      { rpc: m.rpc } as never,
      { aviso: 7, estado: "nuevo", q: "maria" },
      3,
      { creado: "2026-12-11T00:00:00.000001+00:00", id: 90 },
    );
    expect(p?.filas).toHaveLength(POR_PAGINA_INTERESADOS);
    expect(p?.total).toBe(57);
    expect(p?.siguiente).toBe(codificarCursor({ creado: filas[POR_PAGINA_INTERESADOS - 1]!.creado_en, id: filas[POR_PAGINA_INTERESADOS - 1]!.id }));
    expect(m.rpc).toHaveBeenCalledWith("interesados_buscar", {
      p_seccion: 3,
      p_aviso: 7,
      p_estado: "nuevo",
      p_q: "maria",
      p_cursor_creado: "2026-12-11T00:00:00.000001+00:00",
      p_cursor_id: 90,
      p_limite: POR_PAGINA_INTERESADOS + 1,
    });
    expect(m.rpc).toHaveBeenCalledWith("interesados_contar", { p_seccion: 3, p_aviso: 7, p_estado: "nuevo", p_q: "maria" });
  });

  it("la última página no trae cursor, y si la base falla devuelve null (la pantalla muestra el error)", async () => {
    m.rpc.mockImplementation(async (nombre: string) =>
      nombre === "interesados_buscar" ? { data: [fila(1), fila(2)], error: null } : { data: 2, error: null },
    );
    expect((await listarInteresados({ rpc: m.rpc } as never, {}, undefined, undefined))?.siguiente).toBeNull();
    m.rpc.mockResolvedValue({ data: null, error: { message: "boom" } });
    expect(await listarInteresados({ rpc: m.rpc } as never, {}, undefined, undefined)).toBeNull();
  });

  it("contarNuevos cuenta solo «nuevo» y devuelve 0 si falla", async () => {
    const filtros: unknown[][] = [];
    const q: Record<string, unknown> = {};
    q.select = () => q;
    q.eq = (...a: unknown[]) => (filtros.push(a), q);
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve({ count: 7, error: null }).then(ok);
    expect(await contarNuevos({ from: () => q } as never)).toBe(7);
    expect(filtros).toEqual([["estado", "nuevo"]]);
    const roto = consulta({ error: { message: "x" } });
    expect(await contarNuevos({ from: () => roto } as never)).toBe(0);
  });

  it("detalleInteresado trae las respuestas ordenadas; sin fila (ajeno o inexistente) es null", async () => {
    m.tabla.mockImplementation((t: string) =>
      t === "interesado"
        ? consulta({ data: fila(5) })
        : consulta({ data: [{ orden: 1, pregunta: "¿Carnet?", respuesta: true }, { orden: 2, pregunta: "¿Rotás?", respuesta: false }] }),
    );
    const d = await detalleInteresado({ from: m.tabla } as never, 5);
    expect(d?.respuestas).toEqual([
      { pregunta: "¿Carnet?", respuesta: true },
      { pregunta: "¿Rotás?", respuesta: false },
    ]);
    m.tabla.mockImplementation(() => consulta({ data: null }));
    expect(await detalleInteresado({ from: m.tabla } as never, 5)).toBeNull();
  });
});

describe("«Ver más» y abrir un interesado", () => {
  it("masInteresados vuelve a leer los filtros con las reglas de la URL y rechaza un cursor falso", async () => {
    expect(await masInteresados({ estado: "nuevo" }, "cursor-inventado")).toBeNull();
    expect(m.rpc).not.toHaveBeenCalled();
    m.rpc.mockImplementation(async (nombre: string) =>
      nombre === "interesados_buscar" ? { data: [fila(1)], error: null } : { data: 1, error: null },
    );
    const cursor = codificarCursor({ creado: "2026-12-10T10:00:00.123456+00:00", id: 9 });
    const p = await masInteresados({ estado: "raro", aviso: "12", q: "x" }, cursor);
    expect(p?.filas).toHaveLength(1);
    // «raro» no es un estado: se ignora; el aviso y la búsqueda sí valen.
    expect(m.rpc).toHaveBeenCalledWith("interesados_buscar", expect.objectContaining({ p_estado: null, p_aviso: 12, p_q: "x", p_cursor_id: 9 }));
  });

  it("sin sesión, tampoco hay «Ver más» ni detalle", async () => {
    m.usuario.mockResolvedValue(null);
    await expect(masInteresados({}, "x")).rejects.toThrow("REDIRECT");
    await expect(abrirInteresado(5)).rejects.toThrow("REDIRECT");
  });

  it("abrirInteresado devuelve solo texto armado (sin ruta del CV) o null", async () => {
    m.tabla.mockImplementation((t: string) => (t === "interesado" ? consulta({ data: fila(5) }) : consulta({ data: [] })));
    const d = await abrirInteresado(5);
    expect(d?.cv).toEqual({ tipo: "PDF", href: "/cuenta/interesados/5/cv" });
    expect(JSON.stringify(d)).not.toMatch(/cv_ruta|storage|signed/i);
    m.tabla.mockImplementation(() => consulta({ data: null }));
    expect(await abrirInteresado(5)).toBeNull();
    expect(await abrirInteresado(-1)).toBeNull();
  });
});

describe("armado para el navegador", () => {
  const ahora = new Date("2026-12-27T13:00:00Z");
  it("la fila corta el mensaje largo y marca el medio", () => {
    const i = aInteresado(fila(1, { mensaje: "x".repeat(900), medio: "formulario", tiene_cv: false, cv_nombre: null }))!;
    const f = aFila(i, ahora);
    expect(f.mensaje!.length).toBeLessThanOrEqual(201);
    expect(f.medio).toEqual({ texto: "Formulario", tono: "info" });
    expect(aFila(aInteresado(fila(2, { mensaje: "  " }))!, ahora).mensaje).toBeNull();
  });

  it("el detalle arma el mailto con «Re: título» y el enlace a Mis avisos; el CV es DOCX o DOC según el archivo", () => {
    const i = aInteresado(fila(3, { cv_nombre: "cv.docx" }))!;
    const d = aDetalle(i, [{ pregunta: "¿Carnet?", respuesta: true }], ahora);
    expect(d.mailto).toBe(`mailto:lucia@ejemplo.com?subject=${encodeURIComponent("Re: Operador de grúa")}`);
    expect(d.hrefAviso).toBe("/cuenta/avisos?aviso=7");
    expect(d.cv).toEqual({ tipo: "DOCX", href: "/cuenta/interesados/3/cv" });
    expect(aDetalle(aInteresado(fila(4, { tiene_cv: false, cv_nombre: null }))!, [], ahora).cv).toBeNull();
  });
});

describe("descarga del CV: solo el dueño, URL firmada de 60 s", () => {
  const pedido = (id: string) => GET(new Request(`https://vacamuerta.co/cuenta/interesados/${id}/cv`), { params: Promise.resolve({ id }) });

  beforeEach(() => {
    m.tabla.mockImplementation(() => consulta({ data: { tiene_cv: true, cv_nombre: "Lucia.pdf" } }));
    m.rpc.mockResolvedValue({ data: "7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf", error: null });
    m.urlCv.mockResolvedValue("https://storage.example/firmada?token=abc");
  });

  it("el dueño recibe una redirección a la URL firmada, sin caché", async () => {
    const r = await pedido("5");
    expect(r.status).toBe(302);
    expect(r.headers.get("location")).toBe("https://storage.example/firmada?token=abc");
    expect(r.headers.get("cache-control")).toBe("no-store");
    expect(m.rpc).toHaveBeenCalledWith("contacto_cv_ruta", { p_contacto_id: 5 });
    expect(m.urlCv).toHaveBeenCalledWith("7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf", "Lucia.pdf");
  });

  it("sin sesión, id raro, contacto ajeno o sin CV: 404 igual, sin pedir nunca la URL", async () => {
    m.usuario.mockResolvedValue(null);
    expect((await pedido("5")).status).toBe(404);
    m.usuario.mockResolvedValue({ id: "u1", activado: true });
    for (const id of ["abc", "0", "-1", "1e3", "5; drop"]) expect((await pedido(id)).status).toBe(404);
    // La vista (con RLS) no devuelve la fila: es de otro anunciante o su aviso fue eliminado.
    m.tabla.mockImplementation(() => consulta({ data: null }));
    expect((await pedido("5")).status).toBe(404);
    m.tabla.mockImplementation(() => consulta({ data: { tiene_cv: false, cv_nombre: null } }));
    expect((await pedido("5")).status).toBe(404);
    expect(m.urlCv).not.toHaveBeenCalled();
  });

  it("si la base no da la ruta (no es suyo) o el Storage no firma, 404 y nada de la ruta en la respuesta", async () => {
    m.rpc.mockResolvedValue({ data: null, error: null });
    m.urlCv.mockResolvedValue(null);
    const r = await pedido("5");
    expect(r.status).toBe(404);
    expect(r.headers.get("location")).toBeNull();
    m.rpc.mockResolvedValue({ data: null, error: { message: "x" } });
    expect((await pedido("5")).status).toBe(404);
  });
});
