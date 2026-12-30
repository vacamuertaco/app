import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const revalidateTag = vi.fn();
vi.mock("next/cache", () => ({ revalidateTag }));

const { POST } = await import("@/app/api/v1/revalidar/route");
const SECRETO = "s".repeat(32);

const pedir = (auth?: string) =>
  POST(new Request("https://vacamuerta.co/api/v1/revalidar", { method: "POST", headers: auth ? { authorization: auth } : {} }));

describe("POST /api/v1/revalidar", () => {
  beforeEach(() => {
    revalidateTag.mockClear();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("con el secreto correcto invalida SOLO las notas, los avisos y la configuración pública, y expira ya", async () => {
    vi.stubEnv("REVALIDAR_SECRETO", SECRETO);
    const r = await pedir(`Bearer ${SECRETO}`);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, etiqueta: "notas-publicas" });
    expect(revalidateTag).toHaveBeenCalledTimes(3);
    expect(revalidateTag).toHaveBeenCalledWith("notas-publicas", { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith("configuracion-publica", { expire: 0 });
    expect(revalidateTag).toHaveBeenCalledWith("avisos-publicos", { expire: 0 });
    expect(r.headers.get("cache-control")).toBe("no-store");
  });

  it("sin secreto configurado rechaza todo, también un «Bearer» vacío", async () => {
    vi.stubEnv("REVALIDAR_SECRETO", "");
    for (const auth of [undefined, "Bearer ", "Bearer x", `Bearer ${SECRETO}`]) {
      expect((await pedir(auth)).status, String(auth)).toBe(401);
    }
    vi.unstubAllEnvs();
    delete process.env.REVALIDAR_SECRETO;
    expect((await pedir(`Bearer ${SECRETO}`)).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("un secreto demasiado corto se trata como no configurado", async () => {
    vi.stubEnv("REVALIDAR_SECRETO", "corto");
    expect((await pedir("Bearer corto")).status).toBe(401);
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("rechaza un secreto incorrecto, otro esquema o ningún encabezado", async () => {
    vi.stubEnv("REVALIDAR_SECRETO", SECRETO);
    for (const auth of [undefined, "", "Bearer", `Bearer ${SECRETO}x`, `Bearer ${SECRETO.slice(1)}`, `Basic ${SECRETO}`, SECRETO, `bearer ${SECRETO}`]) {
      const r = await pedir(auth);
      expect(r.status, String(auth)).toBe(401);
      expect(await r.json()).toEqual({ error: "no_autorizado" });
    }
    expect(revalidateTag).not.toHaveBeenCalled();
  });

  it("compara con timingSafeEqual sobre hashes (no con ===)", async () => {
    const fuente = await import("node:fs").then((fs) => fs.readFileSync(new URL("../app/api/v1/revalidar/route.ts", import.meta.url), "utf8"));
    expect(fuente).toContain("timingSafeEqual");
    expect(fuente).not.toMatch(/===\s*secreto|secreto\s*===/);
  });

  it("solo existe POST", async () => {
    const modulo = await import("@/app/api/v1/revalidar/route");
    expect(Object.keys(modulo).filter((k) => ["GET", "PUT", "PATCH", "DELETE", "HEAD"].includes(k))).toEqual([]);
  });
});
