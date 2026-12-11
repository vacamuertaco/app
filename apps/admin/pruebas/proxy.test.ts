import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

/*
 * proxy.ts es la primera barrera del BackOffice: sin sesión → ingreso; con sesión y sin rol →
 * acceso denegado; con rol pero sin el código de dos pasos (aal1) → ingreso; solo con rol
 * SuperAdmin y aal2 pasa. Se prueba con lo que devuelve la base (public.mi_rol_bo y
 * mi_rol_bo_sin_mfa), nunca con user_metadata. También la inactividad de 8 horas.
 */

const sesion = vi.hoisted(() => ({
  usuario: null as null | { id: string; activado: boolean },
  /** Lo que devuelve mi_rol_bo(): solo con aal2. */
  rol: null as string | null,
  /** Lo que devuelve mi_rol_bo_sin_mfa(): con cualquier nivel. */
  rolSinMfa: null as string | null,
  errorRol: false,
  errorSinMfa: false,
  consultas: 0,
  consultasSinMfa: 0,
  signOut: vi.fn(async (..._a: unknown[]) => ({ error: null })),
}));

vi.mock("@vm/db/next", () => ({
  refrescarSesionConUsuario: async (request: NextRequest, encabezados: Headers) => ({
    respuesta: NextResponse.next({ request: { headers: encabezados ?? request.headers } }),
    usuario: sesion.usuario,
    db: sesion.usuario ? { auth: { signOut: sesion.signOut } } : null,
  }),
  rolBackoffice: async () => {
    sesion.consultas++;
    return { rol: sesion.rol, error: sesion.errorRol };
  },
  rolBackofficeSinMfa: async () => {
    sesion.consultasSinMfa++;
    return { rol: sesion.rolSinMfa, error: sesion.errorSinMfa };
  },
}));

const { proxy, config } = await import("../proxy");
const { COOKIE_ACTIVIDAD, valorActividad } = await import("../lib/actividad");

const BASE = "https://admin.ejemplo.test";
const HORA = 3600 * 1000;

/** Request con la cookie de actividad de hace `haceMs` (por defecto, recién). */
function pedir(ruta: string, init?: { method?: string; headers?: Record<string, string>; actividad?: number | null }) {
  const headers = { ...(init?.headers ?? {}) } as Record<string, string>;
  const hace = init?.actividad === undefined ? 0 : init.actividad;
  if (hace !== null && sesion.usuario) headers.cookie = `${COOKIE_ACTIVIDAD}=${valorActividad(Date.now() - hace)}`;
  return proxy(new NextRequest(new URL(ruta, BASE), { method: init?.method, headers }));
}
const destino = (r: Response) => {
  const l = r.headers.get("location");
  return l ? new URL(l) : null;
};

beforeEach(() => {
  sesion.usuario = null;
  sesion.rol = null;
  sesion.rolSinMfa = null;
  sesion.errorRol = false;
  sesion.errorSinMfa = false;
  sesion.consultas = 0;
  sesion.consultasSinMfa = 0;
  sesion.signOut.mockClear();
});

describe("proxy: sin sesión", () => {
  it.each(["/bo", "/bo/contrasena", "/bo/lo-que-sea", "/otra-cosa", "/ingresar", "/api/v1/otra"])(
    "%s no se ve: va al ingreso (/bo/ingresar)",
    async (ruta) => {
      const r = await pedir(ruta);
      if (ruta.startsWith("/api/")) {
        expect(r.status).toBe(401);
        return;
      }
      expect(r.status).toBe(307);
      expect(destino(r)?.pathname).toBe("/bo/ingresar");
    },
  );

  it("conserva la ruta pedida en next", async () => {
    expect(destino(await pedir("/bo/contrasena"))?.searchParams.get("next")).toBe("/bo/contrasena");
  });

  it("no consulta el rol si no hay sesión", async () => {
    await pedir("/bo");
    expect(sesion.consultas).toBe(0);
    expect(sesion.consultasSinMfa).toBe(0);
  });

  it("la raíz también pide ingresar", async () => {
    expect(destino(await pedir("/"))?.pathname).toBe("/bo/ingresar");
  });

  it.each(["/bo/ingresar", "/recuperar", "/nueva-contrasena", "/auth/callback", "/auth/salir", "/api/v1/salud", "/robots.txt"])(
    "%s se puede abrir sin sesión",
    async (ruta) => {
      const r = await pedir(ruta);
      expect(r.headers.get("location")).toBeNull();
      expect(r.status).toBe(200);
    },
  );

  it("/acceso-denegado pide sesión", async () => {
    expect(destino(await pedir("/acceso-denegado"))?.pathname).toBe("/bo/ingresar");
  });
});

