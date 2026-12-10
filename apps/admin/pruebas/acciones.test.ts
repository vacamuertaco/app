import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * Server actions del BackOffice con mocks: ingreso (mensajes genéricos, límite, sin rol), recuperación
 * (misma respuesta exista o no la cuenta; el link solo sale para quien tiene rol), contraseña nueva y
 * cambio de contraseña.
 */

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw Object.assign(new Error("NEXT_REDIRECT"), { url });
  }),
}));

const m = vi.hoisted(() => ({
  limite: { permitido: true, reintentarEn: 0 },
  limitesPedidos: [] as string[],
  reiniciados: [] as string[],
  signIn: vi.fn(),
  signOut: vi.fn(async () => ({ error: null })),
  reset: vi.fn(async () => ({ error: null as null | { status?: number; code?: string } })),
  update: vi.fn(async () => ({ error: null as null | { status?: number; code?: string } })),
  rol: { rol: "superadmin" as string | null, error: false },
  nombre: "Ana Pérez" as string | null,
  conRol: { data: true as boolean | null, error: null as null | { code: string } },
  verificador: vi.fn(),
  acceso: { tipo: "ok", usuario: { id: "u1", email: "ana@ejemplo.test", activado: true }, rol: "superadmin" } as
    | { tipo: "ok"; usuario: { id: string; email: string | null; activado: boolean }; rol: string }
    | { tipo: "sin_rol"; usuario: { id: string; email: string | null; activado: boolean } }
    | { tipo: "sin_sesion" },
  recuperacion: "u1" as string | null,
  borrada: false,
  noServicio: false,
}));

vi.mock("../lib/limitador", () => ({
  ipCliente: async () => "1.2.3.4",
  claveLimite: (...p: string[]) => `clave:${p.length}`,
  consumirLimite: async (accion: string) => (m.limitesPedidos.push(accion), m.limite),
  consumirTodos: async (pares: [string, string][]) => (m.limitesPedidos.push(...pares.map((p) => p[0])), m.limite),
  reiniciarLimite: async (accion: string) => void m.reiniciados.push(accion),
}));
vi.mock("../lib/cookies", () => ({
  leerRecuperacion: async () => m.recuperacion,
  borrarRecuperacion: async () => void (m.borrada = true),
}));
vi.mock("../lib/acceso", () => ({
  resolverAcceso: async () => m.acceso,
  exigirBackoffice: async () => {
    if (m.acceso.tipo === "ok") return { usuario: m.acceso.usuario, rol: m.acceso.rol };
    throw Object.assign(new Error("NEXT_REDIRECT"), { url: m.acceso.tipo === "sin_rol" ? "/acceso-denegado" : "/ingresar" });
  },
}));
vi.mock("@vm/db", () => ({
  crearClientePublico: () => ({ auth: { signInWithPassword: m.verificador, signOut: m.signOut } }),
}));
vi.mock("@vm/db/admin", () => ({
  crearClienteServicio: () => {
    if (m.noServicio) throw new Error("sin clave");
    return { rpc: async () => m.conRol };
  },
}));
vi.mock("@vm/db/next", () => ({
  rolBackoffice: async () => m.rol,
  crearClienteServidor: async () => ({
    auth: {
      signInWithPassword: m.signIn,
      signOut: m.signOut,
      resetPasswordForEmail: m.reset,
      updateUser: m.update,
    },
    from: () => ({
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: m.nombre ? { nombre_visible: m.nombre } : null }) }) }),
    }),
  }),
}));

const { ingresar } = await import("../app/_acciones/ingreso");
const { recuperar, guardarNuevaContrasena } = await import("../app/_acciones/recuperacion");
const { cambiarContrasena } = await import("../app/_acciones/contrasena");

function formulario(campos: Record<string, string>) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(campos)) fd.set(k, v);
  return fd;
}
const previo = { estado: "inicial" } as const;
const CLAVE = "Neuquen2026";

