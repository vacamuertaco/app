import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { esBot, horaDe, leerRecordados, mismoOrigen, recordar } from "@/lib/listados/vistas";

vi.mock("server-only", () => ({}));
const m = vi.hoisted(() => ({ consumirLimite: vi.fn(), leerAvisoPublico: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/cuenta/limitador", () => ({
  ipCliente: async () => "203.0.113.7",
  claveLimite: (...p: string[]) => `hmac(${p.join("|")})`,
  consumirLimite: m.consumirLimite,
}));
vi.mock("@/lib/listados/datos", () => ({ leerAvisoPublico: m.leerAvisoPublico }));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: () => ({ rpc: m.rpc }) }));

const { POST } = await import("../app/api/v1/avisos/[id]/vista/route");

const NAVEGADOR = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36";

function pedido(id: string, h: Record<string, string> = {}, cookie?: string) {
  const headers = new Headers({ host: "vacamuerta.co", origin: "https://vacamuerta.co", "user-agent": NAVEGADOR, ...h });
  if (cookie) headers.set("cookie", cookie);
  return POST(new NextRequest(`https://vacamuerta.co/api/v1/avisos/${id}/vista`, { method: "POST", headers }), {
    params: Promise.resolve({ id }),
  });
}

describe("reglas de vistas", () => {
  it("descarta bots y agentes vacíos", () => {
    expect(esBot(NAVEGADOR)).toBe(false);
    for (const a of ["", null, "curl/8.5", "Googlebot/2.1", "facebookexternalhit/1.1", "python-requests/2.31", "HeadlessChrome/120 x"]) {
      expect(esBot(a)).toBe(true);
    }
  });

  it("deduplica 24 h y descarta lo vencido, futuro o mal formado", () => {
    const h = horaDe(Date.UTC(2026, 11, 8, 12));
    const r = leerRecordados(`5.${h - 1}_7.${h - 24}_8.${h + 1}_x.1_9.${h}`, h);
    expect([...r.keys()].sort()).toEqual([5, 9]);
    const valor = recordar(r, 12, h);
    expect(valor.startsWith(`12.${h}_`)).toBe(true);
    expect(leerRecordados(valor, h).size).toBe(3);
  });

  it("recuerda como mucho 100 avisos", () => {
    const h = 1000;
    const muchos = Array.from({ length: 150 }, (_, i) => `${i + 1}.${h}`).join("_");
    expect(recordar(leerRecordados(muchos, h), 999, h).split("_")).toHaveLength(100);
  });

  it("exige mismo origen", () => {
    expect(mismoOrigen("https://vacamuerta.co", "vacamuerta.co")).toBe(true);
    expect(mismoOrigen("https://otro.com", "vacamuerta.co")).toBe(false);
    expect(mismoOrigen(null, "vacamuerta.co")).toBe(false);
    expect(mismoOrigen("basura", "vacamuerta.co")).toBe(false);
  });
});

describe("POST /api/v1/avisos/[id]/vista", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.SUPABASE_SERVICE_ROLE_KEY = "x";
    m.consumirLimite.mockResolvedValue({ permitido: true, reintentarEn: 0 });
    m.leerAvisoPublico.mockResolvedValue({ id: 42 });
    m.rpc.mockResolvedValue({ data: true, error: null });
  });

  it("registra con la clave de servicio, limita por IP con HMAC y deja la cookie de la visita", async () => {
    const r = await pedido("42");
    expect(r.status).toBe(204);
    expect(m.consumirLimite).toHaveBeenCalledWith("vista_ip", "hmac(203.0.113.7)");
    expect(m.rpc).toHaveBeenCalledWith("registrar_vista_aviso", { p_aviso_id: 42 });
    const c = r.headers.get("set-cookie") ?? "";
    expect(c).toMatch(/^vm_vistas=42\.\d+/);
    expect(c).toMatch(/HttpOnly/i);
    expect(c).toMatch(/Path=\/api\/v1\/avisos/);
  });

  it("no cuenta dos veces la misma visita", async () => {
    const h = horaDe(Date.now());
    const r = await pedido("42", {}, `vm_vistas=42.${h}`);
    expect(r.status).toBe(204);
    expect(m.rpc).not.toHaveBeenCalled();
    expect(m.consumirLimite).not.toHaveBeenCalled();
  });

  it("no cuenta bots, otros orígenes, ids inválidos ni avisos no públicos", async () => {
    expect((await pedido("42", { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" })).status).toBe(204);
    expect((await pedido("42", { origin: "https://malo.com" })).status).toBe(403);
    expect((await pedido("42abc")).status).toBe(400);
    m.leerAvisoPublico.mockResolvedValueOnce(null);
    expect((await pedido("43")).status).toBe(204);
    m.leerAvisoPublico.mockRejectedValueOnce(new Error("sin base"));
    expect((await pedido("44")).status).toBe(204);
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("falla cerrado si el limitador no permite o falla", async () => {
    m.consumirLimite.mockResolvedValueOnce({ permitido: false, reintentarEn: 60 });
    expect((await pedido("42")).status).toBe(429);
    m.consumirLimite.mockRejectedValueOnce(new Error("sin base"));
    expect((await pedido("42")).status).toBe(429);
    expect(m.rpc).not.toHaveBeenCalled();
  });

  it("sin clave de servicio no registra", async () => {
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;
    expect((await pedido("42")).status).toBe(204);
    expect(m.rpc).not.toHaveBeenCalled();
  });
});
