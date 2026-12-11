import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * Server actions del BackOffice con mocks: ingreso (mensajes genéricos, límite, sin rol), recuperación
 * (misma respuesta exista o no la cuenta; el link solo sale para quien tiene rol), contraseña nueva y
 * cambio de contraseña.
 */

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({ set: (...a: unknown[]) => void m.cookiesSet.push(a) }),
}));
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
  cookiesSet: [] as unknown[][],
  restantes: 4 as number | null,
  factor: { id: "f1" as string | null, error: false },
  alta: { factorId: "f2", qr: "data:image/svg+xml;utf8,<svg/>", secret: "ABCDEF" } as null | { factorId: string; qr: string; secret: string },
  codigo: "ok" as "ok" | "incorrecto" | "limite" | "servidor",
  codigosVerificados: [] as string[][],
  nombre: "Ana Pérez" as string | null,
  conRol: { data: true as boolean | null, error: null as null | { code: string } },
  verificador: vi.fn(),
  acceso: { tipo: "ok", usuario: { id: "u1", email: "ana@ejemplo.test", activado: true }, rol: "superadmin" } as
    | { tipo: "ok"; usuario: { id: string; email: string | null; activado: boolean }; rol: string }
    | { tipo: "sin_rol"; usuario: { id: string; email: string | null; activado: boolean } }
    | { tipo: "mfa"; usuario: { id: string; email: string | null; activado: boolean }; tieneFactor: boolean }
    | { tipo: "error" }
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
  intentosRestantes: async () => m.restantes,
}));
vi.mock("../lib/actividad", () => ({
  COOKIE_ACTIVIDAD: "vm_bo_act",
  valorActividad: () => "act-firmada",
  opcionesCookieActividad: () => ({ httpOnly: true, maxAge: 28800 }),
}));
vi.mock("../lib/mfa", () => ({
  factorVerificado: async () => m.factor,
  iniciarAlta: async () => m.alta,
  verificarCodigo: async (_db: unknown, factorId: string, codigo: string) => (m.codigosVerificados.push([factorId, codigo]), m.codigo),
}));
vi.mock("../lib/cookies", () => ({
  leerRecuperacion: async () => m.recuperacion,
  borrarRecuperacion: async () => void (m.borrada = true),
}));
vi.mock("../lib/acceso", () => ({
  resolverAcceso: async () => m.acceso,
  exigirBackoffice: async () => {
    if (m.acceso.tipo === "ok") return { usuario: m.acceso.usuario, rol: m.acceso.rol };
    throw Object.assign(new Error("NEXT_REDIRECT"), { url: m.acceso.tipo === "sin_rol" ? "/acceso-denegado" : "/bo/ingresar" });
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
  rolBackofficeSinMfa: async () => m.rol,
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
  m.cookiesSet = [];
  m.restantes = 4;
  m.factor = { id: "f1", error: false };
  m.alta = { factorId: "f2", qr: "data:image/svg+xml;utf8,<svg/>", secret: "ABCDEF" };
  m.codigo = "ok";
  m.codigosVerificados = [];
  m.nombre = "Ana Pérez";
  m.conRol = { data: true, error: null };
  m.verificador.mockReset().mockResolvedValue({ error: null });
  m.acceso = { tipo: "ok", usuario: { id: "u1", email: "ana@ejemplo.test", activado: true }, rol: "superadmin" };
  m.recuperacion = "u1";
  m.borrada = false;
  m.noServicio = false;
});

describe("ingresar · paso 1 (credenciales)", () => {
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

  it("credenciales incorrectas: mensaje genérico, igual para cualquier causa, con los intentos que quedan", async () => {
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
      expect(r.restantes).toBe(4);
      expect(r.errores).toBeUndefined();
    }
    expect(msg("boCredenciales")).toBe("El email o la contraseña no coinciden.");
  });

  it("sin forma de saber los intentos, el aviso sale sin la cuenta; con 0 restantes, es el bloqueo", async () => {
    m.signIn.mockResolvedValue({ data: { user: null }, error: { status: 400 } });
    m.restantes = null;
    expect(await ingresar(previo, formulario(ok))).toMatchObject({ error: "credenciales", restantes: undefined });
    m.restantes = 0;
    expect((await ingresar(previo, formulario(ok))).error).toBe("limite");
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

  it("con rol y segundo factor ya dado de alta: pide el código (todavía NO entra)", async () => {
    const r = await ingresar(previo, formulario({ ...ok, next: "/bo/contrasena" }));
    expect(r).toMatchObject({ estado: "verificacion", email: "ana@ejemplo.test", destino: "/bo/contrasena" });
    expect(r.nombre).toBeUndefined();
    // La contraseña sola no reinicia ningún contador ni cierra el ingreso.
    expect(m.reiniciados).toEqual([]);
    expect(m.cookiesSet).toEqual([["vm_bo_act", "act-firmada", { httpOnly: true, maxAge: 28800 }]]);
  });

  it("con rol y sin factor: pasa al alta con el QR y la clave de ese factor", async () => {
    m.factor = { id: null, error: false };
    const r = await ingresar(previo, formulario(ok));
    expect(r).toMatchObject({ estado: "alta", destino: "/bo", alta: { factorId: "f2", secret: "ABCDEF" } });
  });

  it("si Auth no puede dar de alta el factor o listar los factores: error y cierra la sesión", async () => {
    m.factor = { id: null, error: false };
    m.alta = null;
    expect((await ingresar(previo, formulario(ok))).error).toBe("servidor");
    m.factor = { id: null, error: true };
    expect((await ingresar(previo, formulario(ok))).error).toBe("servidor");
    expect(m.signOut).toHaveBeenCalledTimes(2);
  });

  it("un next ajeno vuelve a /bo", async () => {
    const r = await ingresar(previo, formulario({ ...ok, next: "https://malo.test/bo" }));
    expect(r).toMatchObject({ estado: "verificacion", destino: "/bo" });
  });

  it("nunca devuelve la contraseña", async () => {
    m.signIn.mockResolvedValueOnce({ data: { user: null }, error: { status: 400 } });
    expect(JSON.stringify(await ingresar(previo, formulario(ok)))).not.toContain(CLAVE);
    m.factor = { id: null, error: false };
    expect(JSON.stringify(await ingresar(previo, formulario(ok)))).not.toContain(CLAVE);
  });
});

describe("ingresar · pasos 2 y 3 (código de la app de autenticación)", () => {
  const usuario = { id: "u1", email: "ana@ejemplo.test", activado: true };
  const verif = { estado: "verificacion", email: "ana@ejemplo.test", destino: "/bo" } as const;
  const alta = { estado: "alta", email: "ana@ejemplo.test", destino: "/bo", alta: { factorId: "f2", qr: "qr", secret: "ABCDEF" } } as const;
  const con = (campos: Record<string, string>) => formulario({ email: "ana@ejemplo.test", ...campos });

  beforeEach(() => {
    m.acceso = { tipo: "mfa", usuario, tieneFactor: true };
  });

  it("código mal escrito: el texto del diseño, sin consumir intentos ni llamar a Auth", async () => {
    for (const codigo of ["", "12345", "1234567", "12345a", "123 456"]) {
      const r = await ingresar(verif, con({ paso: "verificacion", codigo }));
      expect(r.estado, codigo).toBe("verificacion");
      expect(r.errores?.codigo, codigo).toBe("El código tiene 6 números.");
    }
    expect(m.codigosVerificados).toEqual([]);
    expect(m.limitesPedidos).toEqual([]);
  });

  it("código correcto: entra con el primer nombre, y reinicia los contadores", async () => {
    const r = await ingresar(verif, con({ paso: "verificacion", codigo: "123456", next: "/bo/contrasena" }));
    expect(r).toMatchObject({ estado: "exito", nombre: "Ana", destino: "/bo/contrasena", desde: "verificacion" });
    expect(m.codigosVerificados).toEqual([["f1", "123456"]]);
    expect(m.limitesPedidos).toEqual(["bo_codigo_usuario"]);
    expect(m.reiniciados).toEqual(["bo_ingreso_ip_email", "bo_codigo_usuario"]);
  });

  it("sin ficha de nombre, el saludo no lleva nombre", async () => {
    m.nombre = null;
    const r = await ingresar(verif, con({ paso: "verificacion", codigo: "123456" }));
    expect(r).toMatchObject({ estado: "exito", nombre: null });
  });

  it("código incorrecto: sigue en el mismo paso con error «codigo»", async () => {
    m.codigo = "incorrecto";
    const r = await ingresar(verif, con({ paso: "verificacion", codigo: "000000" }));
    expect(r).toMatchObject({ estado: "verificacion", error: "codigo", destino: "/bo", email: "ana@ejemplo.test" });
    expect(m.reiniciados).toEqual([]);
  });

  it("Auth con límite o caída: «limite» y «servidor» (sin decir nada más)", async () => {
    m.codigo = "limite";
    expect((await ingresar(verif, con({ paso: "verificacion", codigo: "123456" }))).error).toBe("limite");
    m.codigo = "servidor";
    expect((await ingresar(verif, con({ paso: "verificacion", codigo: "123456" }))).error).toBe("servidor");
  });

  it("el límite por persona corta antes de probar el código", async () => {
    m.limite = { permitido: false, reintentarEn: 600 };
    const r = await ingresar(verif, con({ paso: "verificacion", codigo: "123456" }));
    expect(r).toMatchObject({ estado: "verificacion", error: "limite" });
    expect(m.codigosVerificados).toEqual([]);
  });

  it("sin sesión (vencida o de otra pestaña): vuelve a pedir la contraseña", async () => {
    m.acceso = { tipo: "sin_sesion" };
    const r = await ingresar(verif, con({ paso: "verificacion", codigo: "123456" }));
    expect(r.estado).toBe("inicial");
    expect(m.codigosVerificados).toEqual([]);
  });

  it("sin rol: acceso denegado; error al resolver: error del servidor", async () => {
    m.acceso = { tipo: "sin_rol", usuario };
    await expect(ingresar(verif, con({ paso: "verificacion", codigo: "123456" }))).rejects.toMatchObject({ url: "/acceso-denegado" });
    m.acceso = { tipo: "error" };
    expect((await ingresar(verif, con({ paso: "verificacion", codigo: "123456" }))).error).toBe("servidor");
    expect(m.codigosVerificados).toEqual([]);
  });

  it("sesión que ya es aal2: no vuelve a pedir nada, entra", async () => {
    m.acceso = { tipo: "ok", usuario, rol: "superadmin" };
    const r = await ingresar(verif, con({ paso: "verificacion", codigo: "" }));
    expect(r).toMatchObject({ estado: "exito" });
    expect(m.codigosVerificados).toEqual([]);
  });

  it("paso «verificacion» sin factor dado de alta: vuelve al principio (no se puede saltar el alta)", async () => {
    m.acceso = { tipo: "mfa", usuario, tieneFactor: false };
    const r = await ingresar(verif, con({ paso: "verificacion", codigo: "123456" }));
    expect(r.estado).toBe("inicial");
    expect(m.codigosVerificados).toEqual([]);
  });

  it("alta: activa el factor de esta sesión con el primer código y entra", async () => {
    m.acceso = { tipo: "mfa", usuario, tieneFactor: false };
    const r = await ingresar(alta, con({ paso: "alta", codigo: "654321", factorId: "f2" }));
    expect(r).toMatchObject({ estado: "exito", desde: "alta", nombre: "Ana" });
    expect(m.codigosVerificados).toEqual([["f2", "654321"]]);
  });

  it("alta con código incorrecto: sigue en el alta y conserva el QR", async () => {
    m.acceso = { tipo: "mfa", usuario, tieneFactor: false };
    m.codigo = "incorrecto";
    const r = await ingresar(alta, con({ paso: "alta", codigo: "654321", factorId: "f2" }));
    expect(r).toMatchObject({ estado: "alta", error: "codigo", alta: { factorId: "f2", secret: "ABCDEF" } });
  });

  it("alta cuando ya hay un factor activo, o sin factor en el formulario: no activa nada", async () => {
    m.acceso = { tipo: "mfa", usuario, tieneFactor: true };
    expect((await ingresar(alta, con({ paso: "alta", codigo: "654321", factorId: "f2" }))).error).toBe("servidor");
    m.acceso = { tipo: "mfa", usuario, tieneFactor: false };
    expect((await ingresar(alta, con({ paso: "alta", codigo: "654321" }))).error).toBe("servidor");
    expect(m.codigosVerificados).toEqual([]);
  });

  it("alta con un factor que Auth no reconoce como de esta persona: error del servidor, no entra", async () => {
    m.acceso = { tipo: "mfa", usuario, tieneFactor: false };
    m.codigo = "servidor";
    const r = await ingresar(alta, con({ paso: "alta", codigo: "654321", factorId: "ajeno" }));
    expect(r).toMatchObject({ estado: "alta", error: "servidor" });
    expect(m.reiniciados).toEqual([]);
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

  it("con la verificación en dos pasos activa, el link solo no alcanza: pide el código", async () => {
    m.acceso = { tipo: "mfa", usuario: { id: "u1", email: null, activado: true }, tieneFactor: true };
    const sin = await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos));
    expect(sin.estado).toBe("inicial");
    expect(sin.errores?.codigo).toBe("El código tiene 6 números.");
    expect(m.update).not.toHaveBeenCalled();
  });

  it("con el código correcto cambia la contraseña; con uno incorrecto, no", async () => {
    m.acceso = { tipo: "mfa", usuario: { id: "u1", email: null, activado: true }, tieneFactor: true };
    m.codigo = "incorrecto";
    const mal = await guardarNuevaContrasena({ estado: "inicial" }, formulario({ ...datos, codigo: "000000" }));
    expect(mal.errores?.codigo).toBe(msg("boCodigoIncorrecto"));
    expect(m.update).not.toHaveBeenCalled();
    m.codigo = "ok";
    const bien = await guardarNuevaContrasena({ estado: "inicial" }, formulario({ ...datos, codigo: "123456" }));
    expect(bien.estado).toBe("exito");
    expect(m.codigosVerificados).toEqual([["f1", "000000"], ["f1", "123456"]]);
    expect(m.update).toHaveBeenCalledWith({ password: CLAVE });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "global" });
  });

  it("sesión aal1 sin factor dado de alta: no se pide código (no hay con qué)", async () => {
    m.acceso = { tipo: "mfa", usuario: { id: "u1", email: null, activado: true }, tieneFactor: false };
    expect((await guardarNuevaContrasena({ estado: "inicial" }, formulario(datos))).estado).toBe("exito");
    expect(m.codigosVerificados).toEqual([]);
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
    await expect(cambiarContrasena({ estado: "inicial" }, formulario(datos))).rejects.toMatchObject({ url: "/bo/ingresar" });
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
      url: "/bo/ingresar?aviso=contrasena",
    });
    expect(m.verificador).toHaveBeenCalledWith({ email: "ana@ejemplo.test", password: "Vieja-clave-1" });
    expect(m.update).toHaveBeenCalledWith({ password: CLAVE });
    expect(m.signOut).toHaveBeenCalledWith({ scope: "global" });
  });
});
