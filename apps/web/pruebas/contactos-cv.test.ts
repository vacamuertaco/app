import { beforeEach, describe, expect, it, vi } from "vitest";

/*
 * T62 · CV: permiso de subida de un solo uso, revisión del archivo por dentro, limpieza de lo no
 * reclamado y descarga con URL firmada de corta duración. El Storage es un doble en memoria.
 */

vi.mock("server-only", () => ({}));
const limitador = vi.hoisted(() => ({ consumirLimite: vi.fn(), claveLimite: vi.fn((...p: string[]) => p.join("|")) }));
vi.mock("@/lib/cuenta/limitador", () => limitador);
const almacen = vi.hoisted(() => {
  const objetos = new Map<string, { datos: Uint8Array; creado: string; tipo?: string }>();
  const firmadas: { ruta: string; segundos: number; opciones: unknown }[] = [];
  const bucket = {
    createSignedUploadUrl: vi.fn(async (ruta: string) => ({ data: { signedUrl: `https://storage.test/subir/${ruta}?token=t`, path: ruta, token: "t" }, error: null })),
    download: vi.fn(async (ruta: string) => {
      const o = objetos.get(ruta);
      return o ? { data: new Blob([o.datos as BlobPart]), error: null } : { data: null, error: { message: "no existe" } };
    }),
    upload: vi.fn(async (ruta: string, datos: Uint8Array, op: { contentType?: string }) => {
      objetos.set(ruta, { datos, creado: new Date().toISOString(), tipo: op.contentType });
      return { data: { path: ruta }, error: null };
    }),
    remove: vi.fn(async (rutas: string[]) => {
      for (const r of rutas) objetos.delete(r);
      return { data: [], error: null };
    }),
    list: vi.fn(async () => ({
      data: [...objetos.entries()]
        .filter(([r]) => r.startsWith("pendientes/"))
        .map(([r, o]) => ({ name: r.slice("pendientes/".length), created_at: o.creado })),
      error: null,
    })),
    createSignedUrl: vi.fn(async (ruta: string, segundos: number, opciones: unknown) => {
      firmadas.push({ ruta, segundos, opciones });
      return { data: { signedUrl: `https://storage.test/firmada/${ruta}` }, error: null };
    }),
  };
  return { objetos, firmadas, bucket };
});
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: () => ({ storage: { from: () => almacen.bucket } }) }));

process.env.SUPABASE_SERVICE_ROLE_KEY = "clave-de-prueba-solo-para-tests";
const cv = await import("../lib/contactos/cv");

const relleno = (n: number) => new Array<number>(n).fill(0x20);
const bytes = (...p: (string | number[])[]) => Uint8Array.from(p.flatMap((x) => (typeof x === "string" ? [...x].map((c) => c.charCodeAt(0)) : x)));
const PDF = bytes("%PDF-1.7\n", relleno(200), "%%EOF");
const EXE = bytes("MZ", [0x90, 0, 3, 0], relleno(200));

/** Pide el permiso y "sube" el contenido como lo haría el navegador. */
async function subir(contenido: Uint8Array, nombre = "cv.pdf", declarado = contenido.length, aviso = 7) {
  const r = await cv.prepararSubidaCv(aviso, nombre, declarado);
  if ("error" in r) throw new Error(`sin permiso: ${r.error}`);
  const ruta = new URL(r.urlSubida).pathname.replace("/subir/", "");
  almacen.objetos.set(ruta, { datos: contenido, creado: new Date().toISOString() });
  return { ...r, ruta };
}

beforeEach(() => {
  vi.clearAllMocks();
  almacen.objetos.clear();
  almacen.firmadas.length = 0;
  limitador.consumirLimite.mockResolvedValue({ permitido: true, reintentarEn: 0 });
});

