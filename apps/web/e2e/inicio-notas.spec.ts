import { expect, test } from "@playwright/test";
import { crearUsuario, sql, type Usuario } from "./apoyo";

/*
 * Home real y notas públicas (Fase 4, PR C), sin sesión, contra Supabase local.
 *
 * Las notas y los avisos se crean por SQL antes de la primera visita a la Home de la corrida: la
 * Home lee conteos, últimos Empleos y notas con caché de datos (120 s y 300 s), así que este
 * archivo corre primero (orden alfabético, un solo worker) para que la Home de la prueba ya los vea.
 * Por lo mismo, el CI espera al servidor con /api/v1/salud y no con «/» (ver ci.yml).
 * El estado «sin notas» de la Home (bloque oculto) lo cubre la verificación de componentes
 * (caso inicio-sin-notas): dentro de una misma corrida la caché no permite ver los dos estados.
 */

test.describe.configure({ mode: "serial" });

const LETRAS = "abcdefghijklmnopqrstuvwxyz";
const PALABRA = "zn" + Array.from({ length: 8 }, () => LETRAS[Math.floor(Math.random() * 26)]).join("");

let anunciante: Usuario;
const avisos: number[] = [];
let destacada = 0;
let vivienda = 0;
let borrador = 0;
let futura = 0;

function publicarAviso(titulo: string): number {
  const atributos = JSON.stringify({
    experiencia: "senior",
    jornada: "completa",
    presencialidad: "presencial",
    requisitos: ["Experiencia en yacimiento"],
    tareas: ["Controlar los procedimientos en locación"],
    beneficios: ["Alojamiento"],
  });
  const id = Number(
    // En CTE: un INSERT … RETURNING suelto hace que psql imprima también «INSERT 0 1».
    sql(`
      with nuevo as (
      insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                                nombre_anunciante, contacto_email, contacto_telefono, precio_moneda,
                                precio_desde, precio_hasta, atributos)
      select '${anunciante.id}', s.id,
             (select c.id from public.categoria c where c.seccion_id = s.id order by c.orden limit 1),
             '${titulo}', '<p>Sumate al equipo de ${titulo} en la cuenca, con base en Añelo.</p>',
             (select l.id from public.localidad l where l.slug = 'anelo'),
             'Petro Servicios E2E', 'rrhh-${PALABRA}@empresa.e2e.vacamuerta.test', '+54 299 555 0199', 'USD',
             2800, 3400, '${atributos}'::jsonb
      from public.seccion s where s.slug = 'empleos'
      returning id)
      select id from nuevo`),
  );
  sql(`update public.aviso set estado = 'activa' where id = ${id}`);
  return id;
}

