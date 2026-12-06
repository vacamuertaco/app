import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));
const auth = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
  signOut: vi.fn(),
}));
vi.mock("@vm/db/next", () => ({ crearClienteServidor: async () => ({ auth }) }));

const { GET } = await import("../app/auth/callback/route");

const llamar = (q: string) => GET(new NextRequest(`https://app.ejemplo.test/auth/callback?${q}`));
const destino = async (q: string) => new URL((await llamar(q)).headers.get("location")!).pathname;

describe("/auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    auth.exchangeCodeForSession.mockResolvedValue({ error: null });
  });

  it("descarta un next externo o raro y va al panel", async () => {
    for (const next of ["https://malicioso.example", "//malicioso.example", "/\\malicioso.example", "javascript:alert(1)", "/admin"]) {
      const r = await llamar(`code=x&next=${encodeURIComponent(next)}`);
      expect(r.headers.get("location")).toBe("https://app.ejemplo.test/cuenta");
    }
  });

  it("respeta un next interno de la lista blanca", async () => {
    expect(await destino("code=x&next=%2Fcuenta%2Favisos")).toBe("/cuenta/avisos");
  });

  it("un código inválido vuelve a Ingresar", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ error: new Error("x") });
    expect(await destino("code=x")).toBe("/cuenta/ingresar");
  });

  it("activación: link válido a «Cuenta activa»; vencido a «El link venció»", async () => {
    auth.verifyOtp.mockResolvedValueOnce({ data: { user: { id: "u" } }, error: null });
    expect(await destino("token_hash=t&type=email")).toBe("/cuenta/activada");
    auth.verifyOtp.mockResolvedValueOnce({ data: { user: null }, error: new Error("expired") });
    expect(await destino("token_hash=t&type=email")).toBe("/cuenta/activar/vencido");
  });

  it("recuperación: un link de más de 1 hora no sirve aunque Supabase lo acepte", async () => {
    const hace2h = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    auth.verifyOtp.mockResolvedValueOnce({ data: { user: { id: "u", recovery_sent_at: hace2h } }, error: null });
    const r = await llamar("token_hash=t&type=recovery");
    expect(new URL(r.headers.get("location")!).pathname).toBe("/cuenta/nueva-contrasena");
    expect(r.cookies.get("vm_recu")).toBeUndefined();
    expect(auth.signOut).toHaveBeenCalled();
  });

  it("recuperación vigente: deja la cookie de recuperación HttpOnly", async () => {
    const recien = new Date().toISOString();
    auth.verifyOtp.mockResolvedValueOnce({ data: { user: { id: "u", recovery_sent_at: recien } }, error: null });
    const r = await llamar("token_hash=t&type=recovery");
    const c = r.cookies.get("vm_recu");
    expect(c?.value).toBeTruthy();
    expect(c?.httpOnly).toBe(true);
    expect(c?.sameSite).toBe("lax");
  });
});
