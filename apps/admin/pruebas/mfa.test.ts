import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { factorVerificado, iniciarAlta, verificarCodigo } = await import("../lib/mfa");

type Factor = { id: string; factor_type: string; status: string; created_at?: string };
const f = vi.hoisted(() => ({
  lista: { data: null as null | { totp: Factor[]; all: Factor[] }, error: null as unknown },
  enroll: vi.fn(),
  unenroll: vi.fn(async () => ({ error: null })),
  verify: vi.fn(),
  nivel: { data: { currentLevel: "aal2" } as { currentLevel: string } | null },
}));
const db = {
  auth: {
    mfa: {
      listFactors: async () => f.lista,
      enroll: f.enroll,
      unenroll: f.unenroll,
      challengeAndVerify: f.verify,
      getAuthenticatorAssuranceLevel: async () => f.nivel,
    },
  },
} as never;
const AHORA = Date.UTC(2026, 11, 10, 15, 0, 0);
const hace = (min: number) => new Date(AHORA - min * 60_000).toISOString();
const totp = (id: string, status: string, creado = hace(60)): Factor => ({ id, factor_type: "totp", status, created_at: creado });

beforeEach(() => {
  f.lista = { data: { totp: [], all: [] }, error: null };
  f.enroll.mockReset().mockResolvedValue({ data: { id: "nuevo", totp: { qr_code: "data:image/svg+xml;utf8,<svg/>", secret: "SECRETO" } }, error: null });
  f.unenroll.mockClear();
  f.verify.mockReset().mockResolvedValue({ error: null });
  f.nivel = { data: { currentLevel: "aal2" } };
});

describe("factorVerificado", () => {
  it("devuelve el id del TOTP verificado, o null si todavía no hay", async () => {
    f.lista = { data: { totp: [totp("a", "verified")], all: [totp("a", "verified")] }, error: null };
    expect(await factorVerificado(db)).toEqual({ id: "a", error: false });
    f.lista = { data: { totp: [], all: [totp("b", "unverified")] }, error: null };
    expect(await factorVerificado(db)).toEqual({ id: null, error: false });
  });

  it("si Auth falla, error (no se asume que no hay factor)", async () => {
    f.lista = { data: null, error: { message: "x" } };
    expect(await factorVerificado(db)).toEqual({ id: null, error: true });
  });
});

describe("iniciarAlta", () => {
  it("da de alta un TOTP y devuelve QR y clave; borra antes los que quedaron sin verificar hace rato", async () => {
    f.lista = { data: { totp: [], all: [totp("viejo", "unverified"), totp("otro", "unverified", hace(3))] }, error: null };
    const r = await iniciarAlta(db, "ana@ejemplo.test", AHORA);
    expect(r).toEqual({ factorId: "nuevo", qr: "data:image/svg+xml;utf8,<svg/>", secret: "SECRETO" });
    expect(f.unenroll).toHaveBeenCalledTimes(2);
    expect(f.enroll).toHaveBeenCalledWith({
      factorType: "totp",
      issuer: "vacamuerta.co",
      friendlyName: expect.stringMatching(/^ana@ejemplo\.test · [0-9a-f]{6}$/),
    });
    // Dos altas seguidas no repiten el nombre (Auth no admite factores con el mismo nombre).
    f.lista = { data: { totp: [], all: [] }, error: null };
    await iniciarAlta(db, "ana@ejemplo.test", AHORA);
    const nombres = f.enroll.mock.calls.map((c) => (c[0] as { friendlyName: string }).friendlyName);
    expect(new Set(nombres).size).toBe(2);
  });

  it("NO borra un factor recién creado: es el que la pantalla está mostrando", async () => {
    f.lista = { data: { totp: [], all: [totp("mostrado", "unverified", hace(0.5)), totp("reciente", "unverified", hace(1.9))] }, error: null };
    await iniciarAlta(db, "ana@ejemplo.test", AHORA);
    expect(f.unenroll).not.toHaveBeenCalled();
  });

  it("nunca pisa un factor ya verificado", async () => {
    f.lista = { data: { totp: [totp("a", "verified")], all: [totp("a", "verified")] }, error: null };
    expect(await iniciarAlta(db, null)).toBeNull();
    expect(f.enroll).not.toHaveBeenCalled();
    expect(f.unenroll).not.toHaveBeenCalled();
  });

  it("si Auth falla al listar o al dar de alta: null", async () => {
    f.lista = { data: null, error: { message: "x" } };
    expect(await iniciarAlta(db, null)).toBeNull();
    f.lista = { data: { totp: [], all: [] }, error: null };
    f.enroll.mockResolvedValue({ data: null, error: { status: 500 } });
    expect(await iniciarAlta(db, null)).toBeNull();
  });
});

describe("verificarCodigo", () => {
  it("código bueno y sesión en aal2: ok", async () => {
    expect(await verificarCodigo(db, "a", "123456")).toBe("ok");
    expect(f.verify).toHaveBeenCalledWith({ factorId: "a", code: "123456" });
  });

  it("código malo (400, 422 o mfa_verification_failed): incorrecto", async () => {
    for (const error of [{ status: 400 }, { status: 422 }, { code: "mfa_verification_failed", status: 400 }]) {
      f.verify.mockResolvedValueOnce({ error });
      expect(await verificarCodigo(db, "a", "000000"), JSON.stringify(error)).toBe("incorrecto");
    }
  });

  it("429 de Auth: limite; cualquier otra falla: servidor", async () => {
    f.verify.mockResolvedValueOnce({ error: { status: 429 } });
    expect(await verificarCodigo(db, "a", "123456")).toBe("limite");
    f.verify.mockResolvedValueOnce({ error: { status: 503 } });
    expect(await verificarCodigo(db, "a", "123456")).toBe("servidor");
    f.verify.mockResolvedValueOnce({ error: {} });
    expect(await verificarCodigo(db, "a", "123456")).toBe("servidor");
  });

  it("si Auth dice que está bien pero la sesión NO quedó en aal2, no se da por verificada", async () => {
    f.nivel = { data: { currentLevel: "aal1" } };
    expect(await verificarCodigo(db, "a", "123456")).toBe("servidor");
    f.nivel = { data: null };
    expect(await verificarCodigo(db, "a", "123456")).toBe("servidor");
  });
});
