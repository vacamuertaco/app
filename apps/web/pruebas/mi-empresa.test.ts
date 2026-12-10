import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * «Mi empresa» (Fase 2, punto 5): server actions con mocks (validación, IDOR, logo en Storage,
 * verificación) y el logo en la vista pública (nunca en un aviso confidencial, solo del Storage
 * de este Supabase).
 */

vi.mock("server-only", () => ({}));
const cache = vi.hoisted(() => ({ revalidatePath: vi.fn(), updateTag: vi.fn(), unstable_cache: <T,>(fn: T) => fn }));
vi.mock("next/cache", () => cache);
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  }),
}));

const UID = "a0000000-0000-0000-0000-00000000000a";
const SUPABASE = "https://proyecto.supabase.co";
const URL_LOGO = (uid: string, archivo = "0123456789abcdef01234567.png") => `${SUPABASE}/storage/v1/object/public/logos/${uid}/${archivo}`;

type Op = { tabla: string; accion: string; datos?: unknown; filtros: [string, unknown][] };
const estado = vi.hoisted(() => ({
  usuario: null as unknown,
  ops: [] as Op[],
  respuestas: {} as Record<string, unknown>,
  rpc: vi.fn(),
  subidas: [] as { ruta: string; opciones: unknown }[],
  borrados: [] as string[][],
  errorSubida: null as unknown,
  limite: { permitido: true },
}));

/** Cliente falso: registra cada operación y responde según `tabla.accion`. */
function clienteFalso() {
  return {
    from(tabla: string) {
      const op: Op = { tabla, accion: "select", filtros: [] };
      const b = {
        select: () => b,
        update: (datos: unknown) => ((op.accion = "update"), (op.datos = datos), b),
        insert: (datos: unknown) => ((op.accion = "insert"), (op.datos = datos), b),
        eq: (c: string, v: unknown) => (op.filtros.push([c, v]), b),
        maybeSingle: () => b,
        then: (ok: (v: unknown) => unknown) => {
          estado.ops.push(op);
          return Promise.resolve(estado.respuestas[`${tabla}.${op.accion}`] ?? { data: null, error: null }).then(ok);
        },
      };
      return b;
    },
    rpc: estado.rpc,
  };
}

vi.mock("@vm/db/next", () => ({
  obtenerUsuario: async () => estado.usuario,
  crearClienteServidor: async () => clienteFalso(),
}));
vi.mock("@vm/db/admin", () => ({
  crearClienteServicio: () => ({
    storage: {
      from: () => ({
        upload: async (ruta: string, _d: unknown, opciones: unknown) => {
          estado.subidas.push({ ruta, opciones });
          return { error: estado.errorSubida };
        },
        getPublicUrl: (ruta: string) => ({ data: { publicUrl: `${SUPABASE}/storage/v1/object/public/logos/${ruta}` } }),
        remove: async (rutas: string[]) => (estado.borrados.push(rutas), { error: null }),
      }),
    },
  }),
}));
vi.mock("@/lib/cuenta/limitador", () => ({
  claveLimite: (...p: string[]) => p.join(":"),
  consumirLimite: async () => estado.limite,
}));

const { guardarEmpresa, subirLogo, quitarLogo, solicitarVerificacion } = await import("../app/cuenta/(panel)/empresa/acciones");
const { rutaDesdeUrl } = await import("../lib/cuenta/empresa");
const { logoPublico } = await import("../lib/listados/vista");
const { imagenPermitida } = await import("../lib/imagenes");
const { sumarLogos } = await import("../lib/listados/datos");

const trozo = (tipo: string, datos: number[]) => [0, 0, 0, datos.length, ...[...tipo].map((c) => c.charCodeAt(0)), ...datos, 0, 0, 0, 0];
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, ...trozo("IHDR", Array(13).fill(1)), ...trozo("IDAT", [1, 2, 3]), ...trozo("IEND", [])]);
const PERFIL = { "anunciante.select": { data: { tipo: "empresa", nombre_visible: "Logística del Sur", razon_social: "Logística del Sur SA", cuit: "30712345671" }, error: null } };
const VACIO = { ok: false, vez: 0 } as const;

