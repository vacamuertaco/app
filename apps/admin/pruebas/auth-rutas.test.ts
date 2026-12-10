import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const a = vi.hoisted(() => ({
  signOut: vi.fn(async () => ({ error: null })),
  verifyOtp: vi.fn(),
  rol: { rol: "superadmin" as string | null, error: false },
  borrada: false,
}));

vi.mock("@vm/db/next", () => ({
  crearClienteServidor: async () => ({ auth: { signOut: a.signOut, verifyOtp: a.verifyOtp } }),
  rolBackofficeSinMfa: async () => a.rol,
}));
vi.mock("../lib/actividad", () => ({
  COOKIE_ACTIVIDAD: "vm_bo_act",
  valorActividad: () => "act-firmada",
  opcionesCookieActividad: () => ({ httpOnly: true, sameSite: "lax", path: "/", maxAge: 28800 }),
}));
vi.mock("../lib/cookies", () => ({
  COOKIE_RECUPERACION: "vm_bo_recu",
  opcionesCookiePropia: (maxAge: number) => ({ httpOnly: true, sameSite: "lax", path: "/", maxAge }),
  valorRecuperacion: (uid: string) => `firmada:${uid}`,
  borrarRecuperacion: async () => void (a.borrada = true),
}));

const salir = await import("../app/auth/salir/route");
const callback = await import("../app/auth/callback/route");

const BASE = "https://admin.ejemplo.test";
const post = (headers: Record<string, string> = {}) =>
  new NextRequest(`${BASE}/auth/salir`, { method: "POST", headers: { host: "admin.ejemplo.test", ...headers } });

beforeEach(() => {
  a.signOut.mockClear();
  a.verifyOtp.mockReset();
  a.rol = { rol: "superadmin", error: false };
  a.borrada = false;
});

describe("/auth/salir", () => {
  it("solo existe POST (un enlace GET no cierra la sesión)", () => {
    expect("GET" in salir).toBe(false);
    expect(typeof salir.POST).toBe("function");
  });

  it("invalida la sesión en todos los dispositivos y vuelve al ingreso", async () => {
    const r = await salir.POST(post({ origin: BASE }));
    expect(a.signOut).toHaveBeenCalledWith({ scope: "global" });
    expect(r.status).toBe(303);
    expect(new URL(r.headers.get("location")!).pathname).toBe("/bo/ingresar");
    expect(a.borrada).toBe(true);
    // También se borra la cookie de actividad (8 h de inactividad).
    expect(r.cookies.get("vm_bo_act")?.value).toBe("");
  });

  it("si Auth no puede revocar, borra igual las cookies locales y vuelve al ingreso", async () => {
    a.signOut.mockRejectedValueOnce(new Error("sin red"));
    const r = await salir.POST(post({ origin: BASE }));
    expect(a.signOut).toHaveBeenNthCalledWith(1, { scope: "global" });
    expect(a.signOut).toHaveBeenNthCalledWith(2, { scope: "local" });
    expect(r.status).toBe(303);
    expect(new URL(r.headers.get("location")!).pathname).toBe("/bo/ingresar");
    expect(a.borrada).toBe(true);
  });

  it("un formulario del propio sitio pasa aunque el navegador mande «Origin: null» (Sec-Fetch-Site manda)", async () => {
    const r = await salir.POST(post({ origin: "null", "sec-fetch-site": "same-origin" }));
    expect(r.status).toBe(303);
    expect(a.signOut).toHaveBeenCalledWith({ scope: "global" });
  });

  it("rechaza un POST de otro sitio aunque el Origin parezca propio, y un «Origin: null» sin Sec-Fetch-Site", async () => {
    for (const h of [{ origin: BASE, "sec-fetch-site": "cross-site" } as Record<string, string>, { origin: BASE, "sec-fetch-site": "same-site" }, { origin: "null" }] as Record<string, string>[]) {
      const r = await salir.POST(post(h));
      expect(r.status, JSON.stringify(h)).toBe(403);
    }
    expect(a.signOut).not.toHaveBeenCalled();
  });

  it("rechaza un POST que viene de otro sitio", async () => {
    const r = await salir.POST(post({ origin: "https://malo.test" }));
    expect(r.status).toBe(403);
    expect(a.signOut).not.toHaveBeenCalled();
  });
});

describe("/auth/callback", () => {
  const pedir = (query: string) => callback.GET(new NextRequest(`${BASE}/auth/callback?${query}`));
  const hace = (min: number) => new Date(Date.now() - min * 60_000).toISOString();

  it("solo atiende el link de recuperación: sin token o con otro tipo va al ingreso", async () => {
    for (const q of ["", "code=abc", "token_hash=abc&type=signup", "token_hash=abc&type=email", "token_hash=abc&type=magiclink"]) {
      const r = await pedir(q);
      expect(new URL(r.headers.get("location")!).pathname, q).toBe("/bo/ingresar");
    }
    expect(a.verifyOtp).not.toHaveBeenCalled();
  });

  it("un link inválido o vencido termina en «Este link venció» (sin cookie de recuperación)", async () => {
    a.verifyOtp.mockResolvedValue({ data: { user: null }, error: { message: "expired" } });
    let r = await pedir("token_hash=abc&type=recovery");
    expect(new URL(r.headers.get("location")!).pathname).toBe("/nueva-contrasena");
    expect(r.cookies.get("vm_bo_recu")).toBeUndefined();

    a.verifyOtp.mockResolvedValue({ data: { user: { id: "u1", recovery_sent_at: hace(61) } }, error: null });
    r = await pedir("token_hash=abc&type=recovery");
    expect(r.cookies.get("vm_bo_recu")).toBeUndefined();
    expect(a.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("si la persona ya no tiene rol, no hay recuperación", async () => {
    a.verifyOtp.mockResolvedValue({ data: { user: { id: "u1", recovery_sent_at: hace(5) } }, error: null });
    a.rol = { rol: null, error: false };
    const r = await pedir("token_hash=abc&type=recovery");
    expect(r.cookies.get("vm_bo_recu")).toBeUndefined();
    expect(a.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("con un link vigente y rol: cookie firmada de la persona y a /nueva-contrasena", async () => {
    a.verifyOtp.mockResolvedValue({ data: { user: { id: "u1", recovery_sent_at: hace(5) } }, error: null });
    const r = await pedir("token_hash=abc&type=recovery&next=https://malo.test");
    expect(new URL(r.headers.get("location")!).pathname).toBe("/nueva-contrasena");
    expect(r.cookies.get("vm_bo_recu")?.value).toBe("firmada:u1");
    // La sesión del link cuenta como actividad: sin esto el proxy la daría por vencida.
    expect(r.cookies.get("vm_bo_act")?.value).toBe("act-firmada");
    expect(a.signOut).not.toHaveBeenCalled();
  });
});
