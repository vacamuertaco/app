import { describe, expect, it } from "vitest";
import { mensajes, type Mensaje } from "./mensajes";

describe("catálogo de mensajes", () => {
  it("cada mensaje tiene texto y declara su fuente (PRD, diseño o propio)", () => {
    for (const [clave, m] of Object.entries<Mensaje>(mensajes)) {
      expect(m.texto.trim(), `${clave}: texto vacío`).not.toBe("");
      expect(m.fuente, `${clave}: falta la fuente`).toMatch(/^(PRD §\d+(\.\d+)*|Diseño \w+|Propio: .+)$/);
    }
  });

  it("los textos usan el voseo rioplatense (sin «ingrese», «escriba», «revise»)", () => {
    for (const m of Object.values<Mensaje>(mensajes)) {
      expect(m.texto).not.toMatch(/\b(ingrese|escriba|revise|intente|usted)\b/i);
    }
  });
});
