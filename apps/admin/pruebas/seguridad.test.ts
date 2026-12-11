import { describe, expect, it } from "vitest";
import { ENCABEZADOS_SEGURIDAD, politicaContenido } from "../lib/seguridad";

describe("CSP del BackOffice", () => {
  const csp = politicaContenido("abc123", { desarrollo: false, https: true });

  it("no permite ningún origen externo (el navegador no habla con Supabase)", () => {
    expect(csp).not.toMatch(/https?:\/\//);
    expect(csp).toContain("default-src 'self'");
    expect(csp).toContain("connect-src 'self'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("base-uri 'self'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("con Supabase suma solo su origen, en imágenes y conexiones (subida firmada)", () => {
    const conStorage = politicaContenido("n", { desarrollo: false, https: true, supabaseUrl: "https://abc.supabase.co/rest/v1/" });
    expect(conStorage).toContain("img-src 'self' data: https://abc.supabase.co;");
    expect(conStorage).toContain("connect-src 'self' https://abc.supabase.co;");
    expect(conStorage).toContain("script-src 'self' 'nonce-n' 'strict-dynamic';");
    expect(conStorage.match(/https:\/\/abc\.supabase\.co/g)).toHaveLength(2);
    expect(politicaContenido("n", { desarrollo: false, supabaseUrl: "no es una url" })).not.toMatch(/https?:\/\//);
  });

  it("los scripts llevan nonce y strict-dynamic, sin unsafe-inline ni unsafe-eval", () => {
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toMatch(/script-src[^;]*unsafe/);
  });

  it("en desarrollo suma unsafe-eval y ws, nada más", () => {
    const dev = politicaContenido("n", { desarrollo: true });
    expect(dev).toContain("'unsafe-eval'");
    expect(dev).not.toContain("upgrade-insecure-requests");
  });
});

describe("encabezados fijos", () => {
  const por = (k: string) => ENCABEZADOS_SEGURIDAD.find((h) => h.key === k)?.value;

  it("noindex en todo, en todos los entornos", () => {
    expect(por("X-Robots-Tag")).toBe("noindex, nofollow, noarchive, nosnippet");
  });

  it("HSTS, nosniff, referrer solo al propio sitio, sin iframes", () => {
    expect(por("Strict-Transport-Security")).toContain("max-age=63072000");
    expect(por("X-Content-Type-Options")).toBe("nosniff");
    expect(por("Referrer-Policy")).toBe("same-origin");
    expect(por("X-Frame-Options")).toBe("DENY");
    expect(por("Cross-Origin-Opener-Policy")).toBe("same-origin");
  });
});
