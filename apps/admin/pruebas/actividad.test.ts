import { describe, expect, it, vi } from "vitest";

vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "clave-de-prueba-generada");
const { COOKIE_ACTIVIDAD, RENOVAR_CADA_SEGUNDOS, leerActividad, opcionesCookieActividad, valorActividad } = await import(
  "../lib/actividad"
);
const { INACTIVIDAD_SEGUNDOS, OPCIONES_SESION_BO } = await import("../lib/roles");

const HORA = 3600_000;
const T0 = Date.UTC(2026, 11, 10, 12, 0, 0);

describe("inactividad de la sesión del BackOffice", () => {
  it("son 8 horas, como pide el PRD, en la cookie de actividad y en la de Supabase", () => {
    expect(INACTIVIDAD_SEGUNDOS).toBe(8 * 3600);
    expect(OPCIONES_SESION_BO.maxAge).toBe(8 * 3600);
    expect(opcionesCookieActividad()).toMatchObject({ httpOnly: true, sameSite: "lax", path: "/", maxAge: 8 * 3600 });
    expect(COOKIE_ACTIVIDAD).toBe("vm_bo_act");
  });

  it("recién puesta: vigente y todavía no hace falta renovarla", () => {
    expect(leerActividad(valorActividad(T0), T0)).toEqual({ vigente: true, renovar: false });
    expect(leerActividad(valorActividad(T0), T0 + (RENOVAR_CADA_SEGUNDOS - 1) * 1000)).toEqual({ vigente: true, renovar: false });
  });

  it("pasado el minuto, se pide renovarla; hasta las 8 h sigue vigente", () => {
    expect(leerActividad(valorActividad(T0), T0 + RENOVAR_CADA_SEGUNDOS * 1000)).toEqual({ vigente: true, renovar: true });
    expect(leerActividad(valorActividad(T0), T0 + 7 * HORA + 59 * 60_000)).toEqual({ vigente: true, renovar: true });
    expect(leerActividad(valorActividad(T0), T0 + 8 * HORA)).toEqual({ vigente: true, renovar: true });
  });

  it("después de 8 h sin actividad: vencida", () => {
    expect(leerActividad(valorActividad(T0), T0 + 8 * HORA + 1000)).toEqual({ vigente: false });
    expect(leerActividad(valorActividad(T0), T0 + 30 * HORA)).toEqual({ vigente: false });
  });

  it("sin cookie, vacía, adulterada o de otro propósito: vencida", () => {
    const v = valorActividad(T0);
    const [cuerpo, firma] = v.split(".");
    const otro = Buffer.from(JSON.stringify({ t: Math.floor(T0 / 1000) + 99999, p: "actividad-bo", exp: 9999999999 })).toString("base64url");
    for (const malo of [undefined, "", "x", `${otro}.${firma}`, `${cuerpo}.`, `${v}.extra`, `${cuerpo}.${"a".repeat(firma!.length)}`]) {
      expect(leerActividad(malo, T0), String(malo)).toEqual({ vigente: false });
    }
  });
});
