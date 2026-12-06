import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

const usuario = vi.hoisted(() => ({ actual: null as null | { id: string; activado: boolean } }));

vi.mock("@vm/db/next", () => ({
  tieneCookieDeSesion: (nombres: string[]) => nombres.some((n) => n.startsWith("sb-") && n.includes("-auth-token")),
  refrescarSesionConUsuario: async (request: NextRequest, encabezados: Headers) => ({
    respuesta: NextResponse.next({ request: { headers: encabezados ?? request.headers } }),
    usuario: usuario.actual,
  }),
}));

const { proxy } = await import("../proxy");

function pedir(ruta: string, cookies: Record<string, string> = {}) {
  const r = new NextRequest(new URL(ruta, "https://app.ejemplo.test"));
  for (const [k, v] of Object.entries(cookies)) r.cookies.set(k, v);
  return proxy(r);
}

describe("proxy: área privada", () => {
  beforeEach(() => {
    usuario.actual = null;
  });

  it("sin sesión, /cuenta redirige a Ingresar con next", async () => {
    const r = await pedir("/cuenta");
    expect(r.status).toBe(307);
    expect(r.headers.get("location")).toBe("https://app.ejemplo.test/cuenta/ingresar?next=%2Fcuenta");
  });

  it("sin sesión, una sección privada conserva su ruta en next", async () => {
    const r = await pedir("/cuenta/avisos");
    expect(new URL(r.headers.get("location")!).searchParams.get("next")).toBe("/cuenta/avisos");
  });

  it("con una cookie de sesión vencida, va a «Tu sesión se cerró»", async () => {
    const r = await pedir("/cuenta", { "sb-abc-auth-token": "vencida" });
    expect(new URL(r.headers.get("location")!).pathname).toBe("/cuenta/sesion-expirada");
  });

  it("con sesión, deja pasar", async () => {
    usuario.actual = { id: "u1", activado: true };
    const r = await pedir("/cuenta");
    expect(r.headers.get("location")).toBeNull();
  });

  it("las pantallas de acceso no piden sesión", async () => {
    for (const ruta of ["/cuenta/ingresar", "/cuenta/crear", "/cuenta/recuperar", "/cuenta/activar"]) {
      expect((await pedir(ruta)).headers.get("location")).toBeNull();
    }
  });
});

describe("proxy: CSP", () => {
  it("cada respuesta lleva una CSP con nonce nuevo y frame-ancestors 'none'", async () => {
    const a = (await pedir("/cuenta/ingresar")).headers.get("content-security-policy")!;
    const b = (await pedir("/cuenta/ingresar")).headers.get("content-security-policy")!;
    expect(a).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(a).toContain("frame-ancestors 'none'");
    expect(a).toContain("object-src 'none'");
    expect(a).not.toBe(b);
  });
});

describe("proxy: links de email que caen en la raíz", () => {
  it("reenvía token_hash a /auth/callback", async () => {
    const r = await pedir("/?token_hash=abc&type=recovery&otro=x");
    const destino = new URL(r.headers.get("location")!);
    expect(destino.pathname).toBe("/auth/callback");
    expect(destino.searchParams.get("token_hash")).toBe("abc");
    expect(destino.searchParams.get("otro")).toBeNull();
  });
});