describe("proxy: con sesión pero sin rol de BackOffice", () => {
  beforeEach(() => {
    sesion.usuario = { id: "anunciante", activado: true };
  });

  it.each(["/bo", "/bo/contrasena", "/otra-cosa"])("%s va a acceso denegado", async (ruta) => {
    const r = await pedir(ruta);
    expect(r.status).toBe(307);
    expect(destino(r)?.pathname).toBe("/acceso-denegado");
  });

  it("la API responde 403 (no redirige)", async () => {
    expect((await pedir("/api/v1/otra")).status).toBe(403);
  });

  it("puede ver la pantalla de acceso denegado y salir", async () => {
    expect((await pedir("/acceso-denegado")).headers.get("location")).toBeNull();
    expect((await pedir("/auth/salir", { method: "POST" })).headers.get("location")).toBeNull();
    expect(sesion.consultas).toBe(0);
  });

  it("un rol que no es SuperAdmin tampoco entra (hoy solo superadmin), ni con aal1 ni con aal2", async () => {
    for (const rol of ["administrador", "moderador", "finanzas", "soporte", "", "SUPERADMIN"]) {
      sesion.rol = null;
      sesion.rolSinMfa = rol;
      expect(destino(await pedir("/bo"))?.pathname, `aal1 ${rol}`).toBe("/acceso-denegado");
      sesion.rol = rol;
      expect(destino(await pedir("/bo"))?.pathname, `aal2 ${rol}`).toBe("/acceso-denegado");
    }
  });
});

describe("proxy: verificación en dos pasos pendiente (aal1)", () => {
  beforeEach(() => {
    sesion.usuario = { id: "admin", activado: true };
    sesion.rol = null; // mi_rol_bo() no responde sin aal2
    sesion.rolSinMfa = "superadmin";
  });

  it.each(["/bo", "/bo/contrasena", "/bo/futuro/ruta", "/otra-cosa"])("%s no pasa con solo la contraseña: va al ingreso", async (ruta) => {
    const r = await pedir(ruta);
    expect(r.status).toBe(307);
    expect(destino(r)?.pathname).toBe("/bo/ingresar");
  });

  it("la API responde 401 con el motivo", async () => {
    const r = await pedir("/api/v1/otra");
    expect(r.status).toBe(401);
    expect(await r.json()).toEqual({ error: "mfa_requerida" });
  });

  it("el ingreso, la salida y acceso denegado siguen disponibles", async () => {
    for (const ruta of ["/bo/ingresar", "/auth/salir", "/acceso-denegado", "/recuperar"]) {
      const r = await pedir(ruta, { method: ruta === "/auth/salir" ? "POST" : "GET" });
      expect(r.headers.get("location"), ruta).toBeNull();
    }
  });

  it("si no se puede saber el rol sin MFA, se niega (503)", async () => {
    sesion.errorSinMfa = true;
    expect((await pedir("/bo")).status).toBe(503);
  });
});

describe("proxy: con rol de SuperAdmin y aal2", () => {
  beforeEach(() => {
    sesion.usuario = { id: "admin", activado: true };
    sesion.rol = "superadmin";
    sesion.rolSinMfa = "superadmin";
  });

  it.each(["/bo", "/bo/contrasena", "/bo/futuro/ruta"])("%s pasa", async (ruta) => {
    const r = await pedir(ruta);
    expect(r.status).toBe(200);
    expect(r.headers.get("location")).toBeNull();
  });

  it("la verificación del rol corre en cada request (con una sola consulta)", async () => {
    await pedir("/bo");
    await pedir("/bo");
    await pedir("/bo/contrasena", { headers: { "next-router-prefetch": "1", purpose: "prefetch" } });
    expect(sesion.consultas).toBe(3);
    expect(sesion.consultasSinMfa).toBe(0);
  });
});

describe("proxy: si no se puede verificar el rol, se niega", () => {
  it("503 y no deja pasar", async () => {
    sesion.usuario = { id: "admin", activado: true };
    sesion.rol = "superadmin";
    sesion.errorRol = true;
    const r = await pedir("/bo");
    expect(r.status).toBe(503);
    expect(await r.text()).not.toContain("Backoffice");
    expect((await pedir("/api/v1/otra")).status).toBe(503);
  });
});

