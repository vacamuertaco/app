import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import sharp from "sharp";

vi.mock("server-only", () => ({}));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: () => ({}) }));

const { analizarImagen, aWebp, nombreVisible } = await import("../lib/notas/imagen");
const { revalidarSitio, urlNotaPublica } = await import("../lib/notas/revalidar");
const { leerCursor } = await import("../lib/notas/datos");

async function imagen(ancho: number, formato: "jpeg" | "png", extra: Record<string, unknown> = {}) {
  const base = sharp({ create: { width: ancho, height: 40, channels: 3, background: "#036" } });
  return (formato === "jpeg" ? base.jpeg() : base.png()).withMetadata(extra).toBuffer();
}

describe("analizarImagen", () => {
  it("acepta JPG y PNG de 1200 px o más", async () => {
    expect(await analizarImagen(await imagen(1200, "jpeg"))).toEqual({ formato: "jpeg", ancho: 1200, alto: 40 });
    expect(await analizarImagen(await imagen(1600, "png"))).toMatchObject({ formato: "png", ancho: 1600 });
  });
  it("rechaza menos de 1200 px", async () => {
    expect(await analizarImagen(await imagen(1199, "jpeg"))).toEqual({ error: "ancho" });
  });
  it("el tipo sale de los bytes, no del nombre", async () => {
    expect(await analizarImagen(Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toEqual({ error: "tipo" });
    const webp = await sharp({ create: { width: 1300, height: 20, channels: 3, background: "#000" } }).webp().toBuffer();
    expect(await analizarImagen(webp)).toEqual({ error: "tipo" });
  });
  it("firma de JPEG con cuerpo roto", async () => {
    expect(await analizarImagen(Buffer.from([0xff, 0xd8, 0xff, 0x00, 0x01, 0x02]))).toEqual({ error: "tipo" });
  });
  it("vacío o de más de 5 MB", async () => {
    expect(await analizarImagen(Buffer.alloc(0))).toEqual({ error: "peso" });
    expect(await analizarImagen(Buffer.alloc(5 * 1024 * 1024 + 1))).toEqual({ error: "peso" });
  });
  it("con orientación EXIF girada, el ancho es el alto guardado", async () => {
    const girada = await sharp({ create: { width: 1000, height: 1500, channels: 3, background: "#036" } }).jpeg().withMetadata({ orientation: 6 }).toBuffer();
    expect(await analizarImagen(girada)).toEqual({ formato: "jpeg", ancho: 1500, alto: 1000 });
  });
});

describe("aWebp", () => {
  it("recodifica a WebP sin metadatos y limita el ancho a 2400", async () => {
    const original = await imagen(3000, "jpeg", { exif: { IFD0: { Copyright: "secreto" } } });
    expect((await sharp(original).metadata()).exif).toBeDefined();
    const r = await aWebp(original);
    const meta = await sharp(r.datos).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(meta.width).toBe(2400);
    expect(r.ancho).toBe(2400);
  });
});

describe("nombreVisible", () => {
  it("sin rutas, marcas ni caracteres de control", () => {
    expect(nombreVisible('  <b>..\\foto "uno"\n.jpg ')).toBe("b..foto uno.jpg");
    expect(nombreVisible("a".repeat(200))).toHaveLength(80);
  });
});

describe("leerCursor", () => {
  it("acepta el formato de la base y rechaza el resto", () => {
    expect(leerCursor("2026-12-10T12:00:00.123456+00:00|42")).toEqual({ actualizado: "2026-12-10T12:00:00.123456+00:00", id: 42 });
    expect(leerCursor("2026-12-10T12:00:00Z|1")).not.toBeNull();
    expect(leerCursor("basura")).toBeNull();
    expect(leerCursor("2026-12-10T12:00:00Z|1;drop table nota")).toBeNull();
    expect(leerCursor("2026-13-45T99:00:00Z|1")).toBeNull();
  });
});

describe("revalidarSitio", () => {
  const original = { ...process.env };
  const fetchOriginal = globalThis.fetch;
  beforeEach(() => {
    process.env.REVALIDAR_SECRETO = "s".repeat(32);
    process.env.WEB_URL = "https://vacamuerta.co";
  });
  afterEach(() => {
    process.env = { ...original };
    globalThis.fetch = fetchOriginal;
  });

  it("hace POST con el secreto en Authorization", async () => {
    const f = vi.fn(async () => new Response(null, { status: 200 }));
    globalThis.fetch = f as unknown as typeof fetch;
    expect(await revalidarSitio()).toBe(true);
    const [url, init] = f.mock.calls[0] as unknown as [URL, RequestInit];
    expect(String(url)).toBe("https://vacamuerta.co/api/v1/revalidar");
    expect(init.method).toBe("POST");
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${"s".repeat(32)}`);
  });
  it("nunca lanza: red caída, respuesta de error, sin variables o URL rara", async () => {
    globalThis.fetch = vi.fn(async () => { throw new Error("red"); }) as unknown as typeof fetch;
    expect(await revalidarSitio()).toBe(false);
    globalThis.fetch = vi.fn(async () => new Response(null, { status: 401 })) as unknown as typeof fetch;
    expect(await revalidarSitio()).toBe(false);
    const f = vi.fn();
    globalThis.fetch = f as unknown as typeof fetch;
    delete process.env.REVALIDAR_SECRETO;
    expect(await revalidarSitio()).toBe(false);
    process.env.REVALIDAR_SECRETO = "s".repeat(32);
    process.env.WEB_URL = "http://vacamuerta.co";
    expect(await revalidarSitio()).toBe(false);
    process.env.WEB_URL = "no es una url";
    expect(await revalidarSitio()).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });
});

describe("urlNotaPublica", () => {
  it("arma /notas/slug-id/ o null sin WEB_URL", () => {
    process.env.WEB_URL = "https://vacamuerta.co";
    expect(urlNotaPublica({ slug: "guia", id: 3 })).toBe("https://vacamuerta.co/notas/guia-3/");
    delete process.env.WEB_URL;
    expect(urlNotaPublica({ slug: "guia", id: 3 })).toBeNull();
  });
});