beforeEach(() => {
  m.limite = { permitido: true, reintentarEn: 0 };
  m.limitesPedidos = [];
  m.reiniciados = [];
  m.signIn.mockReset().mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
  m.signOut.mockClear();
  m.reset.mockClear().mockResolvedValue({ error: null });
  m.update.mockClear().mockResolvedValue({ error: null });
  m.rol = { rol: "superadmin", error: false };
  m.nombre = "Ana Pérez";
  m.conRol = { data: true, error: null };
  m.verificador.mockReset().mockResolvedValue({ error: null });
  m.acceso = { tipo: "ok", usuario: { id: "u1", email: "ana@ejemplo.test", activado: true }, rol: "superadmin" };
  m.recuperacion = "u1";
  m.borrada = false;
  m.noServicio = false;
});

describe("ingresar", () => {
  const ok = { email: "ana@ejemplo.test", contrasena: CLAVE };

  it("valida con los textos del diseño y no llama a Auth", async () => {
    const r = await ingresar(previo, formulario({ email: "ana@", contrasena: "" }));
    expect(r.errores).toEqual({ email: "Escribí un email válido.", contrasena: "Escribí tu contraseña." });
    expect(m.signIn).not.toHaveBeenCalled();
    expect(m.limitesPedidos).toEqual([]);
  });

  it("con el límite agotado no intenta ingresar", async () => {
    m.limite = { permitido: false, reintentarEn: 300 };
    const r = await ingresar(previo, formulario(ok));
    expect(r.error).toBe("limite");
    expect(m.signIn).not.toHaveBeenCalled();
  });

  it("usa los tres límites (IP, email, IP + email) en el primer intento", async () => {
    await ingresar(previo, formulario(ok));
    expect(m.limitesPedidos).toEqual(["bo_ingreso_ip", "bo_ingreso_email", "bo_ingreso_ip_email"]);
  });

  it("credenciales incorrectas: mensaje genérico, igual para cualquier causa", async () => {
    const causas = [
      { status: 400, code: "invalid_credentials" },
      { status: 400, code: "email_not_confirmed" },
      { status: 400, code: "user_not_found" },
      { status: 422, code: "otra" },
    ];
    for (const error of causas) {
      m.signIn.mockResolvedValueOnce({ data: { user: null }, error });
      const r = await ingresar(previo, formulario(ok));
      expect(r.error, JSON.stringify(error)).toBe("credenciales");
      expect(r.errores).toBeUndefined();
    }
    expect(msg("boCredenciales")).toBe("El email o la contraseña no coinciden.");
  });

  it("429 de Auth se muestra como demasiados intentos; una caída, como error nuestro", async () => {
    m.signIn.mockResolvedValueOnce({ data: { user: null }, error: { status: 429 } });
    expect((await ingresar(previo, formulario(ok))).error).toBe("limite");
    m.signIn.mockResolvedValueOnce({ data: { user: null }, error: { status: 503 } });
    expect((await ingresar(previo, formulario(ok))).error).toBe("servidor");
    m.signIn.mockResolvedValueOnce({ data: { user: null }, error: {} });
    expect((await ingresar(previo, formulario(ok))).error).toBe("servidor");
  });

  it("credenciales válidas sin rol: a acceso denegado (la sesión solo sirve para salir)", async () => {
    for (const rol of [null, "moderador", "administrador"]) {
      m.rol = { rol, error: false };
      await expect(ingresar(previo, formulario(ok))).rejects.toMatchObject({ url: "/acceso-denegado" });
    }
    expect(m.reiniciados).toEqual([]);
  });

  it("si no se puede verificar el rol, cierra la sesión y no deja pasar", async () => {
    m.rol = { rol: null, error: true };
    const r = await ingresar(previo, formulario(ok));
    expect(r.error).toBe("servidor");
    expect(m.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("SuperAdmin: éxito con el primer nombre y el destino validado", async () => {
    const r = await ingresar(previo, formulario({ ...ok, next: "/bo/contrasena" }));
    expect(r).toMatchObject({ estado: "exito", nombre: "Ana", destino: "/bo/contrasena" });
    expect(m.reiniciados).toEqual(["bo_ingreso_ip_email"]);
  });

  it("sin ficha de nombre, el saludo no lleva nombre; un next ajeno vuelve a /bo", async () => {
    m.nombre = null;
    const r = await ingresar(previo, formulario({ ...ok, next: "https://malo.test/bo" }));
    expect(r).toMatchObject({ estado: "exito", nombre: null, destino: "/bo" });
  });

  it("nunca devuelve la contraseña", async () => {
    m.signIn.mockResolvedValueOnce({ data: { user: null }, error: { status: 400 } });
    expect(JSON.stringify(await ingresar(previo, formulario(ok)))).not.toContain(CLAVE);
  });
});

describe("recuperar (olvidé mi contraseña)", () => {
  async function pedir(email: string) {
    vi.useFakeTimers();
    const p = recuperar(previo, formulario({ email }));
    await vi.advanceTimersByTimeAsync(1200);
    const r = await p;
    vi.useRealTimers();
    return r;
  }

  it("con rol: manda el link con retorno al callback del BackOffice", async () => {
    const r = await pedir("ana@ejemplo.test");
    expect(r).toEqual({ estado: "enviado", email: "ana@ejemplo.test", espera: 60 });
    expect(m.reset).toHaveBeenCalledTimes(1);
    const [email, opciones] = m.reset.mock.calls[0] as unknown as [string, { redirectTo: string }];
    expect(email).toBe("ana@ejemplo.test");
    expect(opciones.redirectTo).toMatch(/\/auth\/callback\?next=%2Fnueva-contrasena$/);
  });

  it("sin rol: NO manda nada y la respuesta es idéntica (no sirve para escribirle a una cuenta)", async () => {
    const con = await pedir("ana@ejemplo.test");
    m.reset.mockClear();
    m.conRol = { data: false, error: null };
    const sin = await pedir("otra@ejemplo.test");
    expect(m.reset).not.toHaveBeenCalled();
    expect({ ...sin, email: "" }).toEqual({ ...con, email: "" });
  });

  it("responde con la misma demora exista o no la cuenta", async () => {
    vi.useFakeTimers();
    const p = recuperar(previo, formulario({ email: "nadie@ejemplo.test" }));
    let listo = false;
    void p.then(() => (listo = true));
    await vi.advanceTimersByTimeAsync(800);
    expect(listo).toBe(false);
    await vi.advanceTimersByTimeAsync(200);
    expect(listo).toBe(true);
    vi.useRealTimers();
  });

  it("valida el email y respeta el límite", async () => {
    expect((await recuperar(previo, formulario({ email: "x" }))).errores).toBeDefined();
    m.limite = { permitido: false, reintentarEn: 60 };
    vi.useFakeTimers();
    const p = recuperar(previo, formulario({ email: "ana@ejemplo.test" }));
    await vi.advanceTimersByTimeAsync(1200);
    const r = await p;
    vi.useRealTimers();
    expect(r.estado).toBe("enviado"); // la espera de 60 s se muestra como enviado
    expect(m.reset).not.toHaveBeenCalled();
  });

  it("si la consulta del rol falla, es un error (no se manda ni se afirma nada)", async () => {
    m.conRol = { data: null, error: { code: "x" } };
    expect((await pedir("ana@ejemplo.test")).estado).toBe("error");
    expect(m.reset).not.toHaveBeenCalled();
    m.conRol = { data: true, error: null };
    m.noServicio = true;
    expect((await pedir("ana@ejemplo.test")).estado).toBe("error");
  });

  it("una caída de Auth al mandar el email es un error; un 429 se muestra como enviado", async () => {
    m.reset.mockResolvedValueOnce({ error: { status: 500 } });
    expect((await pedir("ana@ejemplo.test")).estado).toBe("error");
    m.reset.mockResolvedValueOnce({ error: { status: 429 } });
    expect((await pedir("ana@ejemplo.test")).estado).toBe("enviado");
  });
});

describe("guardarNuevaContrasena (link del email)", () => {
  const datos = { contrasena: CLAVE, repetir: CLAVE };

  it("sin recuperación vigente, de otra persona o sin rol: «vencido»", async () => {
    m.recuperacion = null;
    expect((await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos))).estado).toBe("vencido");
    m.recuperacion = "otro";
    expect((await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos))).estado).toBe("vencido");
    m.recuperacion = "u1";
    m.acceso = { tipo: "sin_rol", usuario: { id: "u1", email: null, activado: true } };
    expect((await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos))).estado).toBe("vencido");
    m.acceso = { tipo: "sin_sesion" };
    expect((await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos))).estado).toBe("vencido");
    expect(m.update).not.toHaveBeenCalled();
  });

  it("valida las reglas y que coincidan", async () => {
    const r = await guardarNuevaContrasena({ estado: "inicial" }, formulario({ contrasena: "corta", repetir: "otra" }));
    expect(r.estado).toBe("inicial");
    expect(r.errores?.contrasena).toBe(msg("contrasenaReglas"));
    expect(m.update).not.toHaveBeenCalled();
  });

  it("guarda, cierra la sesión en todos los dispositivos y consume la recuperación", async () => {
    const r = await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos));
    expect(r.estado).toBe("exito");
    expect(m.update).toHaveBeenCalledWith({ password: CLAVE });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "global" });
    expect(m.borrada).toBe(true);
  });

  it("misma contraseña que la anterior: error en el campo", async () => {
    m.update.mockResolvedValueOnce({ error: { code: "same_password" } });
    const r = await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos));
    expect(r.errores?.contrasena).toBe(msg("contrasenaIgualAnterior"));
    expect(m.signOut).not.toHaveBeenCalled();
  });
});

