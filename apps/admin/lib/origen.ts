import type { NextRequest } from "next/server";

/**
 * Origen público del BackOffice para los links de los emails. Sale SOLO de variables de entorno:
 * nunca del encabezado Host de la request.
 */
export function origenSitio(): string {
  const explicito = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (explicito) return explicito.replace(/\/+$/, "");
  if (process.env.VERCEL_ENV === "production" && process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  }
  const despliegue = process.env.VERCEL_BRANCH_URL || process.env.VERCEL_URL;
  if (despliegue) return `https://${despliegue}`;
  return "http://localhost:3001";
}

/** URL de /auth/callback a la que vuelven los links de los emails. Siempre lleva "?next=". */
export function urlRetorno(siguiente: string): string {
  return `${origenSitio()}/auth/callback?next=${encodeURIComponent(siguiente)}`;
}

/**
 * Defensa extra contra pedidos POST de otro sitio (CSRF): si el navegador manda `Origin`, tiene
 * que ser el del propio BackOffice. Sin `Origin` (curl, pruebas) se deja pasar: no hay cookie
 * ajena que abusar sin un navegador.
 */
export function origenPropio(request: NextRequest): boolean {
  const origen = request.headers.get("origin");
  if (!origen) return true;
  try {
    return new URL(origen).host === (request.headers.get("host") ?? request.nextUrl.host);
  } catch {
    return false;
  }
}
