import { expect, test, type Page } from "@playwright/test";
import {
  crearUsuario,
  darRol,
  enviarCodigo,
  enviarIngreso,
  esperarAviso,
  ingresar,
  intentar,
  intentosContados,
  miRolPorApi,
  prepararFactor,
  reiniciarLimites,
  type Usuario,
} from "./apoyo";
import { codigoSiguiente } from "./totp";

/*
 * Acceso al BackOffice contra Supabase local: sin sesión va al ingreso (/bo/ingresar), con sesión
 * y sin rol ve «acceso denegado», con rol de SuperAdmin entra a /bo SOLO después de confirmar el
 * código de la verificación en dos pasos (TOTP, sesión aal2), y no existe ninguna ruta de registro.
 * Los usuarios se crean en cada corrida con datos generados; el rol se da por SQL, como en la
 * operación real (la app no tiene alta de roles), y la clave de la app de autenticación se lee de
 * la pantalla de alta o se da de alta por la API de Auth (`prepararFactor`).
 */

test.describe.configure({ mode: "serial" });

let superadmin: Usuario;
let moderador: Usuario;
let inactivo: Usuario;
let sinRol: Usuario;

test.beforeAll(async () => {
  [superadmin, moderador, inactivo, sinRol] = await Promise.all([
    crearUsuario("bo-super"),
    crearUsuario("bo-mod"),
    crearUsuario("bo-inactivo"),
    crearUsuario("bo-anunciante"),
  ]);
  darRol(superadmin, "superadmin");
  darRol(moderador, "moderador");
  darRol(inactivo, "superadmin", false);
  // El SuperAdmin de las pruebas ya dio de alta su app de autenticación (la primera vez se prueba aparte).
  await prepararFactor(superadmin);
});

// Los límites de intentos (por IP, por email y por código) arrancan en cero en cada prueba.
test.beforeEach(() => reiniciarLimites());

/** Aprieta «Salir» (acceso denegado) o «Cerrar sesión» (menú del BackOffice) y verifica que el servidor respondió con el redirect al ingreso (si no, dice qué respondió). */
async function salir(page: Page) {
  const [respuesta] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === "/auth/salir" && r.request().method() === "POST"),
    page.getByRole("button", { name: /^(Salir|Cerrar sesión)$/ }).click(),
  ]);
  expect(respuesta.status(), `POST /auth/salir: ${respuesta.status()} ${await respuesta.text().catch(() => "")}`.slice(0, 300)).toBe(303);
  await expect(page).toHaveURL(/\/bo\/ingresar/);
}

