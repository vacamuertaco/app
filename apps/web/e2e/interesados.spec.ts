import { expect, test } from "@playwright/test";
import { crearUsuario, ingresar, sql, tokenDe, type Usuario } from "./apoyo";

/*
 * Interesados (T63) de punta a punta contra Supabase local: la bandeja con filtros y «Ver más», el panel de
 * detalle, el cambio de estado, el contador del menú, la descarga del CV (solo el dueño) y el aislamiento
 * entre anunciantes. Los contactos se cargan por SQL (el alta pública ya se prueba en la postulación).
 */

test.describe.configure({ mode: "serial" });

const LETRAS = "abcdefghijklmnopqrstuvwxyz";
const PALABRA = "zi" + Array.from({ length: 8 }, () => LETRAS[Math.floor(Math.random() * 26)]).join("");
const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const SERVICIO = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const PDF = Buffer.from(`%PDF-1.7\n${" ".repeat(300)}\n%%EOF`);

let duena: Usuario;
let otra: Usuario;
let avisoId = 0;
let avisoAjenoId = 0;
let contactoCv = 0;
let contactoAjeno = 0;

function crearAviso(dueno: Usuario, titulo: string): number {
  const id = Number(
    sql(`
      with nuevo as (
        insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                                  nombre_anunciante, contacto_email, contacto_telefono, pedir_cv,
                                  precio_moneda, precio_desde, precio_hasta, atributos)
        select '${dueno.id}', s.id,
               (select c.id from public.categoria c where c.seccion_id = s.id order by c.orden limit 1),
               '${titulo}', '<p>Sumate al equipo de ${titulo} en la cuenca.</p>',
               (select l.id from public.localidad l where l.slug = 'anelo' limit 1),
               'Petro Servicios E2E', 'rrhh-${PALABRA}@empresa.e2e.vacamuerta.test', '+54 299 555 0188', true,
               'USD', 2800, 3400, '{"experiencia":"senior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia en yacimiento"],"tareas":["Operar la grúa"]}'::jsonb
        from public.seccion s where s.slug = 'empleos'
        returning id
      )
      select id from nuevo`),
  );
  sql(`update public.aviso set estado = 'activa' where id = ${id}`);
  return id;
}

function crearContacto(aviso: number, dueno: Usuario, nombre: string, minutosAtras: number, extra = ""): number {
  return Number(
    sql(`
      with nuevo as (
      insert into public.contacto (aviso_id, anunciante_id, medio, nombre, email, telefono, mensaje, creado_en ${extra ? ", cv_ruta, cv_nombre, cv_bytes" : ""})
      values (${aviso}, '${dueno.id}', '${extra ? "postulacion" : "formulario"}', '${nombre}',
              '${nombre.toLowerCase().replace(/[^a-z]/g, "")}@ejemplo.com', '2995550101',
              'Hola, me interesa. ${nombre} ${PALABRA}', now() - interval '${minutosAtras} minutes' ${extra})
      returning id)
      select id from nuevo`),
  );
}

