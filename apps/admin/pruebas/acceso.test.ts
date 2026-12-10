import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  }),
}));

const s = vi.hoisted(() => ({
  getUser: vi.fn(),
  rol: { rol: null as string | null, error: false },
  sinDb: false,
}));

vi.mock("@vm/db/next", () => ({
  crearClienteServidor: async () => (s.sinDb ? null : { auth: { getUser: s.getUser } }),
  rolBackoffice: async () => s.rol,
}));

const { resolverAcceso, exigirBackoffice } = await import("../lib/acceso");

const USUARIO = { id: "u1", email: "ana@ejemplo.test", email_confirmed_at: "2026-01-01" };

beforeEach(() => {
  s.sinDb = false;
  s.getUser.mockReset().mockResolvedValue({ data: { user: USUARIO }, error: null });
  s.rol = { rol: "superadmin", error: false };
});

describe("resolverAcceso", () => {
  it("sin base o sin sesión válida: sin sesión", async () => {
    s.sinDb = true;
    expect(await resolverAcceso()).toEqual({ tipo: "sin_sesion" });
    s.sinDb = false;
    s.getUser.mockResolvedValue({ data: { user: null }, error: { message: "jwt expired" } });
    expect(await resolverAcceso()).toEqual({ tipo: "sin_sesion" });
    s.getUser.mockResolvedValue({ data: { user: null }, error: null });
    expect(await resolverAcceso()).toEqual({ tipo: "sin_sesion" });
  });

  it("sesión sin rol, o con un rol que no entra: sin rol", async () => {
    for (const rol of [null, "moderador", "soporte"]) {
      s.rol = { rol, error: false };
      expect((await resolverAcceso()).tipo, String(rol)).toBe("sin_rol");
    }
  });

  it("si no se puede leer el rol: error (no se asume nada)", async () => {
    s.rol = { rol: null, error: true };
    expect((await resolverAcceso()).tipo).toBe("error");
  });

  it("SuperAdmin: ok, con el usuario validado por getUser", async () => {
    const a = await resolverAcceso();
    expect(a).toMatchObject({ tipo: "ok", rol: "superadmin", usuario: { id: "u1", email: "ana@ejemplo.test" } });
    expect(s.getUser).toHaveBeenCalled();
  });
});

describe("exigirBackoffice", () => {
  it("sin sesión → ingreso; sin rol → acceso denegado; error → falla", async () => {
    s.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(exigirBackoffice()).rejects.toMatchObject({ url: "/ingresar" });
    s.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });
    s.rol = { rol: null, error: false };
    await expect(exigirBackoffice()).rejects.toMatchObject({ url: "/acceso-denegado" });
    s.rol = { rol: null, error: true };
    await expect(exigirBackoffice()).rejects.toThrow("verificar el acceso");
  });

  it("con rol devuelve la persona", async () => {
    expect(await exigirBackoffice()).toMatchObject({ rol: "superadmin", usuario: { id: "u1" } });
  });
});