test.describe("sin sesión", () => {
  test("/bo y cualquier otra ruta redirigen al ingreso", async ({ page }) => {
    for (const ruta of ["/bo", "/bo/contrasena", "/", "/cualquier-cosa"]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/bo\/ingresar/);
      await expect(page.getByRole("heading", { name: "Ingresar" })).toBeVisible();
    }
  });

  test("conserva el destino del BackOffice en el ingreso y nada más", async ({ page }) => {
    await page.goto("/bo/contrasena");
    expect(new URL(page.url()).searchParams.get("next")).toBe("/bo/contrasena");
    await page.goto("/bo/ingresar?next=https://example.com/robo");
    await expect(page.locator('input[name="next"]')).toHaveValue("/bo");
  });

  test("la API privada responde 401 y la sonda de salud es pública", async ({ request }) => {
    expect((await request.get("/api/v1/otra", { maxRedirects: 0 })).status()).toBe(401);
    expect((await request.get("/api/v1/salud")).ok()).toBe(true);
  });

  test("el ingreso no ofrece crear cuenta y las rutas de registro no existen", async ({ page, request }) => {
    await page.goto("/bo/ingresar");
    await expect(page.getByText(/crear cuenta|registrate|registrarme|sumate/i)).toHaveCount(0);
    await expect(page.getByRole("link", { name: /crear|registr/i })).toHaveCount(0);
    for (const ruta of ["/registrar", "/registro", "/crear-cuenta", "/cuenta/registrar", "/signup", "/auth/registro"]) {
      const r = await request.get(ruta, { maxRedirects: 0 });
      // Sin sesión todo lleva al ingreso; nunca a una pantalla de alta.
      expect([307, 404], ruta).toContain(r.status());
      if (r.status() === 307) expect(r.headers().location, ruta).toContain("/bo/ingresar");
    }
  });

  test("credenciales incorrectas: mensaje genérico, igual para un email que existe y uno que no", async ({ page }) => {
    await page.goto("/bo/ingresar");
    await enviarIngreso(page, superadmin.email, "Otra-contrasena-1");
    // Texto del diseño, con los intentos que quedan antes del bloqueo (5 por IP y email en 15 minutos).
    const textoAlerta =
      "El email o la contraseña no coinciden. Te quedan 4 intentos antes de que bloqueemos el acceso por 15 minutos.";
    const alerta = page.getByRole("alert").filter({ hasText: textoAlerta });
    await expect(alerta).toBeVisible();
    await expect(page).toHaveURL(/\/bo\/ingresar/);

    await page.goto("/bo/ingresar");
    await enviarIngreso(page, "no-existe-e2e@e2e.vacamuerta.test", "Otra-contrasena-1");
    await expect(page.getByRole("alert").filter({ hasText: textoAlerta })).toBeVisible();
  });

  test("la ruta vieja /ingresar ya no existe: lleva a /bo/ingresar", async ({ request }) => {
    const r = await request.get("/ingresar", { maxRedirects: 0 });
    expect(r.status()).toBe(307);
    expect(new URL(r.headers().location!, "http://x").pathname).toBe("/bo/ingresar");
  });

  test("después de 5 intentos fallidos bloquea el ingreso y avisa", async ({ page }) => {
    await page.goto("/bo/ingresar");
    const mala = () => enviarIngreso(page, superadmin.email, "Otra-contrasena-1");
    // Cada intento cuenta uno y el aviso dice cuántos quedan (con 1: «Te queda 1 intento…»).
    for (let i = 1; i <= 4; i++) {
      await intentar(page, mala, "Continuar");
      const resto = 5 - i;
      const aviso = resto === 1 ? "Te queda 1 intento antes de que bloqueemos" : `Te quedan ${resto} intentos antes de que bloqueemos`;
      await expect(page.getByRole("alert").filter({ hasText: aviso })).toBeVisible();
      expect(intentosContados("bo_ingreso_ip_email"), `intentos contados tras el ${i}`).toBe(i);
    }
    // El quinto agota los intentos: ya no dice «Te quedan 0», avisa del límite.
    await intentar(page, mala, "Continuar");
    await expect(page.getByRole("alert").filter({ hasText: "Hiciste muchos intentos." })).toBeVisible();
    expect(intentosContados("bo_ingreso_ip_email")).toBe(5);

    // Con la contraseña correcta tampoco deja pasar mientras dura el bloqueo (ni pide el código).
    await intentar(page, () => enviarIngreso(page, superadmin.email, superadmin.contrasena), "Continuar");
    await expect(page.getByRole("alert").filter({ hasText: "Hiciste muchos intentos." })).toBeVisible();
    await expect(page.getByText("Escribí el código de 6 dígitos")).toHaveCount(0);
    expect(intentosContados("bo_ingreso_ip_email")).toBe(6);
  });

  test("validación: email y contraseña obligatorios", async ({ page }) => {
    await page.goto("/bo/ingresar");
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await expect(page.getByText("Escribí un email válido.")).toBeVisible();
    await expect(page.getByText("Escribí tu contraseña.")).toBeVisible();
  });

  test("«Olvidé mi contraseña» responde igual para una cuenta sin rol y para un email que no existe", async ({ page }) => {
    // Sin rol de BackOffice no se manda ningún email; la respuesta no distingue ninguno de los casos.
    const respuestas: string[] = [];
    for (const email of [sinRol.email, "nadie-e2e@e2e.vacamuerta.test"]) {
      await page.goto("/recuperar");
      await page.locator('input[name="email"]').fill(email);
      await page.getByRole("button", { name: "Enviar link" }).click();
      // La tarjeta trae otra región «status» (el aviso de reenvío): se toma la del mensaje principal.
      const aviso = page.getByRole("status").filter({ hasText: "tiene una cuenta en vacamuerta.co, te enviamos un link" });
      await expect(aviso).toBeVisible();
      respuestas.push((await aviso.innerText()).replace(sinRol.email, "").replace("nadie-e2e@e2e.vacamuerta.test", "").trim());
    }
    expect(respuestas[0]).toBe(respuestas[1]);
  });
});

