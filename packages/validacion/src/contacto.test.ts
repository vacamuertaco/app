import { describe, expect, it } from "vitest";
import { esquemaContacto, validar, msg } from "./index";

const base = {
  nombre: "Martín",
  email: "Martin@Ejemplo.com ",
  motivo: "Consulta general",
  codigo: "",
  mensaje: "Hola, tengo una consulta.",
};

describe("esquemaContacto", () => {
  it("acepta datos válidos y normaliza email y código", () => {
    const r = validar(esquemaContacto, { ...base, codigo: " vm-2045 " });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.datos.email).toBe("martin@ejemplo.com");
      expect(r.datos.codigo).toBe("VM-2045");
    }
  });
  it("pide nombre, email válido y mensaje", () => {
    const r = validar(esquemaContacto, { ...base, nombre: " ", email: "martin@", mensaje: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores.nombre).toBe(msg("contactoNombreObligatorio"));
      expect(r.errores.email).toBe(msg("emailFormato"));
      expect(r.errores.mensaje).toBe(msg("contactoMensajeObligatorio"));
    }
  });
  it("rechaza motivos fuera de la lista y códigos con caracteres raros", () => {
    const r = validar(esquemaContacto, { ...base, motivo: "Spam", codigo: "<script>" });
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.errores.motivo).toBe(msg("contactoMotivo"));
      expect(r.errores.codigo).toBe(msg("contactoCodigo"));
    }
  });
  it("limita el largo del mensaje", () => {
    const r = validar(esquemaContacto, { ...base, mensaje: "a".repeat(2001) });
    expect(r.ok).toBe(false);
  });
});