describe("cambiarContrasena (con la sesión abierta)", () => {
  const datos = { actual: "Vieja-clave-1", contrasena: CLAVE, repetir: CLAVE };

  it("sin rol no hace nada (una action no la protege el layout)", async () => {
    m.acceso = { tipo: "sin_rol", usuario: { id: "u1", email: "a@b.test", activado: true } };
    await expect(cambiarContrasena({ estado: "inicial" }, formulario(datos))).rejects.toMatchObject({ url: "/acceso-denegado" });
    m.acceso = { tipo: "sin_sesion" };
    await expect(cambiarContrasena({ estado: "inicial" }, formulario(datos))).rejects.toMatchObject({ url: "/ingresar" });
    expect(m.verificador).not.toHaveBeenCalled();
    expect(m.update).not.toHaveBeenCalled();
  });

  it("pide la actual, una nueva distinta y que coincidan", async () => {
    const r = await cambiarContrasena({ estado: "inicial" }, formulario({ actual: "", contrasena: "abc", repetir: "x" }));
    expect(Object.keys(r.errores ?? {}).sort()).toEqual(["actual", "contrasena", "repetir"]);
    const igual = await cambiarContrasena({ estado: "inicial" }, formulario({ actual: CLAVE, contrasena: CLAVE, repetir: CLAVE }));
    expect(igual.errores?.contrasena).toBe(msg("contrasenaIgualAnterior"));
    expect(m.update).not.toHaveBeenCalled();
  });

  it("la actual incorrecta no cambia nada", async () => {
    m.verificador.mockResolvedValueOnce({ error: { status: 400, code: "invalid_credentials" } });
    const r = await cambiarContrasena({ estado: "inicial" }, formulario(datos));
    expect(r.errores?.actual).toBe(msg("boContrasenaActualIncorrecta"));
    expect(m.update).not.toHaveBeenCalled();
  });

  it("con el límite agotado no verifica ni cambia", async () => {
    m.limite = { permitido: false, reintentarEn: 100 };
    const r = await cambiarContrasena({ estado: "inicial" }, formulario(datos));
    expect(r.error).toBe(msg("demasiadosIntentos"));
    expect(m.verificador).not.toHaveBeenCalled();
  });

  it("verifica la actual, cambia, cierra todas las sesiones y vuelve al ingreso", async () => {
    await expect(cambiarContrasena({ estado: "inicial" }, formulario(datos))).rejects.toMatchObject({
      url: "/ingresar?aviso=contrasena",
    });
    expect(m.verificador).toHaveBeenCalledWith({ email: "ana@ejemplo.test", password: "Vieja-clave-1" });
    expect(m.update).toHaveBeenCalledWith({ password: CLAVE });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "global" });
  });
});