test.describe("con sesión y sin rol", () => {
  for (const [nombre, quien] of [
    ["una cuenta de anunciante", () => sinRol],
    ["un rol sin acceso (moderador)", () => moderador],
    ["un SuperAdmin dado de baja", () => inactivo],
  ] as const) {
    test(`${nombre}: ve «acceso denegado» y no entra a /bo`, async ({ page }) => {
      await ingresar(page, quien(), /\/acceso-denegado/);
      await expect(page.getByRole("heading", { name: "No tenés acceso" })).toBeVisible();
      await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
      // No revela nada del BackOffice: ni su nombre, ni enlaces a /bo, ni el menú.
      await expect(page.getByText(/Backoffice|Cambiar contraseña|herramientas/i)).toHaveCount(0);
      await expect(page.locator('a[href^="/bo"]')).toHaveCount(0);

      for (const ruta of ["/bo", "/bo/contrasena"]) {
        await page.goto(ruta);
        await expect(page).toHaveURL(/\/acceso-denegado/);
        await expect(page.getByRole("heading", { name: "No tenés acceso" })).toBeVisible();
      }
      const api = await page.request.get("/api/v1/otra", { maxRedirects: 0 });
      expect(api.status()).toBe(403);

      await salir(page);
      await page.goto("/acceso-denegado");
      await expect(page).toHaveURL(/\/bo\/ingresar/);
    });
  }
});

test.describe("con rol de SuperAdmin", () => {
  test("ingresa, ve /bo, y el rol sale de la base y no del cliente", async ({ page, context }) => {
    await ingresar(page, superadmin, /\/bo$/);
    await expect(page.getByRole("heading", { name: "Backoffice" })).toBeVisible();
    await expect(page.getByText(superadmin.email)).toBeVisible();

    // /bo/ingresar con sesión completa (aal2) y rol lleva directo al panel; /acceso-denegado ya no corresponde.
    await page.goto("/bo/ingresar");
    await expect(page).toHaveURL(/\/bo$/);

    // Cookies de sesión: HttpOnly y SameSite=Lax; ninguna legible desde el navegador.
    const cookies = (await context.cookies()).filter((c) => c.name.startsWith("sb-"));
    expect(cookies.length).toBeGreaterThan(0);
    for (const c of cookies) {
      expect(c.httpOnly, c.name).toBe(true);
      expect(c.sameSite, c.name).toBe("Lax");
    }
    expect(await page.evaluate(() => document.cookie)).not.toMatch(/sb-/);
  });

  test("encabezados de seguridad, noindex y robots que bloquean todo", async ({ page, request }) => {
    await ingresar(page, superadmin, /\/bo$/);
    const r = await page.request.get("/bo");
    const h = r.headers();
    expect(h["x-robots-tag"]).toContain("noindex");
    expect(h["cache-control"]).toContain("no-store");
    expect(h["content-security-policy"]).toContain("default-src 'self'");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["referrer-policy"]).toBeTruthy();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

    // robots.txt es público y bloquea todo; las respuestas sin sesión también llevan noindex.
    const robots = await request.get("/robots.txt");
    expect(robots.ok()).toBe(true);
    expect(await robots.text()).toMatch(/User-agent: \*\s+Disallow: \/\s*$/im);
    const sinSesion = await request.get("/bo/ingresar");
    expect(sinSesion.headers()["x-robots-tag"]).toContain("noindex");
  });

  test("cerrar sesión la invalida en el servidor, no solo borra la cookie", async ({ page, context }) => {
    await ingresar(page, superadmin, /\/bo$/);
    const viejas = await context.cookies();

    await salir(page);
    await page.goto("/bo");
    await expect(page).toHaveURL(/\/bo\/ingresar/);

    // Quien se hubiera copiado las cookies de antes no puede volver a entrar: el token fue revocado.
    await context.addCookies(viejas);
    await page.goto("/bo");
    await expect(page).toHaveURL(/\/bo\/ingresar/);
  });

  test("salir solo se hace por POST desde el propio sitio", async ({ page, request }) => {
    await ingresar(page, superadmin, /\/bo$/);
    expect((await page.request.get("/auth/salir", { maxRedirects: 0 })).status()).toBe(405);
    const ajeno = await page.request.post("/auth/salir", { maxRedirects: 0, headers: { origin: "https://ajeno.example" } });
    expect(ajeno.status()).toBe(403);
    await page.goto("/bo");
    await expect(page.getByRole("heading", { name: "Backoffice" })).toBeVisible();
    await request.dispose();
  });

  test("cambia su contraseña: pide la actual, cierra la sesión y entra con la nueva", async ({ page }) => {
    const u = await crearUsuario("bo-cambia");
    darRol(u, "superadmin");
    await prepararFactor(u);
    await ingresar(page, u, /\/bo$/);
    await page.getByRole("link", { name: "Cambiar contraseña" }).click();
    await expect(page).toHaveURL(/\/bo\/contrasena/);

    const nueva = `Bb2-${u.contrasena.slice(4)}`;
    await page.locator('input[name="actual"]').fill("Equivocada-1234");
    await page.locator('input[name="contrasena"]').fill(nueva);
    await page.locator('input[name="repetir"]').fill(nueva);
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page.getByText("La contraseña actual no es correcta.")).toBeVisible();

    await page.locator('input[name="actual"]').fill(u.contrasena);
    await page.locator('input[name="contrasena"]').fill(nueva);
    await page.locator('input[name="repetir"]').fill(nueva);
    await page.getByRole("button", { name: "Guardar contraseña" }).click();
    await expect(page).toHaveURL(/\/bo\/ingresar\?aviso=contrasena/);
    await expect(page.getByText("Cambiaste tu contraseña.")).toBeVisible();

    // Entra con la contraseña nueva, y sigue pidiendo el código de la app de autenticación.
    await enviarIngreso(page, u.email, nueva);
    await expect(page.getByText("Escribí el código de 6 dígitos de tu app de autenticación.")).toBeVisible();
    await enviarCodigo(page, codigoSiguiente(u.secreto!), "Verificar e ingresar");
    await expect(page).toHaveURL(/\/bo$/);
  });
});

