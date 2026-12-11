import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

/*
 * No hay alta de usuarios desde el BackOffice: ni rutas de registro ni llamadas a la API de alta.
 * Las cuentas se crean fuera (cada persona crea la suya) y el rol lo da quien administra, por SQL.
 */
const RAIZ = join(__dirname, "..");

function archivos(dir: string, salida: string[] = []): string[] {
  for (const nombre of readdirSync(dir)) {
    if (["node_modules", ".next", "pruebas", "e2e"].includes(nombre)) continue;
    const ruta = join(dir, nombre);
    if (statSync(ruta).isDirectory()) archivos(ruta, salida);
    else salida.push(ruta);
  }
  return salida;
}

/** El código sin comentarios (los comentarios explican justamente lo que no se hace). */
const codigo = (f: string) => readFileSync(f, "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:])\/\/.*$/gm, "$1");

describe("sin registro", () => {
  const todos = archivos(join(RAIZ, "app")).concat(archivos(join(RAIZ, "lib")));

  it("no hay rutas de registro ni de alta", () => {
    const rutas = todos.map((f) => relative(RAIZ, f)).filter((f) => /(^|\/)(page|route)\.tsx?$/.test(f));
    expect(rutas.length).toBeGreaterThan(5);
    for (const r of rutas) expect(r, r).not.toMatch(/registr|crear-cuenta|crear|signup|sign-up|alta|invit|activar/i);
  });

  it("el código no da de alta usuarios ni hace OAuth", () => {
    for (const f of todos.filter((x) => /\.tsx?$/.test(x))) {
      const t = codigo(f);
      expect(t, f).not.toMatch(/\.signUp\(|signInWithOAuth|signInWithOtp|inviteUserByEmail|auth\.admin\.createUser|exchangeCodeForSession/);
      expect(t, f).not.toMatch(/getSession\(\)/);
    }
  });

  it("ninguna pantalla ofrece «crear cuenta»", () => {
    for (const f of todos.filter((x) => /\.tsx$/.test(x))) {
      expect(codigo(f), f).not.toMatch(/crear (tu )?cuenta|Creá tu cuenta|Registrate|Registrarme/i);
    }
  });

  it("la autorización sale solo de la base: nunca de user_metadata", () => {
    for (const f of todos.filter((x) => /\.tsx?$/.test(x))) {
      expect(codigo(f), f).not.toMatch(/user_metadata|app_metadata/);
    }
  });
});
