import type { NextConfig } from "next";
import { ENCABEZADOS_SEGURIDAD } from "./lib/seguridad";

const config: NextConfig = {
  // Los paquetes internos se consumen como TypeScript fuente (sin paso de build propio).
  transpilePackages: ["@vm/ui", "@vm/db", "@vm/reglas", "@vm/validacion"],
  poweredByHeader: false,
  reactStrictMode: true,
  // La CSP lleva un nonce por request: la arma proxy.ts. El resto de los encabezados son fijos y,
  // como X-Robots-Tag, van en todos los entornos.
  async headers() {
    return [{ source: "/:path*", headers: [...ENCABEZADOS_SEGURIDAD] }];
  },
};

export default config;
