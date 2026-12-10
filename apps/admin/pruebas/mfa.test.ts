import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { esFactorPendiente, factorVerificado, iniciarAlta, verificarCodigo } = await import("../lib/mfa");

type Factor = { id: string; factor_type: string; status: string };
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
const totp = (id: string, status: string): Factor => ({ id, factor_type: "totp", status });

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
  it("da de alta un TOTP y devuelve QR y clave; borra antes los que quedaron sin verificar", async () => {
    f.lista = { data: { totp: [], all: [totp("viejo", "unverified"), totp("otro", "unverified")] }, error: null };
    const r = await iniciarAlta(db, "ana@ejemplo.test");
    expect(r).toEqual({ factorId: "nuevo", qr: "data:image/svg+xml;utf8,<svg/>", secret: "SECRETO" });
    expect(f.unenroll).toHaveBeenCalledTimes(2);
    expect(f.enroll).toHaveBeenCalledWith({ factorType: "totp", issuer: "vacamuerta.co", friendlyName: "ana@ejemplo.test" });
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

describe("esFactorPendiente", () => {
  it("solo un TOTP sin verificar de esta sesión", async () => {
    f.lista = { data: { totp: [totp("a", "verified")], all: [totp("a", "verified"), totp("p", "unverified"), { id: "w", factor_type: "phone", status: "unverified" }] }, error: null };
    expect(await esFactorPendiente(db, "p")).toBe(true);
    expect(await esFactorPendiente(db, "a")).toBe(false);
    expect(await esFactorPendiente(db, "w")).toBe(false);
    expect(await esFactorPendiente(db, "ajeno")).toBe(false);
    f.lista = { data: null, error: { message: "x" } };
    expect(await esFactorPendiente(db, "p")).toBe(false);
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
