import "server-only";

/**
 * Origen público del sitio para los links de los emails. Sale SOLO de variables de entorno: nunca
 * del encabezado Host de la request (un Host manipulado no puede desviar los links).
 */
export function origenSitio(): string {
  const explicito = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicito) return explicito.replace(/\/+$/, "");
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const despliegue = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  if (despliegue) return `https://${despliegue}`;
  return "http://localhost:3000";
}

/** URL de /auth/callback a la que vuelven los links de los emails. Siempre lleva "?next=". */
export function urlRetorno(siguiente: string): string {
  return `${origenSitio()}/auth/callback?next=${encodeURIComponent(siguiente)}`;
}
