#!/usr/bin/env node
// Un solo comando: verifica entorno, instala, prepara .env.local y levanta web + admin.
//   corepack enable && pnpm arrancar
import { spawnSync, spawn } from "node:child_process";
import { copyFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = join(dirname(fileURLToPath(import.meta.url)), "..");
const paso = (t) => console.log(`\n▶ ${t}`);
const correr = (cmd, args) => {
  const r = spawnSync(cmd, args, { cwd: raiz, stdio: "inherit", shell: process.platform === "win32" });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const mayor = Number(process.versions.node.split(".")[0]);
if (mayor !== 22) {
  console.error(`Se requiere Node 22.x (detectado ${process.versions.node}). Ver .nvmrc.`);
  process.exit(1);
}

paso("Instalando dependencias");
correr("pnpm", ["install", "--frozen-lockfile"]);

paso("Preparando variables de entorno");
for (const app of ["web", "admin"]) {
  const destino = join(raiz, "apps", app, ".env.local");
  if (!existsSync(destino)) {
    copyFileSync(join(raiz, ".env.example"), destino);
    console.log(`  creado apps/${app}/.env.local (completá las claves de Supabase staging; ver docs/entornos.md)`);
  }
}

paso("Verificando tipos y compilando");
correr("pnpm", ["turbo", "run", "typecheck", "build"]);

paso("Levantando web (3000) y admin (3001)");
const dev = spawn("pnpm", ["turbo", "run", "dev"], {
  cwd: raiz,
  stdio: "inherit",
  shell: process.platform === "win32",
});
dev.on("exit", (code) => process.exit(code ?? 0));
