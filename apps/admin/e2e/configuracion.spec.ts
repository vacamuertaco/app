import { expect, test } from "@playwright/test";
import { crearUsuario, darRol, ingresar, prepararFactor, reiniciarLimites, sql, type Usuario } from "./apoyo";

/*
 * BackOffice › Configuración contra Supabase local (T109): acceso (sesión + rol + aal2), el SuperAdmin
 * cambia la duración del aviso Simple con confirmación en el panel lateral, el servidor valida el
 * rango y el cambio queda auditado (quién, cuándo, valor anterior y nuevo; sin IP ni user agent).
 * El valor se restaura al terminar para no afectar a otras pruebas.
 */

test.describe.configure({ mode: "serial" });

let superadmin: Usuario;
let moderador: Usuario;
let sinRol: Usuario;

const dias = () => sql("select simple_duracion_dias from public.configuracion");

test.beforeAll(async () => {
  [superadmin, moderador, sinRol] = await Promise.all([
    crearUsuario("bo-conf"),
    crearUsuario("bo-conf-mod"),
    crearUsuario("bo-conf-sin"),
  ]);
  darRol(superadmin, "superadmin");
  darRol(moderador, "moderador");
  await prepararFactor(superadmin);
});

test.afterAll(() => {
  sql("update public.configuracion set simple_duracion_dias = 180");
});

test.beforeEach(() => reiniciarLimites());

test.describe("acceso", () => {
  test("sin sesión, /bo/configuracion manda al ingreso", async ({ page }) => {
    await page.goto("/bo/configuracion");
    await expect(page).toHaveURL(/\/bo\/ingresar/);
  });

  test("un usuario sin rol no accede", async ({ page }) => {
    await ingresar(page, sinRol, /\/acceso-denegado/);
    await page.goto("/bo/configuracion");
    await expect(page).toHaveURL(/\/acceso-denegado/);
    await expect(page.getByLabel("Duración del aviso Simple")).toHaveCount(0);
  });

  test("un moderador tampoco", async ({ page }) => {
    await ingresar(page, moderador, /\/acceso-denegado/);
    await page.goto("/bo/configuracion");
    await expect(page).toHaveURL(/\/acceso-denegado/);
  });
});

test.describe("SuperAdmin con verificación en dos pasos", () => {
  test.beforeEach(async ({ page }) => {
    await ingresar(page, superadmin, /\/bo\/?$/);
    await page.goto("/bo/configuracion");
  });

  test("muestra los 180 días por defecto y marca la sección en el menú", async ({ page }) => {
    await expect(page.getByRole("heading", { name: "Configuración", level: 1 })).toBeVisible();
    await expect(page.getByLabel("Duración del aviso Simple")).toHaveValue("180");
    await expect(page.getByText("Valor por defecto: 180 días.")).toBeVisible();
    const menu = page.getByRole("complementary", { name: "Menú del BackOffice" });
    await expect(menu.getByRole("link", { name: "Configuración" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("button", { name: "Descartar cambios" })).toBeDisabled();
  });

  test("el servidor y el navegador exigen el rango: vacío, texto, 0 y 366 no se guardan", async ({ page }) => {
    const campo = page.getByLabel("Duración del aviso Simple");
    const casos: [string, string][] = [
      ["", "Completá este campo."],
      ["abc", "Escribí solo números enteros."],
      ["0", "Tiene que ser entre 1 y 365 días."],
      ["366", "Tiene que ser entre 1 y 365 días."],
    ];
    for (const [valor, mensaje] of casos) {
      await campo.fill(valor);
      await page.getByRole("button", { name: "Guardar cambios" }).click();
      await expect(page.getByRole("alert").filter({ hasText: "Revisá los campos marcados para guardar." })).toBeVisible();
      await expect(page.getByText(mensaje)).toBeVisible();
      await expect(campo).toHaveAttribute("aria-invalid", "true");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
    expect(dias()).toBe("180");
    expect(sql("select count(*) from public.auditoria where accion = 'config_simple_dias'")).toBe("0");
  });

  test("cancelar la confirmación no cambia nada", async ({ page }) => {
    await page.getByLabel("Duración del aviso Simple").fill("120");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    const panel = page.getByRole("dialog", { name: "Confirmá el cambio" });
    await expect(panel).toBeVisible();
    await expect(panel.getByText("va a durar 120 días")).toBeVisible();
    await panel.getByRole("button", { name: "Cancelar" }).click();
    await expect(panel).toHaveCount(0);
    expect(dias()).toBe("180");
    await expect(page.getByLabel("Duración del aviso Simple")).toHaveValue("120");
  });

  test("Escape cierra el panel y deja el foco en «Guardar cambios»", async ({ page }) => {
    await page.getByLabel("Duración del aviso Simple").fill("100");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(page.getByRole("dialog", { name: "Confirmá el cambio" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Guardar cambios" })).toBeFocused();
  });

  test("cambia el valor con confirmación en el panel lateral y queda auditado", async ({ page }) => {
    await page.getByLabel("Duración del aviso Simple").fill("120");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    const panel = page.getByRole("dialog", { name: "Confirmá el cambio" });
    await expect(panel.getByText("va a durar 120 días")).toBeVisible();
    const confirmar = panel.getByRole("button", { name: "Confirmar cambio" });
    await expect(confirmar).toBeEnabled();
    await confirmar.click();

    await expect(page.getByRole("status").filter({ hasText: "Guardamos el cambio." })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    expect(dias()).toBe("120");

    // Auditoría: quién, cuándo, valor anterior y nuevo; nada de IP ni user agent.
    expect(sql(`select actor_id || '|' || actor_rol || '|' || entidad_id from public.auditoria where accion = 'config_simple_dias'`)).toBe(
      `${superadmin.id}|superadmin|simple_duracion_dias`,
    );
    expect(sql(`select (antes ->> 'simple_duracion_dias') || '>' || (despues ->> 'simple_duracion_dias') from public.auditoria where accion = 'config_simple_dias'`)).toBe("180>120");
    expect(sql(`select ocurrido_en > now() - interval '5 minutes' from public.auditoria where accion = 'config_simple_dias'`)).toBe("t");
    expect(sql(`select count(*) from public.auditoria where accion = 'config_simple_dias' and meta::text ~* '(ip|agent)'`)).toBe("0");

    // Recargar muestra el valor guardado y el último cambio.
    await page.reload();
    await expect(page.getByLabel("Duración del aviso Simple")).toHaveValue("120");
    await expect(page.getByText(/Último cambio: .*de 180 a 120 días/)).toBeVisible();
  });
});
