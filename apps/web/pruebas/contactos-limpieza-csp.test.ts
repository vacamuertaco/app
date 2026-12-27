import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const cv = vi.hoisted(() => ({ limpiarPendientes: vi.fn() }));
vi.mock("@/lib/contactos/cv", () => cv);

const { GET } = await import("../app/api/v1/cv/limpiar/route");
const { politicaContenido } = await import("../lib/seguridad");

describe("GET /api/v1/cv/limpiar (tarea programada)", () => {
  const SECRETO = "s".repeat(32);
  const pedido = (auth?: string) => GET(new Request("https://vacamuerta.co/api/v1/cv/limpiar", { headers: auth ? { authorization: auth } : {} }));
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("CRON_SECRET", SECRETO);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    vi.spyOn(console, "info").mockImplementation(() => undefined);
  });

  it("sin secreto, con secreto equivocado o sin configurar: 401 y no borra nada", async () => {
    expect((await pedido()).status).toBe(401);
    expect((await pedido("Bearer otro-secreto-de-largo-suficiente")).status).toBe(401);
    vi.stubEnv("CRON_SECRET", "");
    expect((await pedido(`Bearer ${SECRETO}`)).status).toBe(401);
    expect(cv.limpiarPendientes).not.toHaveBeenCalled();
  });

  it("con el secreto correcto limpia y responde solo cantidades", async () => {
    cv.limpiarPendientes.mockResolvedValue({ revisados: 3, borrados: 2 });
    const r = await pedido(`Bearer ${SECRETO}`);
    expect(r.status).toBe(200);
    expect(await r.json()).toEqual({ ok: true, revisados: 3, borrados: 2 });
    expect(r.headers.get("cache-control")).toBe("no-store");
  });

  it("si el Storage falla, 500 sin detalles", async () => {
    cv.limpiarPendientes.mockRejectedValue(new Error("detalle interno"));
    const r = await pedido(`Bearer ${SECRETO}`);
    expect(r.status).toBe(500);
    expect(JSON.stringify(await r.json())).not.toContain("detalle");
  });
});

describe("CSP con reCAPTCHA", () => {
  const base = { desarrollo: false, https: true, supabaseUrl: "https://abc.supabase.co" };
  it("sin la opción, ningún marco ni origen de Google", () => {
    const c = politicaContenido("n", base);
    expect(c).toContain("frame-src 'none'");
    expect(c).not.toContain("google.com");
  });

  it("con la opción, solo el script, el marco y las llamadas de reCAPTCHA; el script sigue exigiendo nonce", () => {
    const c = politicaContenido("abc", { ...base, recaptcha: true });
    expect(c).toContain("script-src 'self' 'nonce-abc' 'strict-dynamic' https://www.google.com https://www.gstatic.com");
    expect(c).toContain("frame-src https://www.google.com/recaptcha/ https://recaptcha.google.com/recaptcha/");
    expect(c).toContain("connect-src 'self' https://abc.supabase.co wss://abc.supabase.co https://www.google.com");
    expect(c).toContain("object-src 'none'");
    expect(c).not.toContain("'unsafe-inline'; script");
  });
});
