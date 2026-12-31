import type { NextConfig } from "next";
import { ENCABEZADOS_SEGURIDAD } from "./lib/seguridad";
import { encabezadosIndexacion } from "./lib/indexacion";

const config: NextConfig = {
  // Los paquetes internos se consumen como TypeScript fuente (sin paso de build propio).
  transpilePackages: ["@vm/ui", "@vm/db", "@vm/reglas", "@vm/validacion"],
  poweredByHeader: false,
  reactStrictMode: true,
  // La barra final la normaliza proxy.ts: /empleo/… y /notas/… la llevan; el resto, no.
  skipTrailingSlashRedirect: true,
  // El logo de «Mi empresa» llega por server action: hasta 2 MB más el envoltorio del formulario.
  // El tamaño real se valida en el servidor (prepararLogo) y el bucket repite el límite.
  experimental: { serverActions: { bodySizeLimit: "3mb" } },
  async redirects() {
    return [
      { source: "/empleos", destination: "/empleo/ofertas/", permanent: true },
      // Temporal (307) a propósito: se denuncia desde el pie de cada aviso y todavía no hay página propia.
      { source: "/denunciar", destination: "/preguntas-frecuentes#reportar", permanent: false },
    ];
  },
  // La CSP lleva un nonce por request: la arma proxy.ts. El resto de los encabezados son fijos.
  // Fuera de producción (VERCEL_ENV !== "production") se suma X-Robots-Tag: noindex, nofollow.
  async headers() {
    return [
      { source: "/:path*", headers: [...ENCABEZADOS_SEGURIDAD, ...encabezadosIndexacion(process.env.VERCEL_ENV)] },
    ];
  },
};

export default config;