function formulario(extra: Record<string, string> = {}): FormData {
  const fd = new FormData();
  const base = { tipo: "empresa", nombre: "Logística del Sur", razonSocial: "Logística del Sur SA", descripcion: "Transporte de cargas en Vaca Muerta.", localidad: "", ...extra };
  for (const [k, v] of Object.entries(base)) fd.set(k, v);
  return fd;
}
function conLogo(bytes: Uint8Array, nombre = "logo.png", tipo = "image/png"): FormData {
  const fd = new FormData();
  fd.set("logo", new File([bytes as BlobPart], nombre, { type: tipo }));
  return fd;
}

beforeEach(() => {
  estado.usuario = { id: UID, email: "mariela@ejemplo.com", activado: true };
  estado.ops = [];
  estado.respuestas = {};
  estado.subidas = [];
  estado.borrados = [];
  estado.errorSubida = null;
  estado.limite = { permitido: true };
  estado.rpc.mockReset();
  cache.updateTag.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("guardarEmpresa", () => {
  it("sin sesión manda a ingresar", async () => {
    estado.usuario = null;
    await expect(guardarEmpresa({ vez: 0 }, formulario())).rejects.toMatchObject({ url: "/cuenta/ingresar?next=/cuenta/empresa" });
  });

  it("con errores no escribe nada y marca los campos", async () => {
    const r = await guardarEmpresa({ vez: 0 }, formulario({ nombre: "", cuit: "20-12345678-0" }));
    expect(r.ok).toBeFalsy();
    expect(r.mensaje).toBe(msg("empresaRevisar"));
    expect(r.errores?.nombre).toBe(msg("empresaNombre"));
    expect(r.errores?.cuit).toBeTruthy();
    expect(estado.ops).toHaveLength(0);
  });

  it("solo escribe la fila del usuario (anunciante y empresa) y refresca los avisos", async () => {
    estado.respuestas["empresa.update"] = { data: [], error: null };
    const fd = formulario();
    fd.set("anunciante_id", "b0000000-0000-0000-0000-00000000000b");
    fd.set("verificacion_estado", "verificada");
    const r = await guardarEmpresa({ vez: 0 }, fd);
    expect(r).toMatchObject({ ok: true, mensaje: msg("empresaGuardada") });
    const a = estado.ops.find((o) => o.tabla === "anunciante" && o.accion === "update")!;
    expect(a.filtros).toEqual([["id", UID]]);
    const u = estado.ops.find((o) => o.tabla === "empresa" && o.accion === "update")!;
    expect(u.filtros).toEqual([["anunciante_id", UID]]);
    expect(u.datos).not.toHaveProperty("verificacion_estado");
    expect(u.datos).not.toHaveProperty("anunciante_id");
    const i = estado.ops.find((o) => o.tabla === "empresa" && o.accion === "insert")!;
    expect(i.datos).toMatchObject({ anunciante_id: UID, nombre: "Logística del Sur" });
    expect(cache.updateTag).toHaveBeenCalled();
  });

  it("rechaza una localidad inexistente o inactiva", async () => {
    const r = await guardarEmpresa({ vez: 0 }, formulario({ localidad: "999" }));
    expect(r.errores?.localidad).toBe(msg("avisoOpcionInvalida"));
    expect(estado.ops.some((o) => o.accion !== "select")).toBe(false);
  });

  it("frena ráfagas con el limitador", async () => {
    estado.limite = { permitido: false };
    const r = await guardarEmpresa({ vez: 0 }, formulario());
    expect(r.mensaje).toBe(msg("demasiadosIntentos"));
    expect(estado.ops).toHaveLength(0);
  });
});

describe("subirLogo", () => {
  it("rechaza SVG aunque diga ser PNG, y archivos de otro tipo", async () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    expect((await subirLogo(VACIO, conLogo(svg))).mensaje).toBe(msg("logoSvg"));
    expect((await subirLogo(VACIO, conLogo(new TextEncoder().encode("hola"), "logo.png"))).mensaje).toBe(msg("logoTipo"));
    expect(estado.subidas).toHaveLength(0);
  });

  it("rechaza más de 2 MB sin leer el contenido", async () => {
    const r = await subirLogo(VACIO, conLogo(new Uint8Array(2 * 1024 * 1024 + 1)));
    expect(r.mensaje).toBe(msg("logoPeso"));
    expect(estado.subidas).toHaveLength(0);
  });

  it("sube a la carpeta del usuario con el tipo detectado y borra solo el logo anterior propio", async () => {
    estado.respuestas = {
      ...PERFIL,
      "empresa.select": { data: { nombre: "Logística del Sur", logo_url: URL_LOGO(UID, "aaaaaaaaaaaaaaaa.webp") }, error: null },
      "empresa.update": { data: [{ anunciante_id: UID }], error: null },
    };
    const r = await subirLogo(VACIO, conLogo(PNG, "foto.jpg", "image/jpeg"));
    // Ya había un logo: es un cambio.
    expect(r).toMatchObject({ ok: true, mensaje: msg("logoCambiado") });
    expect(estado.subidas).toHaveLength(1);
    expect(estado.subidas[0]!.ruta).toMatch(new RegExp(`^${UID}/[0-9a-f]{24}\\.png$`));
    expect(estado.subidas[0]!.opciones).toMatchObject({ contentType: "image/png", upsert: false });
    const u = estado.ops.find((o) => o.tabla === "empresa" && o.accion === "update")!;
    expect(u.filtros).toEqual([["anunciante_id", UID]]);
    expect(estado.borrados).toEqual([[`${UID}/aaaaaaaaaaaaaaaa.webp`]]);
  });

  it("la primera vez avisa «Guardamos el logo.»", async () => {
    estado.respuestas = {
      ...PERFIL,
      "empresa.select": { data: { nombre: "Logística del Sur", logo_url: null }, error: null },
      "empresa.update": { data: [{ anunciante_id: UID }], error: null },
    };
    expect(await subirLogo(VACIO, conLogo(PNG))).toMatchObject({ ok: true, mensaje: msg("logoGuardado") });
    expect(estado.borrados).toHaveLength(0);
  });

  it("si la base falla, borra el archivo recién subido", async () => {
    estado.respuestas = { ...PERFIL, "empresa.update": { data: null, error: { code: "23514" } } };
    const r = await subirLogo(VACIO, conLogo(PNG));
    expect(r.mensaje).toBe(msg("errorServidor"));
    expect(estado.borrados).toEqual([[estado.subidas[0]!.ruta]]);
  });
});

describe("quitarLogo", () => {
  it("nunca borra un objeto fuera de la carpeta del usuario", async () => {
    estado.respuestas = {
      ...PERFIL,
      "empresa.select": { data: { nombre: "X", logo_url: URL_LOGO("b0000000-0000-0000-0000-00000000000b") }, error: null },
    };
    const r = await quitarLogo(VACIO);
    expect(r).toMatchObject({ ok: true, mensaje: msg("logoQuitado") });
    expect(estado.borrados).toHaveLength(0);
  });

  it("rutaDesdeUrl acepta solo la carpeta propia y nombres válidos", () => {
    expect(rutaDesdeUrl(URL_LOGO(UID), UID)).toBe(`${UID}/0123456789abcdef01234567.png`);
    expect(rutaDesdeUrl(URL_LOGO(UID, "../otro/x.png"), UID)).toBeNull();
    expect(rutaDesdeUrl(URL_LOGO("b0000000-0000-0000-0000-00000000000b"), UID)).toBeNull();
    expect(rutaDesdeUrl(null, UID)).toBeNull();
  });
});

describe("todo resultado trae un mensaje para mostrar", () => {
  it("errores de guardado, límite y servidor", async () => {
    const invalido = await guardarEmpresa({ vez: 0 }, formulario({ nombre: "" }));
    expect(invalido.ok).toBeFalsy();
    expect(invalido.mensaje).toBe(msg("empresaRevisar"));
    estado.limite = { permitido: false };
    expect((await guardarEmpresa({ vez: 0 }, formulario())).mensaje).toBe(msg("demasiadosIntentos"));
    estado.limite = { permitido: true };
    estado.respuestas["anunciante.update"] = { data: null, error: { code: "XX000" } };
    expect((await guardarEmpresa({ vez: 0 }, formulario())).mensaje).toBe(msg("errorServidor"));
  });

  it("guardado correcto: «Cambios guardados.»", async () => {
    estado.respuestas["empresa.update"] = { data: [{ anunciante_id: UID }], error: null };
    expect(await guardarEmpresa({ vez: 0 }, formulario())).toMatchObject({ ok: true, mensaje: msg("empresaGuardada") });
  });

  it("logo: archivo vacío y fallo de Storage", async () => {
    const vacio = new FormData();
    expect((await subirLogo(VACIO, vacio)).mensaje).toBe(msg("logoTipo"));
    estado.respuestas = { ...PERFIL };
    estado.errorSubida = { message: "x" };
    expect((await subirLogo(VACIO, conLogo(PNG))).mensaje).toBe(msg("errorServidor"));
  });

  it("quitar logo: error de la base", async () => {
    estado.respuestas = {
      ...PERFIL,
      "empresa.select": { data: { nombre: "X", logo_url: URL_LOGO(UID) }, error: null },
      "empresa.update": { data: null, error: { code: "XX000" } },
    };
    expect((await quitarLogo(VACIO)).mensaje).toBe(msg("errorServidor"));
    expect(estado.borrados).toHaveLength(0);
  });
});

describe("solicitarVerificacion", () => {
  it("traduce los errores de la base y no decide el estado en el cliente", async () => {
    estado.rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "verificacion_faltan_datos" } });
    expect((await solicitarVerificacion(VACIO)).mensaje).toBe(msg("verificacionFaltanDatos"));
    estado.rpc.mockResolvedValueOnce({ data: null, error: { code: "P0001", message: "verificacion_sin_perfil" } });
    expect((await solicitarVerificacion(VACIO)).mensaje).toBe(msg("verificacionSinPerfil"));
    estado.rpc.mockResolvedValueOnce({ data: "en_revision", error: null });
    expect(await solicitarVerificacion(VACIO)).toMatchObject({ ok: true, mensaje: msg("verificacionEnviada") });
    expect(estado.rpc).toHaveBeenCalledWith("solicitar_verificacion_empresa");
  });
});

