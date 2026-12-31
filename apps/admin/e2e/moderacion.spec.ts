import { expect, test, type Page } from "@playwright/test";
import { crearUsuario, darRol, ingresar, prepararFactor, reiniciarLimites, sql, type Usuario } from "./apoyo";

/*
 * Publicaciones y Reportes (T76) contra Supabase local: acceso, pausar desde un reporte y desde el
 * listado con motivo obligatorio, reactivar, eliminar, descartar y auditoría, en escritorio y a 390 px.
 * El sitio público (puerto 3000) sigue levantado: se comprueba que el aviso desaparece enseguida.
 */

test.describe.configure({ mode: "serial" });

const SITIO = process.env.WEB_URL ?? "http://localhost:3000";
// Solo letras: la búsqueda del sitio trata los números aparte.
const LETRAS = "abcdefghijklmnopqrstuvwxyz";
const SUFIJO = "zm" + Array.from({ length: 8 }, () => LETRAS[Math.floor(Math.random() * 26)]).join("");
const EMAIL_DENUNCIANTE = `lucia-${SUFIJO}@ejemplo.com`;
const MOTIVO = "Pide dinero por adelantado.";

let superadmin: Usuario;
let moderador: Usuario;
let anunciante: Usuario;

interface Aviso {
  id: number;
  titulo: string;
  codigo: string;
  slug: string;
}

function crearAviso(nombre: string): Aviso {
  const titulo = `${nombre} ${SUFIJO}`;
  const id = Number(
    sql(`
      with nuevo as (
        insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                                  nombre_anunciante, contacto_email, atributos)
        select '${anunciante.id}', s.id,
               (select c.id from public.categoria c where c.seccion_id = s.id order by c.orden limit 1),
               '${titulo}', '<p>Sumate al equipo de mantenimiento en la cuenca, con base en Añelo.</p>',
               (select l.id from public.localidad l where l.slug = 'anelo' limit 1),
               'Mantenimiento E2E', 'rrhh-${SUFIJO}@empresa.e2e.vacamuerta.test',
               '{"experiencia":"senior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia"],"tareas":["Mantener equipos"]}'::jsonb
        from public.seccion s where s.slug = 'empleos'
        returning id
      )
      select id from nuevo`),
  );
  sql(`update public.aviso set estado = 'activa' where id = ${id}`);
  const [codigo = "", slug = ""] = sql(`select codigo || '|' || slug from public.aviso where id = ${id}`).split("|");
  return { id, titulo, codigo, slug };
}

const denunciar = (a: Aviso, descripcion: string, email = "") =>
  sql(`select codigo from public.reporte_aviso_crear(${a.id}, 'pide_dinero', '${descripcion}', '${email}')`);
const estado = (a: Aviso) => sql(`select estado || '|' || coalesce(pausada_por, '') || '|' || coalesce(moderacion_motivo, '') from public.aviso where id = ${a.id}`);

/** ¿El sitio muestra el aviso? (la ficha y la búsqueda, con la caché puesta) */
async function enElSitio(page: Page, a: Aviso): Promise<{ ficha: boolean; listado: boolean }> {
  const ficha = await page.request.get(`${SITIO}/empleo/ofertas/${a.slug}/`);
  const listado = await page.request.get(`${SITIO}/empleo/ofertas/?q=${encodeURIComponent(a.titulo)}`);
  return { ficha: ficha.ok() && (await ficha.text()).includes(`#${a.codigo}`), listado: (await listado.text()).includes(`${a.slug}/`) };
}

test.beforeAll(async () => {
  [superadmin, moderador, anunciante] = await Promise.all([crearUsuario("bo-mod"), crearUsuario("bo-mod-sin"), crearUsuario("bo-mod-anunciante")]);
  darRol(superadmin, "superadmin");
  darRol(moderador, "moderador");
  await prepararFactor(superadmin);
});

test.beforeEach(() => reiniciarLimites());

test("sin sesión o con otro rol no se ven", async ({ page }) => {
  for (const ruta of ["/bo/publicaciones", "/bo/reportes"]) {
    await page.goto(ruta);
    await expect(page).toHaveURL(/\/bo\/ingresar/);
  }
  await ingresar(page, moderador, /\/acceso-denegado/);
  await page.goto("/bo/reportes");
  await expect(page).toHaveURL(/\/acceso-denegado/);
});

