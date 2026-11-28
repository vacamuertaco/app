import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Criterio de aceptación: agregar una sección nueva (dato) no requiere tocar
 * packages/reglas. Garantía: el código de reglas no nombra secciones ni planes.
 */
describe("reglas no depende de secciones ni de nombres de plan", () => {
  const dir = dirname(fileURLToPath(import.meta.url));
  const fuentes = readdirSync(dir).filter((f) => f.endsWith(".ts") && !f.endsWith(".test.ts"));
  const prohibidos = /empleos|inmuebles|veh[ií]culos|servicios|simple|destacado|premium/i;

  it.each(fuentes)("%s no menciona secciones ni planes en código ejecutable", (archivo) => {
    const codigo = readFileSync(join(dir, archivo), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "") // comentarios de bloque
      .replace(/\/\/.*$/gm, ""); // comentarios de línea
    expect(codigo).not.toMatch(prohibidos);
  });
});