describe("logo en la vista pública", () => {
  beforeEach(() => vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", SUPABASE));

  it("nunca en un aviso confidencial", () => {
    expect(logoPublico({ ocultar_anunciante: true, logo_url: URL_LOGO(UID) })).toBeNull();
    expect(logoPublico({ ocultar_anunciante: false, logo_url: URL_LOGO(UID) })).toBe(URL_LOGO(UID));
  });

  it("solo del bucket de logos de este Supabase", () => {
    expect(logoPublico({ ocultar_anunciante: false, logo_url: "https://otro.co/storage/v1/object/public/logos/x.png" })).toBeNull();
    expect(logoPublico({ ocultar_anunciante: false, logo_url: `${SUPABASE}/storage/v1/object/public/notas/x.png` })).toBeNull();
    expect(logoPublico({ ocultar_anunciante: false, logo_url: null })).toBeNull();
  });

  it("imagenPermitida: http solo con el Supabase local", () => {
    expect(imagenPermitida("http://proyecto.supabase.co/storage/v1/object/public/logos/x.png", SUPABASE)).toBeNull();
    const local = "http://127.0.0.1:54321";
    expect(imagenPermitida(`${local}/storage/v1/object/public/logos/x.png`, local)).toBe(`${local}/storage/v1/object/public/logos/x.png`);
    expect(imagenPermitida("javascript:alert(1)", SUPABASE)).toBeNull();
  });

  it("sumarLogos no consulta los confidenciales y tolera que la base falle", async () => {
    const rpc = vi.fn(async (_f: string, a: { p_ids: number[] }) => ({ data: a.p_ids.map((id) => ({ aviso_id: id, logo_url: `L${id}` })), error: null }));
    const filas = Array.from({ length: 65 }, (_, i) => ({ id: i + 1, ocultar_anunciante: i === 0 }));
    const r = await sumarLogos({ rpc } as never, filas);
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[0]![1].p_ids).not.toContain(1);
    expect(r[0]!.logo_url).toBeNull();
    expect(r[1]!.logo_url).toBe("L2");

    const caida = vi.fn(async () => ({ data: null, error: { code: "57014" } }));
    const s = await sumarLogos({ rpc: caida } as never, filas.slice(0, 3));
    expect(s.map((f) => f.logo_url)).toEqual([null, null, null]);
  });
});
