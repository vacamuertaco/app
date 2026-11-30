import { describe, expect, it } from "vitest";
import { mensajes, type MensajePRD } from "./mensajes";

describe("catálogo de mensajes del PRD", () => {
  it("cada mensaje cita su sección del PRD y tiene texto", () => {
    for (const [clave, m] of Object.entries<MensajePRD>(mensajes)) {
      expect(m.texto.trim(), `${clave}: texto vacío`).not.toBe("");
      expect(m.prd, `${clave}: falta cita al PRD`).toMatch(/^§\d+(\.\d+)*$/);
    }
  });
});
