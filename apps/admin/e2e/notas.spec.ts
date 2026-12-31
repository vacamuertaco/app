import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import sharp from "sharp";
import { crearUsuario, darRol, ingresar, prepararFactor, reiniciarLimites, sql, type Usuario } from "./apoyo";

/*
 * Notas en el BackOffice contra Supabase local: acceso (sesión + rol + aal2), crear borrador, publicar
 * con validación del servidor, slug fijo, orden en la Home (las demás se corren), fecha futura, imagen por
 * URL firmada (se recodifica a WebP y se borra el original), eliminar y auditoría. Los datos son
 * propios de cada corrida (títulos con un sufijo al azar) y se limpian al final.
 */

test.describe.configure({ mode: "serial" });

const SUFIJO = randomBytes(4).toString("hex");
const titulo = (t: string) => `${t} ${SUFIJO}`;
const comillas = (s: string) => s.replace(/'/g, "''");

let superadmin: Usuario;
let moderador: Usuario;

test.beforeAll(async () => {
  [superadmin, moderador] = await Promise.all([crearUsuario("bo-notas"), crearUsuario("bo-notas-mod")]);
  darRol(superadmin, "superadmin");
  darRol(moderador, "moderador");
  await prepararFactor(superadmin);
});

test.afterAll(() => {
  sql(`delete from public.nota where titulo like '%${SUFIJO}'`);
});

test.beforeEach(() => reiniciarLimites());

const CUERPO = `${"Los salarios del sector se rigen por el convenio colectivo. ".repeat(6)}\n\n## Cómo se arma un recibo\n\n${"Conviene revisar cada concepto antes de aceptar una propuesta. ".repeat(3)}`;

/** Completa lo que exige publicar (sin imagen: es opcional) y deja los campos que se quieran cambiar para cada caso. */
async function completar(page: Page, t: string, extra: { orden?: string; fecha?: string } = {}) {
  await page.locator("#ne-title").fill(t);
  await page.locator("#ne-lead").fill("Repasamos los salarios de convenio, adicionales por diagrama y viandas.");
  await page.locator("#ne-cat").selectOption("empleos");
  await page.locator("#ne-body").fill(CUERPO);
  await page.locator("#ne-src").fill("Sindicato de Petroleros Privados");
  await page.locator("#ne-url").fill("https://example.com/convenio");
  await page.getByLabel("Publicada · se ve en Notas").check();
  if (extra.orden) {
    await page.getByRole("switch", { name: "Destacada en la Home" }).click();
    await page.locator("#ne-ord").selectOption(extra.orden);
  }
  if (extra.fecha) await page.locator("#ne-date").fill(extra.fecha);
}

async function guardar(page: Page, boton: string | RegExp) {
  await page.getByRole("button", { name: boton }).click();
}

const fila = (t: string) => sql(`select estado || '|' || coalesce(orden_home::text, '') || '|' || slug from public.nota where titulo = '${comillas(t)}'`);
const campo = (t: string, c: string) => sql(`select ${c} from public.nota where titulo = '${comillas(t)}'`);

test.describe("acceso", () => {
  test("sin sesión, /bo/notas y el editor mandan al ingreso", async ({ page }) => {
    for (const ruta of ["/bo/notas", "/bo/notas/nueva", "/bo/notas/1"]) {
      await page.goto(ruta);
      await expect(page).toHaveURL(/\/bo\/ingresar/);
    }
  });

  test("un rol sin acceso (moderador) no ve las notas", async ({ page }) => {
    await ingresar(page, moderador, /\/acceso-denegado/);
    await page.goto("/bo/notas");
    await expect(page).toHaveURL(/\/acceso-denegado/);
    await expect(page.getByText("Nueva nota")).toHaveCount(0);
  });
});

test.describe("SuperAdmin con verificación en dos pasos", () => {
  test.beforeEach(async ({ page }) => {
    await ingresar(page, superadmin, /\/bo\/?$/);
  });

  test("el menú muestra solo lo que existe", async ({ page }) => {
    await page.goto("/bo/notas");
    const menu = page.getByRole("complementary", { name: "Menú del BackOffice" });
    await expect(menu.getByRole("link", { name: "Notas" })).toHaveAttribute("aria-current", "page");
    await expect(menu.getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Configuración" })).toBeVisible();
    await expect(menu.getByRole("link")).toHaveCount(6); // la marca, Publicaciones, Reportes, Notas, Configuración y Cambiar contraseña
  });

  test("borrador: alcanza con el título; el servidor también valida para publicar", async ({ page }) => {
    const t = titulo("Guía para proveedores");
    await page.goto("/bo/notas/nueva");
    await expect(page.getByRole("heading", { name: "Nueva nota" })).toBeVisible();

    // Cliente: un título corto no guarda.
    await page.locator("#ne-title").fill("Corto");
    await guardar(page, "Guardar borrador");
    await expect(page.getByText("El título tiene que tener entre 10 y 120 caracteres.")).toBeVisible();

    await page.locator("#ne-title").fill(t);
    await guardar(page, "Guardar borrador");
    await expect(page.getByRole("status").filter({ hasText: "Guardamos la nota como borrador." })).toBeVisible();
    await expect(page).toHaveURL(/\/bo\/notas\/\d+/);
    expect(fila(t)).toMatch(/^borrador\|\|guia-para-proveedores-/);
    expect(campo(t, "primera_publicacion_en is null")).toBe("t");

    // Servidor: publicar desde el listado sin la fuente ni el cuerpo no se deja.
    await page.goto(`/bo/notas?q=${encodeURIComponent(SUFIJO)}`);
    await page.getByRole("row", { name: new RegExp(t) }).getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByRole("status").filter({ hasText: `Para publicar «${t}» falta` })).toBeVisible();
    expect(campo(t, "estado")).toBe("borrador");
  });

  test("publicar, slug fijo desde la primera publicación y despublicar", async ({ page }) => {
    const t = titulo("Cuánto cobra un operario");
    await page.goto("/bo/notas/nueva");
    await completar(page, t);
    await guardar(page, "Guardar y publicar");
    await expect(page.getByRole("status").filter({ hasText: "Guardamos y publicamos la nota." })).toBeVisible();
    const [estado, , slug] = fila(t).split("|");
    expect(estado).toBe("publicada");
    expect(campo(t, "primera_publicacion_en is not null")).toBe("t");

    // El cuerpo se guarda como HTML saneado, con el intertítulo como h2.
    expect(campo(t, "cuerpo_html")).toContain("<h2>Cómo se arma un recibo</h2>");

    // Cambiar el título no cambia la dirección.
    await page.locator("#ne-title").fill(titulo("Cuánto cobra un operario petrolero en 2026"));
    await guardar(page, "Guardar y publicar");
    await expect(page.getByRole("status").filter({ hasText: "Guardamos y publicamos la nota." })).toBeVisible();
    expect(sql(`select slug from public.nota where titulo = '${comillas(titulo("Cuánto cobra un operario petrolero en 2026"))}'`)).toBe(slug);

    // Despublicar con confirmación en línea.
    await page.goto(`/bo/notas?q=${encodeURIComponent(SUFIJO)}`);
    const f = page.getByRole("row", { name: /Cuánto cobra un operario petrolero en 2026/ });
    await f.getByRole("button", { name: "Despublicar" }).click();
    await f.getByRole("button", { name: "Sí, despublicar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Despublicaste" })).toBeVisible();
    expect(campo(titulo("Cuánto cobra un operario petrolero en 2026"), "estado")).toBe("borrador");
    expect(sql(`select count(*) from public.auditoria where accion = 'nota_despublicar' and actor_id = '${superadmin.id}'`)).toBe("1");
  });

  test("orden en la Home: si el lugar está ocupado, se corren las demás", async ({ page }) => {
    const a = titulo("Nota destacada A");
    const b = titulo("Nota destacada B");
    for (const [t, orden] of [[a, "1"], [b, "1"]] as const) {
      await page.goto("/bo/notas/nueva");
      await completar(page, t, { orden });
      if (t === b) await expect(page.getByText(`«${a}» está en el orden 1: la corremos al 2.`)).toBeVisible();
      await guardar(page, "Guardar y publicar");
      await expect(page.getByRole("status").filter({ hasText: "Guardamos y publicamos la nota." })).toBeVisible();
    }
    expect(campo(b, "orden_home")).toBe("1");
    expect(campo(a, "orden_home")).toBe("2");
    // Nunca dos notas con el mismo lugar.
    expect(sql("select count(*) - count(distinct orden_home) from public.nota where orden_home is not null")).toBe("0");
  });

  test("fecha futura: queda programada y se publica sola", async ({ page }) => {
    const t = titulo("Nota programada");
    await page.goto("/bo/notas/nueva");
    await completar(page, t, { fecha: "2099-01-15" });
    await guardar(page, "Guardar y publicar");
    await expect(page.getByRole("status").filter({ hasText: "15/01/2099" })).toBeVisible();
    expect(campo(t, "estado")).toBe("publicada");
    expect(campo(t, "publicada_en > now()")).toBe("t");
    // 15/01/2099 a las 00:00 de Buenos Aires (UTC-3).
    expect(campo(t, "to_char(publicada_en at time zone 'America/Argentina/Buenos_Aires', 'YYYY-MM-DD')")).toBe("2099-01-15");
  });

  test("imagen: URL firmada, WebP sin metadatos en el bucket público y original borrado", async ({ page }) => {
    const t = titulo("Nota con imagen");
    await page.goto("/bo/notas/nueva");
    await completar(page, t);
    const png = await sharp({ create: { width: 1300, height: 700, channels: 3, background: "#036" } }).png().toBuffer();
    await page.locator('input[type="file"]').setInputFiles({ name: "operarios.png", mimeType: "image/png", buffer: png });
    await expect(page.getByText("operarios.png")).toBeVisible();
    await page.locator("#ne-alt").fill("Dos operarios junto a un equipo de perforación");
    await page.locator("#ne-credit").fill("Foto: archivo propio");
    await guardar(page, "Guardar y publicar");
    await expect(page.getByRole("status").filter({ hasText: "Guardamos y publicamos la nota." })).toBeVisible();

    const url = campo(t, "imagen_url");
    expect(url).toMatch(/\/storage\/v1\/object\/public\/notas\/[0-9a-f]{24}\.webp$/);
    const r = await page.request.get(url);
    expect(r.status()).toBe(200);
    const meta = await sharp(await r.body()).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.exif).toBeUndefined();
    expect(sql(`select count(*) from storage.objects where bucket_id = 'notas-originales' and name like '${superadmin.id}/%'`)).toBe("0");
  });

  test("imagen de menos de 1200 px: se rechaza y no se guarda nada", async ({ page }) => {
    await page.goto("/bo/notas/nueva");
    const chica = await sharp({ create: { width: 800, height: 500, channels: 3, background: "#036" } }).jpeg().toBuffer();
    await page.locator('input[type="file"]').setInputFiles({ name: "chica.jpg", mimeType: "image/jpeg", buffer: chica });
    await expect(page.getByText("La imagen tiene que tener al menos 1200 px de ancho.")).toBeVisible();
    expect(sql(`select count(*) from storage.objects where bucket_id = 'notas-originales' and name like '${superadmin.id}/%'`)).toBe("0");
  });

  test("eliminar con confirmación en línea y auditoría sin IP ni user agent", async ({ page }) => {
    const t = titulo("Guía para proveedores");
    await page.goto(`/bo/notas?q=${encodeURIComponent(SUFIJO)}`);
    const f = page.getByRole("row", { name: new RegExp(t) });
    await f.getByRole("button", { name: "Eliminar" }).click();
    await expect(f.getByText(`¿Eliminar «${t}»? No se puede deshacer.`)).toBeVisible();
    await f.getByRole("button", { name: "Sí, eliminar" }).click();
    await expect(page.getByRole("status").filter({ hasText: `Eliminaste «${t}».` })).toBeVisible();
    expect(sql(`select count(*) from public.nota where titulo = '${comillas(t)}'`)).toBe("0");
    expect(sql(`select count(*) from public.auditoria where accion = 'nota_eliminar' and actor_id = '${superadmin.id}'`)).toBe("1");
    // La auditoría de notas no guarda IP ni user agent.
    expect(sql("select count(*) from public.auditoria where accion like 'nota\\_%' and (despues::text ~* '(user.?agent|\"ip\")' or meta::text ~* '(user.?agent|\"ip\")')")).toBe("0");
  });

  test("filtros: sin resultados", async ({ page }) => {
    await page.goto(`/bo/notas?q=${encodeURIComponent("no-existe-" + SUFIJO)}`);
    await expect(page.getByText("No hay resultados con estos filtros")).toBeVisible();
    await page.getByRole("status").getByRole("button", { name: "Borrar filtros" }).click();
    await expect(page).toHaveURL(/\/bo\/notas$/);
  });
});

test.describe("aviso al sitio (otro proyecto de Vercel)", () => {
  const web = process.env.WEB_URL ?? "http://localhost:3000";
  const secreto = process.env.REVALIDAR_SECRETO ?? "";

  test("el sitio solo acepta el aviso con el secreto", async ({ request }) => {
    test.skip(secreto.length < 16, "sin REVALIDAR_SECRETO en este entorno");
    expect((await request.post(`${web}/api/v1/revalidar`)).status()).toBe(401);
    expect((await request.post(`${web}/api/v1/revalidar`, { headers: { authorization: "Bearer incorrecto-incorrecto" } })).status()).toBe(401);
    expect((await request.post(`${web}/api/v1/revalidar`, { headers: { authorization: `Bearer ${secreto}` } })).status()).toBe(200);
    expect((await request.get(`${web}/api/v1/revalidar`)).status()).toBe(405);
  });
});
