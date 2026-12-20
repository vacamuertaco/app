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

describe("msgCon (T109)", () => {
  it("reemplaza las marcas con los valores y deja las que no tienen valor", async () => {
    const { msgCon } = await import("./mensajes");
    expect(msgCon("avisoRenovado", { titulo: "Chofer", fecha: "08/12/2026" })).toBe(
      "Renovaste «Chofer». Ahora vence el 08/12/2026.",
    );
    expect(msgCon("simpleDura", { n: 90 })).toBe("Dura 90 días");
    expect(msgCon("avisoRenovado", { titulo: "Chofer" })).toContain("{fecha}");
  });

  it("ningún texto del Simple dice que no vence (regla anterior a T109)", () => {
    for (const [clave, m] of Object.entries<Mensaje>(mensajes)) {
      if (clave.startsWith("simple") || clave.startsWith("emailSimple"))
        expect(m.texto, clave).not.toMatch(/no vence|sin vencimiento/i);
    }
  });
});
