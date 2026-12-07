import type { MetadataRoute } from "next";

/**
 * Indexación por entorno: solo el deploy de producción de Vercel (VERCEL_ENV=production) se deja
 * indexar. Preview, desarrollo y cualquier entorno sin VERCEL_ENV (local, CI) quedan fuera de los
 * buscadores con X-Robots-Tag y un robots.txt que bloquea todo.
 */
export function esProduccion(vercelEnv: string | undefined = process.env.VERCEL_ENV): boolean {
  return vercelEnv === "production";
}

export function encabezadosIndexacion(vercelEnv?: string): { key: string; value: string }[] {
  return esProduccion(vercelEnv) ? [] : [{ key: "X-Robots-Tag", value: "noindex, nofollow" }];
}

export function reglasRobots(vercelEnv?: string): MetadataRoute.Robots {
  return esProduccion(vercelEnv)
    ? { rules: { userAgent: "*", allow: "/" } }
    : { rules: { userAgent: "*", disallow: "/" } };
}
