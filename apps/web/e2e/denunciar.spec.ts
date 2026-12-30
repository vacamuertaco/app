import { expect, test, type Page } from "@playwright/test";
import { msg } from "@vm/validacion";
import { crearUsuario, ingresar, sql, type Usuario } from "./apoyo";

/*
 * «Denunciar» (T82) de punta a punta contra Supabase local, en escritorio y celular: el pie de la
 * ficha, el panel lateral, la validación, el reporte guardado, el repetido con la misma respuesta, el
 * enlace /denunciar y lo que ve el anunciante en Mis avisos cuando se modera su aviso.
 */

test.describe.configure({ mode: "serial" });

const LETRAS = "abcdefghijklmnopqrstuvwxyz";
const PALABRA = "zd" + Array.from({ length: 8 }, () => LETRAS[Math.floor(Math.random() * 26)]).join("");
const TITULO = `Soldador calificado ${PALABRA}`;
const DESCRIPCION = "Pide una seña por transferencia antes de la entrevista.";

let anunciante: Usuario;
let avisoId = 0;
let codigo = "";
let slug = "";

test.beforeAll(async () => {
  anunciante = await crearUsuario("denuncia");
  avisoId = Number(
    sql(`
      with nuevo as (
        insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                                  nombre_anunciante, contacto_email, atributos)
        select '${anunciante.id}', s.id,
               (select c.id from public.categoria c where c.seccion_id = s.id order by c.orden limit 1),
               '${TITULO}', '<p>Sumate al equipo de soldadura en la cuenca, con base en Añelo.</p>',
               (select l.id from public.localidad l where l.slug = 'anelo' limit 1),
               'Metalúrgica E2E', 'rrhh-${PALABRA}@empresa.e2e.vacamuerta.test',
               '{"experiencia":"senior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia"],"tareas":["Soldar"]}'::jsonb
        from public.seccion s where s.slug = 'empleos'
        returning id
      )
      select id from nuevo`),
  );
  sql(`update public.aviso set estado = 'activa' where id = ${avisoId}`);
  [codigo = "", slug = ""] = sql(`select codigo || '|' || slug from public.aviso where id = ${avisoId}`).split("|");
});

test.beforeEach(() => {
  sql("delete from privado.limite_intento");
});

const reportes = (condicion: string) => Number(sql(`select count(*) from public.reporte_aviso where aviso_id = ${avisoId} and ${condicion}`));

async function abrir(page: Page) {
  await page.goto(`/empleo/ofertas/${slug}/`);
  await expect(page.getByText(`Publicación #${codigo}`).first()).toBeVisible();
  await page.getByRole("button", { name: "Denunciar", exact: true }).click();
  const panel = page.getByRole("dialog", { name: msg("denTitulo") });
  await expect(panel).toBeVisible();
  return panel;
}

for (const dispositivo of ["escritorio", "celular @celular"]) {
  test(`denunciar un aviso: ${dispositivo}`, async ({ page }, info) => {
    const email = `denuncia-${info.project.name}-${PALABRA}@ejemplo.com`;
    const panel = await abrir(page);

    // Panel lateral de 480 px en escritorio y a todo el ancho en el celular; sin modales.
    const ancho = page.viewportSize()!.width;
    await expect.poll(async () => Math.round((await panel.boundingBox())!.x + (await panel.boundingBox())!.width)).toBe(ancho);
    expect(Math.abs((await panel.boundingBox())!.width - Math.min(480, ancho))).toBeLessThanOrEqual(1);
    await expect(panel.getByRole("button", { name: "Cerrar", exact: true })).toBeFocused();

    // Validación en el lugar.
    await panel.getByRole("button", { name: "Enviar denuncia" }).click();
    await expect(panel.getByText(msg("denMotivo"))).toBeVisible();
    await expect(panel.getByText(msg("denDescripcion"))).toBeVisible();
    expect(reportes(`email = '${email}'`)).toBe(0);

    await panel.getByRole("radio", { name: "Pide dinero por adelantado" }).check();
    await panel.getByRole("textbox", { name: /Descripción/ }).fill(DESCRIPCION);
    await panel.getByRole("textbox", { name: /Tu email/ }).fill(email);
    await panel.getByRole("button", { name: "Enviar denuncia" }).click();
    await expect(panel.getByRole("heading", { name: msg("denExito") })).toBeVisible();
    await expect(panel.getByText(/^R-\d{4,}$/)).toBeVisible();
    await expect(panel.getByText(msg("denRevision"))).toBeVisible();
    expect(reportes(`email = '${email}' and motivo = 'pide_dinero' and estado = 'abierto'`)).toBe(1);

    // Al cerrar, el foco vuelve a «Denunciar».
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Denunciar", exact: true })).toBeFocused();

    // Un repetido responde igual que un éxito y no suma otro reporte abierto.
    const otra = await abrir(page);
    await otra.getByRole("radio", { name: "Pide dinero por adelantado" }).check();
    await otra.getByRole("textbox", { name: /Descripción/ }).fill(DESCRIPCION);
    await otra.getByRole("textbox", { name: /Tu email/ }).fill(email);
    await otra.getByRole("button", { name: "Enviar denuncia" }).click();
    await expect(otra.getByRole("heading", { name: msg("denExito") })).toBeVisible();
    await expect(otra.getByText(/^R-\d{4,}$/)).toBeVisible();
    expect(reportes(`email = '${email}' and estado = 'abierto'`)).toBe(1);
  });
}

test("el aviso sigue publicado aunque tenga reportes, y «reportá este aviso» abre el mismo panel", async ({ page }) => {
  expect(sql(`select estado from public.aviso where id = ${avisoId}`)).toBe("activa");
  await page.goto(`/empleo/ofertas/${slug}/`);
  await page.getByRole("button", { name: "reportá este aviso" }).click();
  await expect(page.getByRole("dialog", { name: msg("denTitulo") })).toBeVisible();
});

test("/denunciar lleva a la pregunta con la respuesta a la vista, con una redirección temporal", async ({ page, request }) => {
  const r = await request.get("/denunciar", { maxRedirects: 0 });
  expect(r.status()).toBe(307);
  expect(r.headers().location).toContain("/preguntas-frecuentes#reportar");
  await page.goto("/contacto");
  await page.getByRole("link", { name: "Reportar un aviso" }).filter({ visible: true }).first().click();
  await expect(page).toHaveURL(/\/preguntas-frecuentes#reportar$/);
  await expect(page.locator("#reportar").getByText("Con el enlace «Denunciar», al pie de cada publicación.")).toBeInViewport();
});

for (const dispositivo of ["escritorio", "celular @celular"]) {
  test(`el anunciante ve en Mis avisos por qué se pausó y no puede reactivarlo: ${dispositivo}`, async ({ page }) => {
    const motivo = "Pide dinero por adelantado a quien se postula.";
    sql(`select set_config('vm.actor', 'moderacion', true);
         update public.aviso set estado = 'activa', moderacion_motivo = null where id = ${avisoId} and estado <> 'activa';
         update public.aviso set estado = 'pausada', moderacion_motivo = '${motivo}' where id = ${avisoId}`);
    await ingresar(page, anunciante);
    await page.goto("/cuenta/avisos");
    await expect(page.getByText(`Motivo: ${motivo}`).filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Reactivar" }).filter({ visible: true })).toHaveCount(0);
    // Nunca datos de quien denunció.
    expect(await page.content()).not.toContain(`-${PALABRA}@ejemplo.com`);
  });
}