test.describe("verificación en dos pasos (D-02)", () => {
  test("primera vez: activa la app de autenticación con el QR y la clave, y entra", async ({ page, context }) => {
    const u = await crearUsuario("bo-alta");
    darRol(u, "superadmin");
    await page.goto("/bo/ingresar");
    await enviarIngreso(page, u.email, u.contrasena);

    // Pantalla de alta: título, explicación, QR (SVG), clave en texto y el botón del paso.
    await expect(page.getByRole("heading", { name: "Activá la verificación en dos pasos" })).toBeVisible();
    await expect(
      page.getByText("Escaneá este código con tu app de autenticación y escribí el código de 6 dígitos que te muestra."),
    ).toBeVisible();
    await expect(page.getByRole("img", { name: "Código QR para tu app de autenticación" })).toBeVisible();
    await expect(page.getByText("Si no podés escanear, copiá esta clave:")).toBeVisible();
    const secreto = (await page.locator("code").innerText()).replace(/\s/g, "");
    expect(secreto).toMatch(/^[A-Z2-7]{16,}$/);

    // Con la contraseña sola todavía no hay acceso a nada.
    expect((await page.request.get("/api/v1/otra", { maxRedirects: 0 })).status()).toBe(401);

    // Un código que no es el de la app: el aviso, y sigue en el alta con el mismo QR.
    await enviarCodigo(page, "000000", "Activar e ingresar");
    await esperarAviso(page, "El código no es correcto.");
    await expect(page.getByRole("heading", { name: "Activá la verificación en dos pasos" })).toBeVisible();
    expect((await page.locator("code").innerText()).replace(/\s/g, "")).toBe(secreto);

    await enviarCodigo(page, codigoSiguiente(secreto), "Activar e ingresar");
    await page.waitForURL(/\/bo$/);
    await expect(page.getByRole("heading", { name: "Backoffice" })).toBeVisible();

    // La cookie de actividad (8 h de inactividad) existe y no se puede leer desde el navegador.
    const act = (await context.cookies()).find((c) => c.name === "vm_bo_act");
    expect(act?.httpOnly).toBe(true);
    expect(act?.sameSite).toBe("Lax");
    expect(await page.evaluate(() => document.cookie)).not.toMatch(/vm_bo_act/);

    // La próxima vez ya no es el alta: pide el código.
    u.secreto = secreto;
    await salir(page);
    await enviarIngreso(page, u.email, u.contrasena);
    await expect(page.getByText("Escribí el código de 6 dígitos de tu app de autenticación.")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Activá la verificación en dos pasos" })).toHaveCount(0);
  });

  test("con la contraseña sola (aal1) no entra a nada: ni al panel, ni a la API, ni a «acceso denegado»", async ({ page }) => {
    await page.goto("/bo/ingresar");
    await enviarIngreso(page, superadmin.email, superadmin.contrasena);
    await expect(page.getByText("Escribí el código de 6 dígitos de tu app de autenticación.")).toBeVisible();
    await expect(page.getByLabel("Código de verificación")).toBeVisible();
    await expect(page.getByRole("button", { name: "Verificar e ingresar", exact: true })).toBeVisible();

    for (const ruta of ["/bo", "/bo/contrasena", "/acceso-denegado"]) {
      await page.goto(ruta);
      await expect(page, ruta).toHaveURL(/\/bo\/ingresar/);
      await expect(page.getByText("Escribí el código de 6 dígitos de tu app de autenticación.")).toBeVisible();
    }
    const api = await page.request.get("/api/v1/otra", { maxRedirects: 0 });
    expect(api.status()).toBe(401);
    expect(await api.json()).toEqual({ error: "mfa_requerida" });
  });

  test("la base también lo exige: mi_rol_bo() no responde con aal1 y responde con aal2", async () => {
    const r = await miRolPorApi(superadmin);
    expect(r.aal1).toBeNull();
    expect(r.aal2).toBe("superadmin");
  });

  test("código mal escrito o incorrecto: avisos del diseño; con el correcto entra", async ({ page }) => {
    await page.goto("/bo/ingresar");
    await enviarIngreso(page, superadmin.email, superadmin.contrasena);
    await enviarCodigo(page, "12345", "Verificar e ingresar");
    await expect(page.getByText("El código tiene 6 números.")).toBeVisible();
    await enviarCodigo(page, "000000", "Verificar e ingresar");
    await expect(page.getByRole("alert").filter({ hasText: "El código no es correcto." })).toBeVisible();
    await expect(page).toHaveURL(/\/bo\/ingresar/);
    await enviarCodigo(page, codigoSiguiente(superadmin.secreto!), "Verificar e ingresar");
    await page.waitForURL(/\/bo$/);
  });

  test("después de 5 códigos incorrectos bloquea el código (también el correcto)", async ({ page }) => {
    await page.goto("/bo/ingresar");
    await enviarIngreso(page, superadmin.email, superadmin.contrasena);
    await expect(page.getByText("Escribí el código de 6 dígitos de tu app de autenticación.")).toBeVisible();
    for (let i = 1; i <= 5; i++) {
      await intentar(page, () => enviarCodigo(page, "000000", "Verificar e ingresar"), "Verificar e ingresar");
      await expect(page.getByRole("alert").filter({ hasText: "El código no es correcto." })).toBeVisible();
      expect(intentosContados("bo_codigo_usuario"), `códigos contados tras el ${i}`).toBe(i);
    }
    await intentar(page, () => enviarCodigo(page, codigoSiguiente(superadmin.secreto!), "Verificar e ingresar"), "Verificar e ingresar");
    await expect(page.getByRole("alert").filter({ hasText: "Hiciste muchos intentos." })).toBeVisible();
    await expect(page).toHaveURL(/\/bo\/ingresar/);
  });
});

test.describe("inactividad de la sesión (8 h)", () => {
  test("sin la cookie de actividad vigente, la sesión se cierra y se revoca", async ({ page, context }) => {
    await ingresar(page, superadmin, /\/bo$/);
    const antes = await context.cookies();
    expect(antes.some((c) => c.name === "vm_bo_act")).toBe(true);

    // Se vence la actividad (equivale a pasar 8 h sin entrar): el proxy cierra la sesión.
    await context.clearCookies({ name: "vm_bo_act" });
    await page.goto("/bo");
    await expect(page).toHaveURL(/\/bo\/ingresar/);
    expect((await context.cookies()).filter((c) => c.name.startsWith("sb-") || c.name === "vm_bo_act")).toHaveLength(0);

    // Con las cookies de antes (incluida la de actividad) tampoco entra: los tokens se revocaron.
    await context.addCookies(antes);
    await page.goto("/bo");
    await expect(page).toHaveURL(/\/bo\/ingresar/);
  });

  test("una cookie de actividad adulterada no sirve", async ({ page, context }) => {
    await ingresar(page, superadmin, /\/bo$/);
    const cookies = await context.cookies();
    const act = cookies.find((c) => c.name === "vm_bo_act")!;
    await context.addCookies([{ ...act, value: `${act.value.split(".")[0]}.firma-falsa` }]);
    await page.goto("/bo");
    await expect(page).toHaveURL(/\/bo\/ingresar/);
  });
});

test.describe("recuperar la contraseña", () => {
  test("un link inválido termina en «Este link venció o no es válido»", async ({ page }) => {
    await page.goto("/auth/callback?token_hash=invalido&type=recovery");
    await expect(page).toHaveURL(/\/nueva-contrasena/);
    await expect(page.getByRole("heading", { name: "Este link venció o no es válido" })).toBeVisible();
  });
});
