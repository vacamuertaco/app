import { describe, expect, it } from "vitest";
import {
  contrasenaCumpleReglas,
  cuitValido,
  esquemaCambiarContrasena,
  esquemaIngreso,
  esquemaIngresoBo,
  esquemaNuevaContrasena,
  esquemaRecuperar,
  esquemaRegistro,
  normalizarCuit,
  reglasContrasena,
  validar,
} from "./cuenta";
import { msg } from "./mensajes";

const registroValido = {
  tipo: "particular",
  nombre: "  Ana   Pérez ",
  razonSocial: "",
  cuit: "",
  email: "  Ana.Perez@Example.COM ",
  contrasena: "Neuquen2026",
  aceptaTerminos: "on",
};

describe("contraseña (8 o más, con letra y número)", () => {
  it.each([
    ["Neuquen2026", true],
    ["añelo2026", true],
    ["abcdefgh", false],
    ["12345678", false],
    ["abc123", false],
    ["", false],
  ])("%j → %s", (pw, ok) => {
    expect(contrasenaCumpleReglas(pw)).toBe(ok);
  });

  it("informa cada regla por separado (para la lista visible del diseño)", () => {
    expect(reglasContrasena("clave")).toEqual({ largo: false, numero: false, letra: true });
    expect(reglasContrasena("Neuquen2026")).toEqual({ largo: true, numero: true, letra: true });
  });
});

describe("CUIT", () => {
  it("normaliza guiones y espacios", () => {
    expect(normalizarCuit("20-12345678-6")).toBe("20123456786");
    expect(normalizarCuit(" 20 12345678 6 ")).toBe("20123456786");
  });

  it.each([
    ["20123456786", true],
    ["30500010912", true], // CUIT real conocido (ANSES)
    ["20123456780", false],
    ["2012345678", false],
    ["2012345678a", false],
  ])("%s → %s", (cuit, ok) => {
    expect(cuitValido(cuit)).toBe(ok);
  });
});

describe("crear cuenta", () => {
  it("acepta un particular y normaliza los datos", () => {
    const r = validar(esquemaRegistro, registroValido);
    expect(r).toEqual({
      ok: true,
      datos: {
        tipo: "particular",
        nombre: "Ana Pérez",
        razonSocial: null,
        cuit: null,
        email: "ana.perez@example.com",
        contrasena: "Neuquen2026",
      },
    });
  });

  it("un particular no guarda razón social ni CUIT aunque los mande", () => {
    const r = validar(esquemaRegistro, { ...registroValido, razonSocial: "X SA", cuit: "20123456786" });
    expect(r.ok && r.datos.razonSocial === null && r.datos.cuit === null).toBe(true);
  });

  it("una empresa necesita razón social; el CUIT es opcional", () => {
    const sinRazon = validar(esquemaRegistro, { ...registroValido, tipo: "empresa" });
    expect(sinRazon).toEqual({ ok: false, errores: { razonSocial: msg("razonSocialObligatoria") } });
    const sinCuit = validar(esquemaRegistro, { ...registroValido, tipo: "empresa", razonSocial: "Logística del Sur SRL" });
    expect(sinCuit.ok && sinCuit.datos.cuit === null).toBe(true);
  });

  it("valida el CUIT de una empresa: largo y dígito verificador", () => {
    const base = { ...registroValido, tipo: "empresa", razonSocial: "Logística del Sur SRL" };
    expect(validar(esquemaRegistro, { ...base, cuit: "20-1234567" })).toEqual({
      ok: false,
      errores: { cuit: msg("cuitLargo") },
    });
    expect(validar(esquemaRegistro, { ...base, cuit: "20-12345678-0" })).toEqual({
      ok: false,
      errores: { cuit: msg("cuitInvalido") },
    });
    const ok = validar(esquemaRegistro, { ...base, cuit: "20-12345678-6" });
    expect(ok.ok && ok.datos.cuit).toBe("20123456786");
  });

  it("informa TODOS los errores a la vez, incluidos los que dependen de otro campo", () => {
    const r = validar(esquemaRegistro, {
      tipo: "empresa",
      nombre: "",
      razonSocial: "",
      cuit: "",
      email: "no-es-email",
      contrasena: "corta",
      aceptaTerminos: undefined,
    });
    expect(r).toEqual({
      ok: false,
      errores: {
        nombre: msg("nombreObligatorio"),
        razonSocial: msg("razonSocialObligatoria"),
        email: msg("emailFormato"),
        contrasena: msg("contrasenaReglas"),
        aceptaTerminos: msg("terminosObligatorio"),
      },
    });
  });

  it("exige aceptar Términos y Privacidad", () => {
    const r = validar(esquemaRegistro, { ...registroValido, aceptaTerminos: undefined });
    expect(r).toEqual({ ok: false, errores: { aceptaTerminos: msg("terminosObligatorio") } });
  });

  it("rechaza contraseñas de más de 72 caracteres (límite de Supabase Auth)", () => {
    const r = validar(esquemaRegistro, { ...registroValido, contrasena: "a1".repeat(37) });
    expect(r).toEqual({ ok: false, errores: { contrasena: msg("contrasenaLarga") } });
  });
});

