import { expect, test } from "@playwright/test";
import { crearUsuario, sql, type Usuario } from "./apoyo";

/*
 * Listado y ficha públicos de Empleos (Fase 4, PR B), sin sesión, contra Supabase local.
 * Los avisos se crean por SQL (como el sistema) con una palabra única en el título: cada consulta
 * del listado la busca, así no depende de otros avisos ni de la caché de otras pruebas.
 */

test.describe.configure({ mode: "serial" });

const LETRAS = "abcdefghijklmnopqrstuvwxyz";
const PALABRA = "zq" + Array.from({ length: 8 }, () => LETRAS[Math.floor(Math.random() * 26)]).join("");
const EMAIL_CONTACTO = `rrhh-${PALABRA}@empresa.e2e.vacamuerta.test`;
const TELEFONO = "+54 299 555 0199";
const UA_NAVEGADOR =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

let anunciante: Usuario;
const ids: number[] = [];
let confidencial = 0;
let pausado = 0;

/** Crea y publica un aviso de Empleos (como el sistema: pasa por las reglas de estado). */
function publicar(titulo: string, opciones: { oculta?: boolean; jornada?: string; localidad?: string } = {}): number {
  const atributos = JSON.stringify({
    experiencia: "senior",
    jornada: opciones.jornada ?? "completa",
    presencialidad: "presencial",
    requisitos: ["Experiencia en yacimiento"],
    tareas: ["Controlar los procedimientos en locación"],
    beneficios: ["Alojamiento", "Viáticos"],
  });
  const id = Number(
    sql(`
      with nuevo as (
        insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                                  nombre_anunciante, ocultar_anunciante, contacto_email, contacto_telefono,
                                  precio_moneda, precio_desde, precio_hasta, atributos)
        select '${anunciante.id}', s.id,
               (select c.id from public.categoria c where c.seccion_id = s.id order by c.orden limit 1),
               '${titulo}', '<p>Sumate al equipo de ${titulo} en la cuenca, con base en Añelo.</p><ul><li>Diagrama 14x14</li></ul>',
               (select l.id from public.localidad l where l.slug = '${opciones.localidad ?? "anelo"}' limit 1),
               'Petro Servicios E2E', ${opciones.oculta ? "true" : "false"}, '${EMAIL_CONTACTO}', '${TELEFONO}',
               'USD', 2800, 3400, '${atributos}'::jsonb
        from public.seccion s where s.slug = 'empleos'
        returning id
      )
      select id from nuevo`),
  );
  sql(`update public.aviso set estado = 'activa' where id = ${id}`);
  return id;
}

test.beforeAll(async () => {
  anunciante = await crearUsuario("listado");
  for (let i = 1; i <= 11; i++) ids.push(publicar(`Operador ${PALABRA} ${i}`, { jornada: i % 2 ? "completa" : "parcial" }));
  confidencial = publicar(`Supervisor ${PALABRA} confidencial`, { oculta: true });
  ids.push(confidencial);
  // Otra palabra: no aparece en el listado de las pruebas ni se prefetchea su ficha.
  pausado = publicar(`Pausado ${PALABRA}x`);
  sql(`update public.aviso set estado = 'pausada' where id = ${pausado}`);
});

const slugDe = (id: number) => sql(`select slug from public.aviso where id = ${id}`);

test("listado: búsqueda, filtros en la URL, paginación y sin contacto", async ({ page }) => {
  await page.goto(`/empleo/ofertas/?q=${PALABRA}`);
  await expect(page.getByRole("heading", { name: /12 empleos en Vaca Muerta/ })).toBeVisible();
  // 10 por página; «Mostrar más avisos» trae la siguiente con el cursor.
  await expect(page.getByText("Viste 10 de 12 avisos")).toBeVisible();
  await page.getByRole("link", { name: "Mostrar más avisos" }).click();
  await expect(page).toHaveURL(new RegExp(`pagina=2`));
  await expect(page.getByText("Viste 12 de 12 avisos")).toBeVisible();
  await expect(page.getByRole("link", { name: "Mostrar más avisos" })).toHaveCount(0);

  // Filtro por URL (compartible): solo jornada completa (6 de 11 + el confidencial).
  await page.goto(`/empleo/ofertas/?q=${PALABRA}&jornada=completa`);
  await expect(page.getByRole("heading", { name: /7 empleos en Vaca Muerta/ })).toBeVisible();
  // La página filtrada no se indexa y su canonical es el listado sin filtros.
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/empleo\/ofertas\/$/);

  // Nunca el contacto del anunciante (DA-25), ni el nombre de la empresa confidencial.
  const html = await page.content();
  expect(html).not.toContain(EMAIL_CONTACTO);
  expect(html).not.toContain(TELEFONO);
  await page.goto(`/empleo/ofertas/?q=${PALABRA}`);
  const tarjetaConf = page.locator("article", { hasText: `Supervisor ${PALABRA} confidencial` }).first();
  await expect(tarjetaConf).not.toContainText("Petro Servicios E2E");

  // Sin resultados: estado vacío del diseño.
  await page.goto(`/empleo/ofertas/?q=${PALABRA}xx`);
  await expect(page.getByText(/No encontramos empleos/)).toBeVisible();
});

