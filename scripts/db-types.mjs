#!/usr/bin/env node
// Regenera packages/db/src/types.generated.ts desde STAGING (nunca desde producción).
// Requiere la CLI de Supabase y SUPABASE_ACCESS_TOKEN en el entorno:
//   SUPABASE_ACCESS_TOKEN=... pnpm db:types
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STAGING = "owbxcrdiqkikqzrarugs";
const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const r = spawnSync("pnpm", ["dlx", "supabase", "gen", "types", "typescript", "--project-id", STAGING, "--schema", "public"], {
  cwd: raiz,
  encoding: "utf8",
});
if (r.status !== 0) {
  console.error(r.stderr || "No se pudo generar los tipos (¿falta SUPABASE_ACCESS_TOKEN?).");
  process.exit(r.status ?? 1);
}
writeFileSync(join(raiz, "packages/db/src/types.generated.ts"), r.stdout);
console.log("Tipos regenerados desde staging.");
