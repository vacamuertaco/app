import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest, NextResponse } from "next/server";

/*
 * proxy.ts es la primera barrera del BackOffice: sin sesión → ingreso; con sesión y sin rol →
 * acceso denegado; solo con rol SuperAdmin pasa. Se prueba con el rol que devuelve la base
 * (public.mi_rol_bo), nunca con user_metadata.
 */

const sesion = vi.hoisted(() => ({
  usuario: null as null | { id: string; activado: boolean },
  rol: null as string | null,
  errorRol: false,
  consultas: 0,
}));

vi.mock("@vm/db/next", () => ({
  refrescarSesionConUsuario: async (request: NextRequest, encabezados: Headers) => ({
    respuesta: NextResponse.next({ request: { headers: encabezados ?? request.headers } }),
    usuario: sesion.usuario,
    db: sesion.usuario ? {} : null,
  }),
  rolBackoffice: async () => {
    sesion.consultas++;
    return { rol: sesion.rol, error: sesion.errorRol };
  },
}));

const { proxy, config } = await import("../proxy");

function pedir(ruta: string, init?: { method?: string; headers?: Record<string, string> }) {
  return proxy(new NextRequest(new URL(ruta, "https://admin.ejemplo.test"), init));
}
const destino = (r: Response) => {
  const l = r.headers.get("location");
  return l ? new URL(l) : null;
};

beforeEach(() => {
  sesion.usuario = null;
  sesion.rol = null;
  sesion.errorRol = false;
  sesion.consultas = 0;
});

describe("proxy: sin sesión", () => {
  it.each(["/bo", "/bo/contrasena", "/bo/lo-que-sea", "/otra-cosa", "/api/v1/otra"])(
    "%s no se ve: va al ingreso",
    async (ruta) => {
      const r = await pedir(ruta);
      if (ruta.startsWith("/api/")) {
        expect(r.status).toBe(401);
        return;
      }
      expect(r.status).toBe(307);
      expect(destino(r)?.pathname).toBe("/ingresar");
    },
  );

  it("conserva la ruta pedida en next", async () => {
    expect(destino(await pedir("/bo/contrasena"))?.searchParams.get("next")).toBe("/bo/contrasena");
  });

  it("no consulta el rol si no hay sesión", async () => {
    await pedir("/bo");
    expect(sesion.consultas).toBe(0);
  });

  it("la raíz también pide ingresar", async () => {
    expect(destino(await pedir("/"))?.pathname).toBe("/ingresar");
  });

  it.each(["/ingresar", "/recuperar", "/nueva-contrasena", "/auth/callback", "/auth/salir", "/api/v1/salud", "/robots.txt"])(
    "%s se puede abrir sin sesión",
    async (ruta) => {
      const r = await pedir(ruta);
      expect(r.headers.get("location")).toBeNull();
      expect(r.status).toBe(200);
    },
  );

  it("/acceso-denegado pide sesión", async () => {
    expect(destino(await pedir("/acceso-denegado"))?.pathname).toBe("/ingresar");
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

  it("un rol que no es SuperAdmin tampoco entra (hoy solo superadmin)", async () => {
    for (const rol of ["administrador", "moderador", "finanzas", "soporte", "", "SUPERADMIN"]) {
      sesion.rol = rol;
      expect(destino(await pedir("/bo"))?.pathname, rol).toBe("/acceso-denegado");
    }
  });
});

describe("proxy: con rol de SuperAdmin", () => {
  beforeEach(() => {
    sesion.usuario = { id: "admin", activado: true };
    sesion.rol = "superadmin";
  });

  it.each(["/bo", "/bo/contrasena", "/bo/futuro/ruta"])("%s pasa", async (ruta) => {
    const r = await pedir(ruta);
    expect(r.status).toBe(200);
    expect(r.headers.get("location")).toBeNull();
  });

  it("la verificación del rol corre en cada request", async () => {
    await pedir("/bo");
    await pedir("/bo");
    await pedir("/bo/contrasena", { headers: { "next-router-prefetch": "1", purpose: "prefetch" } });
    expect(sesion.consultas).toBe(3);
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

describe("proxy: encabezados", () => {
  it("toda respuesta (pasa, redirige o rechaza) lleva CSP con nonce, noindex y sin caché", async () => {
    const respuestas = [
      await pedir("/ingresar"),
      await pedir("/bo"), // redirige
      await pedir("/api/v1/otra"), // 401
    ];
    sesion.usuario = { id: "admin", activado: true };
    sesion.rol = "superadmin";
    respuestas.push(await pedir("/bo"));
    sesion.errorRol = true;
    respuestas.push(await pedir("/bo")); // 503
    for (const r of respuestas) {
      expect(r.headers.get("content-security-policy")).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
      expect(r.headers.get("x-robots-tag")).toBe("noindex, nofollow, noarchive, nosnippet");
      expect(r.headers.get("cache-control")).toContain("no-store");
    }
  });

  it("el nonce cambia en cada request", async () => {
    const a = (await pedir("/ingresar")).headers.get("content-security-policy");
    const b = (await pedir("/ingresar")).headers.get("content-security-policy");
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
    expect(regla.test("/ingresar")).toBe(true);
    expect(regla.test("/_next/static/chunk.js")).toBe(false);
    expect(regla.test("/logo.png")).toBe(false);
  });
});
