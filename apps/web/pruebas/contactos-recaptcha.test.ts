import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const r = await import("../lib/contactos/recaptcha");

const ENTORNO = { ...process.env };
afterEach(() => {
  process.env = { ...ENTORNO };
  vi.restoreAllMocks();
});
const entorno = (v: Record<string, string | undefined>) => {
  process.env = { ...ENTORNO, ...v };
  for (const k of Object.keys(v)) if (v[k] === undefined) delete process.env[k];
};
const respuesta = (cuerpo: unknown, ok = true) => vi.fn(async () => ({ ok, json: async () => cuerpo }) as Response);

describe("claves", () => {
  it("local y Preview sin variables: claves de prueba de Google", () => {
    entorno({ VERCEL_ENV: "preview", RECAPTCHA_SITE_KEY: undefined, RECAPTCHA_SECRET_KEY: undefined });
    expect(r.clavesRecaptcha()).toMatchObject({ sitio: r.CLAVE_SITIO_PRUEBA, prueba: true });
    expect(r.configRecaptchaCliente()).toEqual({ clave: r.CLAVE_SITIO_PRUEBA, prueba: true });
  });

  it("producción sin claves, o con las de prueba, falla cerrado", async () => {
    entorno({ VERCEL_ENV: "production", RECAPTCHA_SITE_KEY: undefined, RECAPTCHA_SECRET_KEY: undefined });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(r.clavesRecaptcha()).toBeNull();
    expect(r.configRecaptchaCliente()).toBeNull();
    expect(await r.verificarRecaptcha(r.TOKEN_PRUEBA, "enviar_contacto")).toBe(false);
    entorno({ VERCEL_ENV: "production", RECAPTCHA_SITE_KEY: r.CLAVE_SITIO_PRUEBA, RECAPTCHA_SECRET_KEY: r.CLAVE_SECRETA_PRUEBA });
    expect(r.clavesRecaptcha()).toBeNull();
  });
});

describe("verificación", () => {
  it("con claves de prueba solo vale el token de prueba (fuera de producción)", async () => {
    entorno({ VERCEL_ENV: "preview", RECAPTCHA_SITE_KEY: undefined, RECAPTCHA_SECRET_KEY: undefined });
    expect(await r.verificarRecaptcha(r.TOKEN_PRUEBA, "enviar_contacto")).toBe(true);
    expect(await r.verificarRecaptcha("otro", "enviar_contacto")).toBe(false);
    expect(await r.verificarRecaptcha(undefined, "enviar_contacto")).toBe(false);
    expect(await r.verificarRecaptcha("", "enviar_contacto")).toBe(false);
  });

  it("con claves reales: éxito, acción y puntaje mínimo 0,5; sin mandar la IP", async () => {
    entorno({ VERCEL_ENV: "production", RECAPTCHA_SITE_KEY: "sitio-real", RECAPTCHA_SECRET_KEY: "secreta-real" });
    const ok = respuesta({ success: true, action: "enviar_contacto", score: 0.9 });
    expect(await r.verificarRecaptcha("tok", "enviar_contacto", ok as never)).toBe(true);
    const [url, init] = ok.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(r.URL_SITEVERIFY);
    const cuerpo = String(init.body);
    expect(cuerpo).toContain("secret=secreta-real");
    expect(cuerpo).not.toContain("remoteip");

    expect(await r.verificarRecaptcha("tok", "enviar_contacto", respuesta({ success: true, action: "enviar_contacto", score: 0.3 }) as never)).toBe(false);
    expect(await r.verificarRecaptcha("tok", "enviar_contacto", respuesta({ success: true, action: "cv_subida", score: 0.9 }) as never)).toBe(false);
    expect(await r.verificarRecaptcha("tok", "enviar_contacto", respuesta({ success: false }) as never)).toBe(false);
    expect(await r.verificarRecaptcha("tok", "enviar_contacto", respuesta({}, false) as never)).toBe(false);
  });

  it("si Google no responde, falla cerrado", async () => {
    entorno({ VERCEL_ENV: "production", RECAPTCHA_SITE_KEY: "sitio-real", RECAPTCHA_SECRET_KEY: "secreta-real" });
    const caida = vi.fn(async () => {
      throw new Error("sin red");
    });
    expect(await r.verificarRecaptcha("tok", "enviar_contacto", caida as never)).toBe(false);
  });

  it("el token de prueba no vale con claves reales", async () => {
    entorno({ VERCEL_ENV: "production", RECAPTCHA_SITE_KEY: "sitio-real", RECAPTCHA_SECRET_KEY: "secreta-real" });
    const no = respuesta({ success: false });
    expect(await r.verificarRecaptcha(r.TOKEN_PRUEBA, "enviar_contacto", no as never)).toBe(false);
  });
});
