import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const auth = vi.hoisted(() => ({ resetPasswordForEmail: vi.fn(), resend: vi.fn() }));
vi.mock("@vm/db/next", () => ({
  crearClienteServidor: async () => ({ auth }),
  obtenerUsuario: async () => null,
}));
vi.mock("next/headers", () => ({
  headers: async () => new Headers({ "x-forwarded-for": "203.0.113.7" }),
  cookies: async () => ({ get: () => undefined, set: () => {}, delete: () => {} }),
}));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));
vi.mock("@/lib/cuenta/limitador", () => ({
  ipCliente: async () => "203.0.113.7",
  claveLimite: (...p: string[]) => p.join("|"),
  consumirLimite: async () => ({ permitido: true, reintentarEn: 0 }),
  consumirTodos: async () => ({ permitido: true, reintentarEn: 0 }),
  reiniciarLimite: async () => {},
}));

const { recuperar, reenviarActivacion } = await import("../app/cuenta/acciones");

const form = (email: string) => {
  const fd = new FormData();
  fd.set("email", email);
  return fd;
};

describe("sin enumeración de usuarios", () => {
  beforeEach(() => vi.clearAllMocks());

  it("recuperar responde igual si la cuenta existe, no existe o Supabase limita", async () => {
    const respuestas = [];
    for (const error of [null, { status: 400, code: "user_not_found" }, { status: 429, code: "over_email_send_rate_limit" }]) {
      auth.resetPasswordForEmail.mockResolvedValueOnce({ data: {}, error });
      respuestas.push(await recuperar({ estado: "inicial" }, form("Alguien@Ejemplo.com ")));
    }
    expect(respuestas[0]).toEqual({ estado: "enviado", email: "alguien@ejemplo.com", espera: 60 });
    expect(respuestas[1]).toEqual(respuestas[0]);
    expect(respuestas[2]).toEqual(respuestas[0]);
  });

  it("solo una caída del servicio se informa como error", async () => {
    auth.resetPasswordForEmail.mockResolvedValueOnce({ data: {}, error: { status: 503 } });
    expect((await recuperar({ estado: "inicial" }, form("a@ejemplo.com"))).estado).toBe("error");
  });

  it("reenviar la activación responde igual exista o no la cuenta", async () => {
    auth.resend.mockResolvedValueOnce({ error: null });
    const a = await reenviarActivacion({ estado: "inicial" }, form("a@ejemplo.com"));
    auth.resend.mockResolvedValueOnce({ error: { status: 429 } });
    const b = await reenviarActivacion({ estado: "inicial" }, form("a@ejemplo.com"));
    expect(a).toEqual(b);
  });

  it("valida en el servidor con las mismas reglas que el cliente", async () => {
    const r = await recuperar({ estado: "inicial" }, form("no-es-un-email"));
    expect(r.estado).toBe("inicial");
    expect(r.errores?.email).toBeTruthy();
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });
});
