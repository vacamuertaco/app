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
  rolSinMfa: { rol: null as string | null, error: false },
  factores: { data: { totp: [{ id: "f1" }] } as { totp: unknown[] } | null, error: null as unknown },
  sinDb: false,
}));

vi.mock("@vm/db/next", () => ({
  crearClienteServidor: async () =>
    s.sinDb ? null : { auth: { getUser: s.getUser, mfa: { listFactors: async () => s.factores } } },
  rolBackoffice: async () => s.rol,
  rolBackofficeSinMfa: async () => s.rolSinMfa,
}));

const { resolverAcceso, exigirBackoffice } = await import("../lib/acceso");

const USUARIO = { id: "u1", email: "ana@ejemplo.test", email_confirmed_at: "2026-01-01" };

beforeEach(() => {
  s.sinDb = false;
  s.getUser.mockReset().mockResolvedValue({ data: { user: USUARIO }, error: null });
  s.rol = { rol: "superadmin", error: false };
  s.rolSinMfa = { rol: "superadmin", error: false };
  s.factores = { data: { totp: [{ id: "f1" }] }, error: null };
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
      s.rol = { rol: rol === null ? null : rol, error: false };
      s.rolSinMfa = { rol, error: false };
      expect((await resolverAcceso()).tipo, String(rol)).toBe("sin_rol");
    }
  });

  it("rol permitido pero sesión aal1 (sin código): mfa, con o sin factor dado de alta", async () => {
    s.rol = { rol: null, error: false };
    expect(await resolverAcceso()).toMatchObject({ tipo: "mfa", tieneFactor: true, usuario: { id: "u1" } });
    s.factores = { data: { totp: [] }, error: null };
    expect(await resolverAcceso()).toMatchObject({ tipo: "mfa", tieneFactor: false });
  });

  it("aal1 con un rol que no entra: sin rol (no se le pide código)", async () => {
    s.rol = { rol: null, error: false };
    s.rolSinMfa = { rol: "soporte", error: false };
    expect((await resolverAcceso()).tipo).toBe("sin_rol");
  });

  it("si falla leer el rol sin MFA o los factores: error", async () => {
    s.rol = { rol: null, error: false };
    s.rolSinMfa = { rol: null, error: true };
    expect((await resolverAcceso()).tipo).toBe("error");
    s.rolSinMfa = { rol: "superadmin", error: false };
    s.factores = { data: null, error: { message: "x" } };
    expect((await resolverAcceso()).tipo).toBe("error");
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
  it("sin sesión o con el código pendiente → ingreso; sin rol → acceso denegado; error → falla", async () => {
    s.getUser.mockResolvedValue({ data: { user: null }, error: null });
    await expect(exigirBackoffice()).rejects.toMatchObject({ url: "/bo/ingresar" });
    s.getUser.mockResolvedValue({ data: { user: USUARIO }, error: null });
    s.rol = { rol: null, error: false };
    await expect(exigirBackoffice()).rejects.toMatchObject({ url: "/bo/ingresar" });
    s.rolSinMfa = { rol: null, error: false };
    await expect(exigirBackoffice()).rejects.toMatchObject({ url: "/acceso-denegado" });
    s.rol = { rol: null, error: true };
    await expect(exigirBackoffice()).rejects.toThrow("verificar el acceso");
  });

  it("con rol devuelve la persona", async () => {
    expect(await exigirBackoffice()).toMatchObject({ rol: "superadmin", usuario: { id: "u1" } });
  });
});
