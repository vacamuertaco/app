import { describe, expect, it } from "vitest";
import { destinoBo, exigenciaDe } from "../lib/rutas";
import { ROLES_CON_ACCESO, puedeEntrar } from "../lib/roles";

describe("exigenciaDe: todo pide sesión y rol salvo lo listado", () => {
  it("las pantallas de ingreso, la sonda de salud y robots no piden nada", () => {
    for (const r of ["/bo/ingresar", "/recuperar", "/nueva-contrasena", "/auth/callback", "/auth/salir", "/api/v1/salud", "/robots.txt"]) {
      expect(exigenciaDe(r), r).toBe("ninguna");
      expect(exigenciaDe(`${r}/`), `${r}/`).toBe("ninguna");
    }
  });

  it("acceso denegado pide sesión, no rol", () => {
    expect(exigenciaDe("/acceso-denegado")).toBe("sesion");
  });

  it("lo demás (conocido o no) pide rol de BackOffice", () => {
    for (const r of ["/", "/bo", "/bo/", "/bo/contrasena", "/bo/notas", "/api/v1/otra", "/ingresar", "/bo/ingresar/otra", "/auth/otra", "/api/v1/salud/x", "/cualquiera"]) {
      expect(exigenciaDe(r), r).toBe("backoffice");
    }
  });
});

describe("destinoBo: next solo vuelve al BackOffice", () => {
  it("acepta rutas de /bo", () => {
    expect(destinoBo("/bo")).toBe("/bo");
    expect(destinoBo("/bo/")).toBe("/bo");
    expect(destinoBo("/bo/contrasena")).toBe("/bo/contrasena");
    expect(destinoBo("/bo/notas/nueva?x=1")).toBe("/bo/notas/nueva");
  });

  it("todo lo demás va a /bo (sin redirección abierta)", () => {
    for (const v of [
      undefined,
      null,
      "",
      "https://malo.test",
      "//malo.test",
      "/\\malo.test",
      "/bo//malo.test",
      "/bo/../cuenta",
      "/cuenta",
      "/ingresar",
      "/bo/ingresar",
      "/bo/ingresar?x=1",
      "bo",
      "/bo\n/x",
      "/BO",
      ["/bo"],
      "/bo/" + "a".repeat(300),
    ]) {
      expect(destinoBo(v), String(v)).toBe("/bo");
    }
  });
});

describe("roles", () => {
  it("hoy solo entra el SuperAdmin", () => {
    expect(ROLES_CON_ACCESO).toEqual(["superadmin"]);
    expect(puedeEntrar("superadmin")).toBe(true);
    for (const r of ["administrador", "moderador", "finanzas", "soporte", "", "SuperAdmin", null, undefined]) {
      expect(puedeEntrar(r as string | null | undefined), String(r)).toBe(false);
    }
  });
});