describe("proxy: inactividad de 8 horas", () => {
  beforeEach(() => {
    sesion.usuario = { id: "admin", activado: true };
    sesion.rol = "superadmin";
  });

  it("con actividad reciente pasa y no reescribe la cookie", async () => {
    const r = await pedir("/bo", { actividad: 5 * 1000 });
    expect(r.status).toBe(200);
    expect(r.cookies.get(COOKIE_ACTIVIDAD)).toBeUndefined();
  });

  it("con actividad de hace más de un minuto la renueva (firmada, HttpOnly, 8 h)", async () => {
    const r = await pedir("/bo", { actividad: 5 * 60 * 1000 });
    const c = r.cookies.get(COOKIE_ACTIVIDAD);
    expect(c?.value).toBeTruthy();
    expect(c?.httpOnly).toBe(true);
    expect(c?.sameSite).toBe("lax");
    expect(c?.maxAge).toBe(8 * 3600);
  });

  it("a las 7 h 59 min de inactividad todavía pasa", async () => {
    expect((await pedir("/bo", { actividad: 8 * HORA - 60 * 1000 })).status).toBe(200);
  });

  it("pasadas 8 h: cierra la sesión en Auth, borra las cookies y va al ingreso (sin consultar el rol)", async () => {
    const r = await pedir("/bo", { actividad: 8 * HORA + 1000, headers: { cookie: "sb-abc-auth-token=x" } });
    expect(sesion.signOut).toHaveBeenCalledWith({ scope: "global" });
    expect(r.status).toBe(303);
    expect(destino(r)?.pathname).toBe("/bo/ingresar");
    expect(sesion.consultas).toBe(0);
    expect(r.cookies.get(COOKIE_ACTIVIDAD)?.maxAge).toBe(0);
    expect(r.headers.get("content-security-policy")).toBeTruthy();
  });

  it("sin cookie de actividad (o alterada) la sesión se da por vencida", async () => {
    expect((await pedir("/bo", { actividad: null })).status).toBe(303);
    const r = await pedir("/bo", { headers: { cookie: `${COOKIE_ACTIVIDAD}=${valorActividad().slice(0, -3)}abc` }, actividad: null });
    expect(r.status).toBe(303);
  });

  it("vencida también en las pantallas de ingreso y en la API", async () => {
    expect((await pedir("/bo/ingresar", { actividad: 9 * HORA })).status).toBe(303);
    const api = await pedir("/api/v1/otra", { actividad: 9 * HORA });
    expect(api.status).toBe(401);
    expect(await api.json()).toEqual({ error: "sesion_vencida" });
  });

  it("/auth/callback y /auth/salir corren aunque la sesión vieja haya vencido (el link del email no se pierde)", async () => {
    for (const ruta of ["/auth/callback", "/auth/salir"]) {
      const r = await pedir(ruta, { actividad: null });
      expect(r.headers.get("location"), ruta).toBeNull();
      expect(sesion.signOut).not.toHaveBeenCalled();
    }
  });

  it("si Auth no responde al revocar, igual se borran las cookies", async () => {
    sesion.signOut.mockRejectedValueOnce(new Error("sin red"));
    expect((await pedir("/bo", { actividad: null })).status).toBe(303);
  });
});

describe("proxy: encabezados", () => {
  it("toda respuesta (pasa, redirige o rechaza) lleva CSP con nonce, noindex y sin caché", async () => {
    const respuestas = [
      await pedir("/bo/ingresar"),
      await pedir("/bo"), // redirige
      await pedir("/api/v1/otra"), // 401
    ];
    sesion.usuario = { id: "admin", activado: true };
    sesion.rol = "superadmin";
    respuestas.push(await pedir("/bo"));
    respuestas.push(await pedir("/bo", { actividad: null })); // vencida
    sesion.errorRol = true;
    respuestas.push(await pedir("/bo")); // 503
    for (const r of respuestas) {
      expect(r.headers.get("content-security-policy")).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
      expect(r.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive, nosnippet");
      expect(r.headers.get("cache-control")).toContain("no-store");
    }
  });

  it("el nonce cambia en cada request", async () => {
    const a = (await pedir("/bo/ingresar")).headers.get("content-security-policy");
    const b = (await pedir("/bo/ingresar")).headers.get("content-security-policy");
    expect(a).not.toBe(b);
  });
});

describe("proxy: cobertura del matcher", () => {
  it("no excluye los prefetch (un encabezado no puede saltear la barrera)", () => {
    const m = config.matcher as unknown[];
    expect(m).toHaveLength(1);
    expect(typeof m[0]).toBe("string");
  });

  it("solo deja afuera los archivos estáticos", () => {
    const regla = new RegExp(`^${(config.matcher[0] as string).replace(/\\\\/g, "\\")}$`);
    expect(regla.test("/bo")).toBe(true);
    expect(regla.test("/api/v1/salud")).toBe(true);
    expect(regla.test("/bo/ingresar")).toBe(true);
    expect(regla.test("/_next/static/chunk.js")).toBe(false);
    expect(regla.test("/logo.png")).toBe(false);
  });
});