async function subirCv(ruta: string) {
  const r = await fetch(`${URL_SUPABASE}/storage/v1/object/cv/${ruta}`, {
    method: "POST",
    headers: { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}`, "Content-Type": "application/pdf" },
    body: PDF,
  });
  expect(r.ok, `subir CV: HTTP ${r.status}`).toBe(true);
}

/** Si la descarga falla, dice en qué paso: la vista, la ruta que da la base o la firma del Storage. */
async function diagnosticoCv(u: Usuario, id: number): Promise<string> {
  const token = await tokenDe(u);
  const h = { apikey: ANON, Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const vista = await fetch(`${URL_SUPABASE}/rest/v1/interesado?select=tiene_cv,cv_nombre&id=eq.${id}`, { headers: h });
  const ruta = await fetch(`${URL_SUPABASE}/rest/v1/rpc/contacto_cv_ruta`, { method: "POST", headers: h, body: JSON.stringify({ p_contacto_id: id }) });
  const rutaTexto = await ruta.text();
  const firma = await fetch(`${URL_SUPABASE}/storage/v1/object/sign/cv/${JSON.parse(rutaTexto)}`, {
    method: "POST",
    headers: { apikey: SERVICIO, Authorization: `Bearer ${SERVICIO}`, "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: 60 }),
  });
  return `vista ${vista.status} ${await vista.text()} | ruta ${ruta.status} ${rutaTexto} | firma ${firma.status} ${await firma.text()}`;
}

test.beforeAll(async () => {
  duena = await crearUsuario("interesados");
  otra = await crearUsuario("ajena");
  avisoId = crearAviso(duena, `Operador de grúa ${PALABRA}`);
  avisoAjenoId = crearAviso(otra, `Chofer ${PALABRA}`);
  // 25 de formulario (más que una página de 20) y uno con CV, el más viejo.
  for (let i = 1; i <= 25; i++) crearContacto(avisoId, duena, `Persona${LETRAS[i % 26]} Numero${i}`, i);
  const ruta = `${avisoId}/${"a".repeat(32)}.pdf`;
  await subirCv(ruta);
  contactoCv = crearContacto(avisoId, duena, "Lucia Gomez", 600, `, '${ruta}', 'Lucia.pdf', ${PDF.length}`);
  const rutaAjena = `${avisoAjenoId}/${"b".repeat(32)}.pdf`;
  await subirCv(rutaAjena);
  contactoAjeno = crearContacto(avisoAjenoId, otra, "Intrusa Ajena", 5, `, '${rutaAjena}', 'Ajena.pdf', ${PDF.length}`);
});

test("sin sesión, la bandeja manda a ingresar", async ({ page }) => {
  await page.goto("/cuenta/interesados");
  await expect(page).toHaveURL(/\/cuenta\/ingresar/);
});

test("la bandeja muestra solo lo propio, con contador en el menú y paginación por «Ver más»", async ({ page }) => {
  await ingresar(page, duena);
  await page.goto("/cuenta/interesados");
  await expect(page.getByRole("heading", { level: 1, name: "Interesados" })).toBeVisible();
  await expect(page.getByText("Mostrando 20 de 26 interesados")).toBeVisible();
  await expect(page.getByText("Intrusa Ajena")).toHaveCount(0);
  await page.getByRole("button", { name: "Ver más interesados" }).click();
  await expect(page.getByText("Mostrando 26 de 26 interesados")).toBeVisible();
  await expect(page.getByRole("button", { name: "Ver más interesados" })).toHaveCount(0);
  // El nombre aparece también dentro del mensaje: se busca la fila (botón), que es una sola.
  await expect(page.getByRole("button", { name: /Lucia Gomez/ })).toHaveCount(1);
});

test("filtros: estado, búsqueda sin tildes y sin resultados con «Borrar filtros»", async ({ page }) => {
  await ingresar(page, duena);
  await page.goto("/cuenta/interesados");
  await page.getByLabel("Buscar").fill("lúcia");
  await expect(page).toHaveURL(/q=l%C3%BAcia|q=l\+?%C3%BAcia/);
  await expect(page.getByText("Mostrando 1 de 1 interesado")).toBeVisible();
  await page.getByLabel("Buscar").fill("zzzninguno");
  await expect(page.getByRole("heading", { name: "No hay interesados con esos filtros" })).toBeVisible();
  await page.getByRole("link", { name: "Borrar filtros" }).click();
  await expect(page.getByText("Mostrando 20 de 26 interesados")).toBeVisible();
  await page.getByLabel("Estado").selectOption("archivado");
  await expect(page.getByRole("heading", { name: "No hay interesados con esos filtros" })).toBeVisible();
});

test("detalle: abre el panel, descarga el CV firmado, marca respondido, archiva y deshace", async ({ page, context }) => {
  await ingresar(page, duena);
  await page.goto("/cuenta/interesados?q=lucia");
  await page.getByRole("button", { name: /Lucia Gomez/ }).click();
  const panel = page.getByRole("dialog");
  await expect(panel.getByRole("heading", { name: "Lucia Gomez" })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Descargar CV (PDF)" })).toBeVisible();
  await expect(panel.getByRole("link", { name: "Responder por email" })).toHaveAttribute("href", /^mailto:luciagomez@ejemplo\.com/);

  // El CV sale por una redirección a una URL firmada, no por una ruta pública.
  const cv = await context.request.get(`/cuenta/interesados/${contactoCv}/cv`, { maxRedirects: 0 });
  expect(cv.status(), await diagnosticoCv(duena, contactoCv)).toBe(302);
  expect(cv.headers()["location"]).toMatch(/\/storage\/v1\/object\/sign\/cv\//);

  await panel.getByRole("button", { name: "Marcar como respondido" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Marcaste el contacto de Lucia Gomez como respondido." })).toBeVisible();
  expect(sql(`select estado from public.contacto where id = ${contactoCv}`)).toBe("respondido");

  await page.getByRole("button", { name: "Deshacer" }).click();
  await expect.poll(() => sql(`select estado from public.contacto where id = ${contactoCv}`)).toBe("nuevo");

  await page.getByRole("button", { name: /Lucia Gomez/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Archivar" }).click();
  await expect.poll(() => sql(`select estado from public.contacto where id = ${contactoCv}`)).toBe("archivado");
});

test("el enlace del email abre el detalle (?ver=) y el Panel muestra los últimos interesados", async ({ page }) => {
  await ingresar(page, duena);
  await page.goto(`/cuenta/interesados?ver=${contactoCv}`);
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Lucia Gomez" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await page.goto("/cuenta");
  await expect(page.getByRole("heading", { name: "Últimos interesados" })).toBeVisible();
  await expect(page.getByText("Interesados nuevos")).toBeVisible();
  await page.getByRole("link", { name: "Ver todos los interesados" }).click();
  await expect(page).toHaveURL(/\/cuenta\/interesados$/);
});

test("aislamiento: otra persona no ve ni descarga ni cambia lo ajeno", async ({ page, context }) => {
  // Con la sesión de la intrusa (sin pasar por la app): ni la vista ni la función devuelven lo ajeno.
  const token = await tokenDe(otra);
  const vista = await fetch(`${URL_SUPABASE}/rest/v1/interesado?select=id&id=eq.${contactoCv}`, {
    headers: { apikey: ANON, Authorization: `Bearer ${token}` },
  });
  expect(await vista.json()).toEqual([]);
  const cambio = await fetch(`${URL_SUPABASE}/rest/v1/rpc/contacto_cambiar_estado`, {
    method: "POST",
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ p_contacto_id: contactoCv, p_estado: "respondido" }),
  });
  expect(await cambio.json()).toBeNull();
  expect(sql(`select estado from public.contacto where id = ${contactoCv}`)).toBe("archivado");

  await ingresar(page, otra);
  const robo = await context.request.get(`/cuenta/interesados/${contactoCv}/cv`, { maxRedirects: 0 });
  expect(robo.status()).toBe(404);
  const propio = await context.request.get(`/cuenta/interesados/${contactoAjeno}/cv`, { maxRedirects: 0 });
  expect(propio.status()).toBe(302);
  await page.goto(`/cuenta/interesados?ver=${contactoCv}`);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Lucia Gomez/ })).toHaveCount(0);
});

/** Elementos que se pasan del ancho de la pantalla (para decir cuál desborda si falla). */
const desbordados = () =>
  Array.from(document.querySelectorAll("body *"))
    .filter((e) => e.getBoundingClientRect().right > window.innerWidth + 1)
    .slice(0, 8)
    .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).slice(0, 40)}[${Math.round(e.getBoundingClientRect().right)}]`)
    .join(" ");

test("en el celular el panel ocupa todo el ancho y la lista no desborda", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await ingresar(page, duena);
  await page.goto("/cuenta/interesados");
  await expect(page.getByText("Mostrando 20 de 26 interesados")).toBeVisible();
  const antes = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(antes, `lista: ${await page.evaluate(desbordados)}`).toBeLessThanOrEqual(390);
  await page.getByRole("button", { name: /Persona/ }).first().click();
  const caja = await page.getByRole("dialog").boundingBox();
  expect(caja?.width).toBeLessThanOrEqual(391);
  expect(caja?.width).toBeGreaterThanOrEqual(380);
  // El panel entra deslizándose (como el de Mis avisos): se mide cuando la animación terminó.
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth), { message: `panel: ${await page.evaluate(desbordados)}` })
    .toBeLessThanOrEqual(390);
});