describe("ingresar", () => {
  it("solo exige email válido y contraseña (no revela las reglas)", () => {
    expect(validar(esquemaIngreso, { email: "ana@example.com", contrasena: "x" }).ok).toBe(true);
    expect(validar(esquemaIngreso, { email: "", contrasena: "" })).toEqual({
      ok: false,
      errores: { email: msg("emailObligatorio"), contrasena: msg("contrasenaObligatoria") },
    });
  });

  it("valores que no son texto cuentan como vacíos", () => {
    expect(validar(esquemaIngreso, { email: 123, contrasena: null }).ok).toBe(false);
  });
});

describe("recuperar contraseña", () => {
  it("usa los mensajes del diseño", () => {
    expect(validar(esquemaRecuperar, { email: "" })).toEqual({
      ok: false,
      errores: { email: msg("emailCuentaObligatorio") },
    });
    expect(validar(esquemaRecuperar, { email: "martin.gomez@" })).toEqual({
      ok: false,
      errores: { email: msg("emailCuentaFormato") },
    });
  });

  it("el email exige un dominio de al menos 2 letras (PRD §12)", () => {
    expect(validar(esquemaRecuperar, { email: "a@b.c" }).ok).toBe(false);
    expect(validar(esquemaRecuperar, { email: "a@b.co" }).ok).toBe(true);
  });
});

describe("contraseña nueva", () => {
  it("exige las reglas y que coincidan", () => {
    expect(validar(esquemaNuevaContrasena, { contrasena: "Neuquen2026", repetir: "Neuquen2026" }).ok).toBe(true);
    expect(validar(esquemaNuevaContrasena, { contrasena: "Neuquen2026", repetir: "Neuquen2025" })).toEqual({
      ok: false,
      errores: { repetir: msg("contrasenasNoCoinciden") },
    });
    expect(validar(esquemaNuevaContrasena, { contrasena: "clave", repetir: "clave1" })).toEqual({
      ok: false,
      errores: { contrasena: msg("contrasenaReglas"), repetir: msg("contrasenasNoCoinciden") },
    });
  });
});

describe("ingresar al BackOffice", () => {
  it("normaliza el email y exige la contraseña", () => {
    const r = validar(esquemaIngresoBo, { email: "  Admin@Example.COM ", contrasena: "cualquiera" });
    expect(r).toEqual({ ok: true, datos: { email: "admin@example.com", contrasena: "cualquiera" } });
  });

  it("email vacío o inválido: mensaje del diseño", () => {
    for (const email of ["", "   ", "sin-arroba", "a@b"]) {
      const r = validar(esquemaIngresoBo, { email, contrasena: "x" });
      expect(r).toEqual({ ok: false, errores: { email: msg("boEmailInvalido") } });
    }
  });

  it("contraseña vacía: mensaje del diseño", () => {
    expect(validar(esquemaIngresoBo, { email: "a@b.co", contrasena: "" })).toEqual({
      ok: false,
      errores: { contrasena: msg("boContrasenaObligatoria") },
    });
  });

  it("no aplica las reglas de contraseña nueva: una contraseña vieja y corta pasa la validación", () => {
    expect(validar(esquemaIngresoBo, { email: "a@b.co", contrasena: "abc" }).ok).toBe(true);
  });

  it("una contraseña absurdamente larga se rechaza con el mensaje genérico de credenciales", () => {
    const r = validar(esquemaIngresoBo, { email: "a@b.co", contrasena: "a".repeat(5000) });
    expect(r).toEqual({ ok: false, errores: { contrasena: msg("boCredenciales") } });
  });
});

describe("cambiar la contraseña desde el BackOffice", () => {
  const valido = { actual: "VieJa2026x", contrasena: "Nueva2026x", repetir: "Nueva2026x" };

  it("acepta una nueva válida, distinta de la actual y repetida igual", () => {
    expect(validar(esquemaCambiarContrasena, valido).ok).toBe(true);
  });

  it("exige la contraseña actual", () => {
    expect(validar(esquemaCambiarContrasena, { ...valido, actual: "" })).toEqual({
      ok: false,
      errores: { actual: msg("boContrasenaActualObligatoria") },
    });
  });

  it("la nueva tiene que cumplir las reglas", () => {
    const r = validar(esquemaCambiarContrasena, { ...valido, contrasena: "corta1", repetir: "corta1" });
    expect(r).toEqual({ ok: false, errores: { contrasena: msg("contrasenaReglas") } });
  });

  it("la nueva no puede ser igual a la actual", () => {
    const r = validar(esquemaCambiarContrasena, { actual: "Misma2026x", contrasena: "Misma2026x", repetir: "Misma2026x" });
    expect(r).toEqual({ ok: false, errores: { contrasena: msg("contrasenaIgualAnterior") } });
  });

  it("repetir tiene que coincidir", () => {
    const r = validar(esquemaCambiarContrasena, { ...valido, repetir: "Otra2026xx" });
    expect(r).toEqual({ ok: false, errores: { repetir: msg("contrasenasNoCoinciden") } });
  });
});
