import { describe, expect, it } from "vitest";
import { encabezadosIndexacion, esProduccion, reglasRobots } from "@/lib/indexacion";
import config from "../next.config";
import robots from "../app/robots";

describe("indexación por entorno", () => {
  it("solo VERCEL_ENV=production es producción", () => {
    expect(esProduccion("production")).toBe(true);
    for (const e of ["preview", "development", "", undefined, "Production"]) expect(esProduccion(e)).toBe(false);
  });

  it("fuera de producción manda X-Robots-Tag: noindex, nofollow", () => {
    expect(encabezadosIndexacion("preview")).toEqual([{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
    expect(encabezadosIndexacion(undefined)).toEqual([{ key: "X-Robots-Tag", value: "noindex, nofollow" }]);
    expect(encabezadosIndexacion("production")).toEqual([]);
  });

  it("robots.txt bloquea todo fuera de producción y es permisivo en producción", () => {
    expect(reglasRobots("preview")).toEqual({ rules: { userAgent: "*", disallow: "/" } });
    expect(reglasRobots("production")).toEqual({ rules: { userAgent: "*", allow: "/" } });
  });

  it("next.config y app/robots.ts leen VERCEL_ENV", async () => {
    const original = process.env.VERCEL_ENV;
    try {
      process.env.VERCEL_ENV = "preview";
      let h = (await config.headers!())[0]!.headers;
      expect(h).toContainEqual({ key: "X-Robots-Tag", value: "noindex, nofollow" });
      expect(robots()).toEqual({ rules: { userAgent: "*", disallow: "/" } });

      process.env.VERCEL_ENV = "production";
      h = (await config.headers!())[0]!.headers;
      expect(h.find((x) => x.key === "X-Robots-Tag")).toBeUndefined();
      expect(h.length).toBeGreaterThan(0);
      expect(robots()).toEqual({ rules: { userAgent: "*", allow: "/" } });
    } finally {
      if (original === undefined) delete process.env.VERCEL_ENV;
      else process.env.VERCEL_ENV = original;
    }
  });
});
