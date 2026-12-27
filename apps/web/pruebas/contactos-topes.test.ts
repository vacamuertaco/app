import { describe, expect, it, vi } from "vitest";

/*
 * T61/T62 · Topes diarios de consultas y postulaciones (ventana de 24 h). Los números están en un
 * solo lugar (`lib/contactos/topes.ts`) y el limitador existente los usa, además de los límites por
 * hora. La clave es el HMAC de la IP o del correo: la tabla no guarda nada en claro.
 */

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-forwarded-for": "203.0.113.9" }) }));
const base = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: () => ({ rpc: base.rpc }) }));
process.env.SUPABASE_SERVICE_ROLE_KEY = "clave-de-prueba-solo-para-tests";
process.env.NEXT_PUBLIC_SUPABASE_URL = "https://prueba.supabase.test";

const { LIMITES, claveLimite, consumirLimite } = await import("../lib/cuenta/limitador");
const { TOPES_DIARIOS_CONTACTO } = await import("../lib/contactos/topes");

describe("topes diarios de contactos", () => {
  it("20 envíos por día por IP, 10 por correo y 100 confirmaciones por día en total", () => {
    expect(TOPES_DIARIOS_CONTACTO).toEqual({ ventana: 24 * 60 * 60, porIp: 20, porEmail: 10, confirmaciones: 100 });
  });

  it("el limitador existente los aplica, aparte de los límites por hora (que siguen igual)", () => {
    expect(LIMITES.contacto_enviar_ip_dia).toEqual({ maximo: 20, ventana: 86_400 });
    expect(LIMITES.contacto_enviar_email_dia).toEqual({ maximo: 10, ventana: 86_400 });
    expect(LIMITES.contacto_enviar_ip).toEqual({ maximo: 10, ventana: 3_600 });
    expect(LIMITES.contacto_enviar_email).toEqual({ maximo: 5, ventana: 3_600 });
  });

  it("los nombres de las acciones caben en la tabla del limitador", () => {
    for (const accion of Object.keys(LIMITES)) expect(accion).toMatch(/^[a-z_]{3,40}$/);
  });

  it("consume el contador de la base con la ventana de 24 h y una clave que no es la IP ni el correo en claro", async () => {
    base.rpc.mockResolvedValue({ data: [{ permitido: false, reintentar_en: 5000 }], error: null });
    const clave = claveLimite("lucia@ejemplo.com");
    expect(clave).not.toContain("lucia");
    const r = await consumirLimite("contacto_enviar_email_dia", clave);
    expect(r).toEqual({ permitido: false, reintentarEn: 5000 });
    expect(base.rpc).toHaveBeenCalledWith("consumir_limite", {
      p_clave: clave,
      p_accion: "contacto_enviar_email_dia",
      p_maximo: 10,
      p_ventana_segundos: 86_400,
    });
    base.rpc.mockClear();
    await consumirLimite("contacto_enviar_ip_dia", claveLimite("203.0.113.9"));
    expect(base.rpc.mock.calls[0]![1]).toMatchObject({ p_maximo: 20, p_ventana_segundos: 86_400 });
  });
});