describe("permiso de subida", () => {
  it("declara de antemano nombre y peso: extensión rara o más de 5 MB no reciben URL", async () => {
    expect(await cv.prepararSubidaCv(7, "virus.exe", 1000)).toEqual({ error: "tipo" });
    expect(await cv.prepararSubidaCv(7, "cv.pdf", 5 * 1024 * 1024 + 1)).toEqual({ error: "peso" });
    expect(await cv.prepararSubidaCv(7, "cv.pdf", 0)).toMatchObject({ error: expect.any(String) });
    expect(almacen.bucket.createSignedUploadUrl).not.toHaveBeenCalled();
  });

  it("la ruta es una carpeta de staging privada, con nombre al azar y sin el nombre original", async () => {
    const a = await subir(PDF, "Mi CV (final) .PDF");
    const b = await subir(PDF, "Mi CV (final) .PDF");
    expect(a.ruta).toMatch(/^pendientes\/[0-9a-f-]{36}\.pdf$/);
    expect(a.ruta).not.toEqual(b.ruta);
    expect(a.ruta.toLowerCase()).not.toContain("mi cv");
  });

  it("el token vale solo para el aviso para el que se pidió", async () => {
    const { token } = await subir(PDF);
    expect(cv.tokenCvValido(token, 7)).toBe(true);
    expect(cv.tokenCvValido(token, 8)).toBe(false);
    expect(cv.tokenCvValido("cualquier.cosa", 7)).toBe(false);
    expect(cv.tokenCvValido(undefined, 7)).toBe(false);
  });

  it("un token vencido (15 minutos) no sirve", async () => {
    vi.useFakeTimers();
    try {
      const { token } = await subir(PDF);
      vi.setSystemTime(Date.now() + (cv.VIDA_TOKEN_SEGUNDOS + 5) * 1000);
      expect(cv.tokenCvValido(token, 7)).toBe(false);
      expect(await cv.reclamarCv(token, 7)).toEqual({ ok: false, error: "subida" });
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("reclamar el CV al enviar el formulario", () => {
  it("un PDF real se mueve a <aviso>/<nombre al azar>.pdf y el pendiente se borra", async () => {
    const s = await subir(PDF, "Juan Pérez.pdf");
    const r = await cv.reclamarCv(s.token, 7);
    expect(r).toMatchObject({ ok: true, bytes: PDF.length });
    if (!r.ok) throw new Error("debía pasar");
    expect(r.ruta).toMatch(/^7\/[0-9a-f]{32}\.pdf$/);
    expect(r.nombre).toBe("Juan Pérez.pdf");
    expect(almacen.objetos.has(s.ruta)).toBe(false);
    expect(almacen.objetos.get(r.ruta)?.tipo).toBe("application/pdf");
  });

  it("extensión falsa: un ejecutable subido como .pdf se rechaza y se borra", async () => {
    const s = await subir(EXE, "cv.pdf");
    expect(await cv.reclamarCv(s.token, 7)).toEqual({ ok: false, error: "tipo" });
    expect(almacen.objetos.size).toBe(0);
  });

  it("subido salteando el formulario: más de 5 MB (o distinto de lo declarado) se rechaza", async () => {
    const grande = new Uint8Array(5 * 1024 * 1024 + 10);
    grande.set(PDF);
    const s = await subir(grande, "cv.pdf", 1000);
    const r = await cv.reclamarCv(s.token, 7);
    expect(r.ok).toBe(false);
    expect(almacen.objetos.size).toBe(0);
  });

  it("el archivo tiene que ser el que se firmó: otro peso que el declarado no pasa", async () => {
    const s = await subir(PDF, "cv.pdf", PDF.length + 50);
    expect(await cv.reclamarCv(s.token, 7)).toEqual({ ok: false, error: "tipo" });
  });

  it("reutilizar la misma URL firmada / el mismo token no sirve: es de un solo uso", async () => {
    const s = await subir(PDF);
    limitador.consumirLimite.mockResolvedValueOnce({ permitido: true, reintentarEn: 0 }).mockResolvedValue({ permitido: false, reintentarEn: 100 });
    expect((await cv.reclamarCv(s.token, 7)).ok).toBe(true);
    // Otro envío intenta el mismo token (o vuelve a subir a la misma URL y lo reclama).
    almacen.objetos.set(s.ruta, { datos: PDF, creado: new Date().toISOString() });
    expect(await cv.reclamarCv(s.token, 7)).toEqual({ ok: false, error: "subida" });
    expect(limitador.consumirLimite).toHaveBeenCalledWith("cv_token_uso", expect.stringContaining(s.ruta));
  });

  it("un token de otro aviso, manipulado o sin objeto subido no reclama nada", async () => {
    const s = await subir(PDF);
    expect(await cv.reclamarCv(s.token, 8)).toEqual({ ok: false, error: "subida" });
    expect(await cv.reclamarCv(`${s.token}x`, 7)).toEqual({ ok: false, error: "subida" });
    expect(await cv.reclamarCv(42, 7)).toEqual({ ok: false, error: "subida" });
    almacen.objetos.clear();
    expect(await cv.reclamarCv(s.token, 7)).toEqual({ ok: false, error: "subida" });
  });

  it("si el contacto no se guarda, el CV definitivo se borra; rutas ajenas al formato no se tocan", async () => {
    const s = await subir(PDF);
    const r = await cv.reclamarCv(s.token, 7);
    if (!r.ok) throw new Error("debía pasar");
    await cv.descartarCv(r.ruta);
    expect(almacen.objetos.has(r.ruta)).toBe(false);
    almacen.bucket.remove.mockClear();
    await cv.descartarCv("../otra/cosa.pdf");
    expect(almacen.bucket.remove).not.toHaveBeenCalled();
  });
});

describe("limpieza de pendientes (tarea programada)", () => {
  it("borra los pendientes de más de 24 horas y deja los recientes", async () => {
    const hace = (h: number) => new Date(Date.now() - h * 3600_000).toISOString();
    almacen.objetos.set("pendientes/viejo.pdf", { datos: PDF, creado: hace(25) });
    almacen.objetos.set("pendientes/reciente.pdf", { datos: PDF, creado: hace(2) });
    almacen.objetos.set("7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf", { datos: PDF, creado: hace(500) });
    const r = await cv.limpiarPendientes();
    expect(r).toEqual({ revisados: 2, borrados: 1 });
    expect(almacen.objetos.has("pendientes/viejo.pdf")).toBe(false);
    expect(almacen.objetos.has("pendientes/reciente.pdf")).toBe(true);
    // Un CV definitivo nunca se toca.
    expect(almacen.objetos.has("7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf")).toBe(true);
  });
});

describe("descarga del CV (la usa 5B)", () => {
  it("URL firmada de 60 segundos, con el nombre para guardar", async () => {
    const url = await cv.urlDescargaCv("7/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.pdf", "Juan.pdf");
    expect(url).toContain("firmada/7/");
    expect(almacen.firmadas[0]).toMatchObject({ segundos: 60, opciones: { download: "Juan.pdf" } });
  });

  it("sin ruta (no es el dueño) o con una ruta que no es de un CV, no hay URL", async () => {
    expect(await cv.urlDescargaCv(null, "x.pdf")).toBeNull();
    expect(await cv.urlDescargaCv(undefined, "x.pdf")).toBeNull();
    expect(await cv.urlDescargaCv("pendientes/x.pdf", "x.pdf")).toBeNull();
    expect(await cv.urlDescargaCv("../../etc/passwd", "x.pdf")).toBeNull();
    expect(almacen.firmadas).toHaveLength(0);
  });
});