/** Inserta una nota como lo hará el BackOffice (clave de servicio: acá, el dueño de la base). */
function nota(o: {
  slug: string;
  titulo: string;
  seccion: string;
  estado?: "publicada" | "borrador";
  cuerpo?: string;
  destacada?: boolean;
  publicada?: string;
  fuenteUrl?: string | null;
}): number {
  const cuerpo = (o.cuerpo ?? "<p>Texto de la nota.</p>").replace(/'/g, "''");
  return Number(
    sql(`
      with nueva as (
      insert into public.nota (slug, estado, titulo, bajada, cuerpo_html, seccion_id, localidad_id,
                               fuente_nombre, fuente_url, destacada, orden_home, publicada_en)
      select '${o.slug}', '${o.estado ?? "publicada"}', '${o.titulo}', 'Bajada de ${o.titulo}.', '${cuerpo}', s.id,
             (select l.id from public.localidad l where l.slug = 'anelo'),
             'Redacción E2E', ${o.fuenteUrl ? `'${o.fuenteUrl}'` : "null"},
             ${o.destacada ? "true, 1" : "false, null"}, ${o.publicada ?? "now() - interval '1 hour'"}
      from public.seccion s where s.slug = '${o.seccion}'
      returning id)
      select id from nueva`),
  );
}

test.beforeAll(async () => {
  anunciante = await crearUsuario("inicio");
  for (let i = 1; i <= 5; i++) avisos.push(publicarAviso(`Operador ${PALABRA} ${i}`));
  destacada = nota({
    slug: `guia-${PALABRA}`,
    titulo: `Guía ${PALABRA} para trabajar en locación`,
    seccion: "empleos",
    destacada: true,
    fuenteUrl: "https://www.example.com/guia",
    // El texto «<script>» llega escapado (la base no admite etiquetas fuera de la lista blanca).
    cuerpo: "<p>Primer párrafo &lt;script&gt;window.__xss = 1&lt;/script&gt;</p><h2>Lo primero</h2><ul><li>Diagrama</li></ul>",
  });
  vivienda = nota({ slug: `alquiler-${PALABRA}`, titulo: `Alquiler ${PALABRA} en Añelo`, seccion: "inmuebles" });
  borrador = nota({ slug: `borrador-${PALABRA}`, titulo: `Borrador ${PALABRA}`, seccion: "empleos", estado: "borrador" });
  futura = nota({
    slug: `futura-${PALABRA}`,
    titulo: `Futura ${PALABRA}`,
    seccion: "empleos",
    publicada: "now() + interval '2 days'",
  });
});

test("Home: conteo real, últimos Empleos, notas y buscador hacia el listado", async ({ page }) => {
  const activos = Number(
    sql(`select count(*) from public.aviso_publico a join public.seccion s on s.id = a.seccion_id where s.slug = 'empleos'`),
  );
  await page.goto("/");
  await expect(page.getByText(`${activos.toLocaleString("es-AR")} ${activos === 1 ? "aviso activo" : "avisos activos"}`).first()).toBeVisible();

  // Últimos Empleos: los 4 más recientes, enlazados a su ficha.
  const empleos = page.locator("section#empleos");
  await expect(empleos.getByRole("heading", { name: "Oportunidades laborales destacadas" })).toBeVisible();
  await expect(empleos.getByText("Puestos publicados esta semana en la cuenca.")).toBeVisible();
  for (const i of [5, 4, 3, 2]) await expect(empleos.getByText(`Operador ${PALABRA} ${i}`, { exact: true })).toBeVisible();
  await expect(empleos.getByText(`Operador ${PALABRA} 1`, { exact: true })).toHaveCount(0);
  // Sin contacto del anunciante en la Home (DA-25).
  await expect(page.getByText(`rrhh-${PALABRA}`)).toHaveCount(0);

  // Notas: la destacada en el carrusel y las publicadas en la grilla; ni borradores ni futuras.
  const notas = page.locator("section#notas");
  await expect(notas.getByRole("heading", { name: "Notas para la cuenca" })).toBeVisible();
  await expect(notas.getByRole("region", { name: "Notas destacadas" }).getByText(`Guía ${PALABRA} para trabajar en locación`).first()).toBeVisible();
  await expect(notas.getByText(`Alquiler ${PALABRA} en Añelo`).first()).toBeVisible();
  await expect(page.getByText(`Borrador ${PALABRA}`)).toHaveCount(0);
  await expect(page.getByText(`Futura ${PALABRA}`)).toHaveCount(0);

  // El buscador lleva al listado de Empleos con ?q=.
  await page.locator("#buscador-inicio input[name='q']").fill(PALABRA);
  await page.locator("#buscador-inicio").evaluate((f: HTMLFormElement) => f.requestSubmit());
  await expect(page).toHaveURL(new RegExp(`/empleo/ofertas/\\?q=${PALABRA}`));
  await expect(page.getByRole("heading", { name: /5 empleos en Vaca Muerta/ })).toBeVisible();
});

test("notas: listado, filtro por sección en la URL, ficha saneada y Article", async ({ page }) => {
  await page.goto("/notas/");
  await expect(page.getByText(`Guía ${PALABRA} para trabajar en locación`).first()).toBeVisible();
  await expect(page.getByText(`Alquiler ${PALABRA} en Añelo`).first()).toBeVisible();
  await expect(page.getByText(`Borrador ${PALABRA}`)).toHaveCount(0);
  await expect(page.getByText(`Futura ${PALABRA}`)).toHaveCount(0);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/notas\/$/);

  // Filtro por sección: vive en la URL (compartible) y no se indexa.
  await page.getByRole("navigation", { name: "Filtrar por sección" }).getByRole("link", { name: "Inmuebles" }).click();
  await expect(page).toHaveURL(/\/notas\/\?seccion=inmuebles$/);
  await expect(page.getByText(`Alquiler ${PALABRA} en Añelo`).first()).toBeVisible();
  await expect(page.getByText(`Guía ${PALABRA} para trabajar en locación`)).toHaveCount(0);
  // Los metadatos se miran en una carga completa de la URL compartida.
  await page.reload();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);

  // Ficha: cuerpo saneado (h2 de intertítulo, el «<script>» como texto), fuente y JSON-LD Article.
  const slug = sql(`select slug from public.nota where id = ${destacada}`);
  await page.goto(`/notas/${slug}-${destacada}/`);
  await expect(page.getByRole("heading", { level: 1, name: `Guía ${PALABRA} para trabajar en locación` })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Lo primero" })).toBeVisible();
  await expect(page.getByText("<script>window.__xss = 1</script>", { exact: false })).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __xss?: number }).__xss)).toBeUndefined();
  const fuente = page.locator('a[href="https://www.example.com/guia"]').first();
  await expect(fuente).toHaveAttribute("rel", /noopener/);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/notas/${slug}-${destacada}/$`));
  const ld = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "{}");
  expect(ld["@type"]).toBe("Article");
  expect(ld.headline).toBe(`Guía ${PALABRA} para trabajar en locación`);
  expect(ld.isBasedOn).toBe("https://www.example.com/guia");
});

test("notas: 308 a la URL canónica y 404 para borradores, futuras e inexistentes", async ({ request }) => {
  const slug = sql(`select slug from public.nota where id = ${vivienda}`);
  const canonica = `/notas/${slug}-${vivienda}/`;
  for (const vieja of [`/notas/otro-titulo-${vivienda}/`, `/notas/${slug}-${vivienda}`]) {
    const r = await request.get(vieja, { maxRedirects: 0 });
    expect(r.status(), vieja).toBe(308);
    expect(new URL(r.headers()["location"]!, "http://x").pathname).toBe(canonica);
  }
  expect((await request.get(canonica)).status()).toBe(200);

  for (const id of [borrador, futura]) {
    const s = sql(`select slug from public.nota where id = ${id}`);
    expect((await request.get(`/notas/${s}-${id}/`)).status(), s).toBe(404);
  }
  expect((await request.get(`/notas/no-existe-999999999/`)).status()).toBe(404);
});