for (const [dispositivo, viewport] of [
  ["escritorio", { width: 1440, height: 900 }],
  ["celular", { width: 390, height: 844 }],
] as const) {
  test.describe(dispositivo, () => {
    test.use({ viewport });

    test("pausar desde un reporte: pide el motivo, sale del sitio y cierra los reportes", async ({ page }) => {
      const a = crearAviso(`Mecánico ${dispositivo}`);
      const r1 = denunciar(a, "Pide una seña antes de la entrevista.", EMAIL_DENUNCIANTE);
      const r2 = denunciar(a, "Me pidieron plata para el examen médico.");
      expect(await enElSitio(page, a)).toEqual({ ficha: true, listado: true });

      await ingresar(page, superadmin, /\/bo\/?$/);
      await page.goto(`/bo/reportes?q=${r1}`);
      await page.getByRole("button", { name: r1, exact: true }).click();
      const panel = page.getByRole("dialog", { name: `Reporte ${r1}` });
      await expect(panel).toBeInViewport();
      await expect(panel.getByText(EMAIL_DENUNCIANTE)).toBeVisible();
      await expect(panel.getByText("Pide una seña antes de la entrevista.")).toBeVisible();

      await panel.getByRole("button", { name: "Pausar aviso" }).click();
      await panel.getByRole("button", { name: "Sí, pausar" }).click();
      await expect(panel.getByText("Escribí el motivo en al menos 5 caracteres.")).toBeVisible();
      expect(estado(a)).toBe("activa||");
      // El motivo lo lee el anunciante: la base no acepta el correo de quien denunció.
      const motivo = panel.getByRole("textbox", { name: /Motivo/ });
      await motivo.fill(`Lo denunció ${EMAIL_DENUNCIANTE}`);
      await panel.getByRole("button", { name: "Sí, pausar" }).click();
      await expect(panel.getByText(/sacá el email de quien denunció/)).toBeVisible();
      await motivo.fill(MOTIVO);
      await panel.getByRole("button", { name: "Sí, pausar" }).click();
      await expect(page.getByRole("status").filter({ hasText: `Pausaste #${a.codigo} por el reporte ${r1}.` })).toBeVisible();
      await expect(panel).toHaveCount(0);

      expect(estado(a)).toBe(`pausada|moderacion|${MOTIVO}`);
      expect(sql(`select string_agg(distinct estado, ',') from public.reporte_aviso where codigo in ('${r1}', '${r2}')`)).toBe("pausado");
      expect(await enElSitio(page, a)).toEqual({ ficha: false, listado: false });
      const auditado = sql(`select actor_id || '|' || meta::text from public.auditoria where accion = 'aviso_pausar' and entidad_id = '${a.id}'`);
      expect(auditado).toContain(superadmin.id);
      expect(auditado).toContain(MOTIVO);
      expect(auditado).not.toContain(EMAIL_DENUNCIANTE);
    });

    test("listado: buscar por código, pausar, reactivar y eliminar con motivo", async ({ page }) => {
      const a = crearAviso(`Electricista ${dispositivo}`);
      await ingresar(page, superadmin, /\/bo\/?$/);
      await page.goto("/bo/publicaciones");
      await page.getByRole("searchbox", { name: "Buscar" }).fill(a.codigo);
      await page.getByRole("searchbox", { name: "Buscar" }).press("Enter");
      const fila = page.getByRole("row", { name: new RegExp(a.titulo) });
      await expect(page.getByText("1 aviso con estos filtros")).toBeVisible();

      const moderar = async (boton: string, confirmar: string, aviso: string) => {
        await fila.getByRole("button", { name: boton, exact: true }).click();
        await fila.getByRole("textbox", { name: /Motivo/ }).fill(MOTIVO);
        await fila.getByRole("button", { name: confirmar }).click();
        await expect(page.getByRole("status").filter({ hasText: aviso })).toBeVisible();
      };
      await moderar("Pausar", "Sí, pausar", `Pausaste «${a.titulo}».`);
      await expect(fila.getByText("Por moderación")).toBeVisible();
      expect(await enElSitio(page, a)).toEqual({ ficha: false, listado: false });

      await moderar("Reactivar", "Sí, reactivar", `Reactivaste «${a.titulo}». Ya se ve de nuevo.`);
      expect(estado(a)).toBe("activa||");
      expect(await enElSitio(page, a)).toEqual({ ficha: true, listado: true });

      await moderar("Eliminar", "Sí, eliminar", `Eliminaste «${a.titulo}».`);
      expect(estado(a)).toMatch(/^eliminada\|/);
      expect(await enElSitio(page, a)).toEqual({ ficha: false, listado: false });

      // Borrado lógico: sigue en el listado, con su historial y sin más acciones.
      await fila.getByRole("button", { name: a.titulo }).click();
      const panel = page.getByRole("dialog", { name: a.titulo });
      await expect(panel).toBeInViewport();
      await expect(panel.getByText(/Eliminado por moderación el .* Motivo: Pide dinero por adelantado\./)).toBeVisible();
      await expect(panel.getByRole("button", { name: "Pausar" })).toHaveCount(0);
      expect(sql(`select string_agg(accion, ',' order by id) from public.auditoria where entidad = 'aviso' and entidad_id = '${a.id}' and accion like 'aviso_%'`)).toContain(
        "aviso_pausar,aviso_reactivar,aviso_eliminar",
      );
    });
  });
}

test("descartar un reporte deja el aviso publicado, y el menú cuenta los que esperan", async ({ page }) => {
  const a = crearAviso("Chofer");
  const r = denunciar(a, "No me contestan los mensajes.");
  await ingresar(page, superadmin, /\/bo\/?$/);
  const abiertos = Number(sql("select count(*) from public.reporte_aviso where estado = 'abierto'"));
  await page.goto(`/bo/reportes?estado=abierto&q=${a.codigo}`);
  const menu = page.getByRole("complementary", { name: "Menú del BackOffice" });
  await expect(menu.getByRole("link", { name: /Reportes/ })).toContainText(String(abiertos));

  await page.getByRole("button", { name: r, exact: true }).click();
  await expect(page.getByRole("link", { name: "Ver aviso" })).toHaveAttribute("href", `/bo/publicaciones?q=${a.codigo}&ver=1`);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: r, exact: true })).toBeFocused();

  await page.getByRole("row", { name: new RegExp(r) }).getByRole("button", { name: "Descartar" }).click();
  await expect(page.getByRole("status").filter({ hasText: `Descartaste el reporte ${r}. El aviso sigue publicado.` })).toBeVisible();
  expect(sql(`select estado from public.reporte_aviso where codigo = '${r}'`)).toBe("descartado");
  expect(estado(a)).toBe("activa||");
  expect(await enElSitio(page, a)).toEqual({ ficha: true, listado: true });

  await page.goto(`/bo/publicaciones?q=${a.codigo}&ver=1`);
  await expect(page.getByRole("dialog", { name: a.titulo })).toBeVisible();
});