test("ficha: datos, JSON-LD, canonical, sin contacto y Postularme lleva al formulario", async ({ page }) => {
  const id = ids[0]!;
  const slug = slugDe(id);
  const r = await page.goto(`/empleo/ofertas/${slug}/`);
  expect(r?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: `Operador ${PALABRA} 1` })).toBeVisible();
  await expect(page.getByText("Petro Servicios E2E").first()).toBeVisible();
  await expect(page.getByText("U$S 2.800 a 3.400").first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Qué buscamos" })).toBeVisible();
  // Postularse (T62): «Postularme» es el enlace a #postular y la tarjeta pide completar el formulario.
  await expect(page.getByRole("link", { name: "Postularme" }).first()).toHaveAttribute("href", "#postular");
  await expect(page.getByText("Completá el formulario de postulación.")).toBeVisible();

  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/empleo/ofertas/${slug}/$`));
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent()) ?? "{}");
  expect(ld["@type"]).toBe("JobPosting");
  expect(ld.title).toBe(`Operador ${PALABRA} 1`);
  expect(ld.baseSalary.currency).toBe("USD");
  expect(ld.hiringOrganization.name).toBe("Petro Servicios E2E");

  const html = await page.content();
  expect(html).not.toContain(EMAIL_CONTACTO);
  expect(html).not.toContain(TELEFONO);
});

test("ficha confidencial: sin el nombre de la empresa", async ({ page }) => {
  await page.goto(`/empleo/ofertas/${slugDe(confidencial)}/`);
  await expect(page.getByText("Empresa confidencial").first()).toBeVisible();
  const html = await page.content();
  expect(html).not.toContain("Petro Servicios E2E");
  expect(html).not.toContain(EMAIL_CONTACTO);
});

test("URLs: slug viejo y sin barra redirigen (308); inexistente, pausado o inválido dan 404", async ({ request }) => {
  const id = ids[1]!;
  const slug = slugDe(id);
  const viejo = await request.get(`/empleo/ofertas/titulo-anterior-${id}/`, { maxRedirects: 0 });
  expect(viejo.status()).toBe(308);
  expect(viejo.headers()["location"]).toMatch(new RegExp(`/empleo/ofertas/${slug}/$`));

  const sinBarra = await request.get(`/empleo/ofertas/${slug}`, { maxRedirects: 0 });
  expect(sinBarra.status()).toBe(308);
  expect(sinBarra.headers()["location"]).toMatch(new RegExp(`/empleo/ofertas/${slug}/$`));

  const listado = await request.get(`/empleos`, { maxRedirects: 0 });
  expect([301, 308]).toContain(listado.status());
  expect(listado.headers()["location"]).toMatch(/\/empleo\/ofertas\/$/);

  expect((await request.get(`/empleo/ofertas/no-existe-999999999/`)).status()).toBe(404);
  expect((await request.get(`/empleo/ofertas/sin-id/`)).status()).toBe(404);

  // Pausado: deja de ser público. Desde la app, pausar invalida la caché (updateTag); acá se pausa
  // por SQL, así que se usa un aviso aparte que nadie pidió todavía (ni el prefetch del listado).
  expect((await request.get(`/empleo/ofertas/${slugDe(pausado)}/`)).status()).toBe(404);
});

test.describe("vistas", () => {
  test.use({ userAgent: UA_NAVEGADOR });

  test("una visita cuenta una vez (cookie) y no se registra en avisos no públicos", async ({ page, request }) => {
    const id = ids[3]!;
    const contar = () => Number(sql(`select count(*) from public.aviso_vista where aviso_id = ${id}`));
    expect(contar()).toBe(0);
    const esVista = (r: { url(): string; request(): { method(): string } }) =>
      r.url().endsWith(`/api/v1/avisos/${id}/vista`) && r.request().method() === "POST";
    const primera = page.waitForResponse(esVista);
    await page.goto(`/empleo/ofertas/${slugDe(id)}/`);
    expect((await primera).status()).toBe(204);
    expect(contar()).toBe(1);
    // Recargar vuelve a avisar, pero la cookie de la visita la descarta en el servidor. Se espera la
    // respuesta del POST (no «networkidle»: la ficha precarga enlaces y la red no queda quieta).
    const segunda = page.waitForResponse(esVista);
    await page.reload();
    await segunda;
    expect(contar()).toBe(1);

    // Otro origen: rechazado. Bot: no cuenta.
    const ajeno = await request.post(`/api/v1/avisos/${id}/vista`, { headers: { origin: "https://otro.example" } });
    expect(ajeno.status()).toBe(403);
    const base = new URL(page.url()).origin;
    const bot = await request.post(`/api/v1/avisos/${id}/vista`, { headers: { origin: base, "user-agent": "Googlebot/2.1" } });
    expect(bot.status()).toBe(204);
    expect(contar()).toBe(1);

    // Aviso pausado: no se registra.
    await request.post(`/api/v1/avisos/${pausado}/vista`, { headers: { origin: base, "user-agent": UA_NAVEGADOR } });
    expect(Number(sql(`select count(*) from public.aviso_vista where aviso_id = ${pausado}`))).toBe(0);
  });
});
