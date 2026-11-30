import type { NextConfig } from "next";

const config: NextConfig = {
  // Los paquetes internos se consumen como TypeScript fuente (sin paso de build propio).
  transpilePackages: ["@vm/ui", "@vm/db", "@vm/reglas", "@vm/validacion"],
  poweredByHeader: false,
  reactStrictMode: true,
};

export default config;
