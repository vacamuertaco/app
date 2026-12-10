import type { MetadataRoute } from "next";

/** El BackOffice no se indexa nunca: robots.txt bloquea todo, en todos los entornos. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
