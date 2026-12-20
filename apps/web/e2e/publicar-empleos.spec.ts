import { expect, test, type Page } from "@playwright/test";
import { msg, msgCon } from "@vm/validacion";
import {
  completar,
  continuarARevisar,
  continuarATipo,
  crearUsuario,
  empezar,
  hastaRevisar,
  ingresar,
  patchComo,
  publicarDesdeRevisar,
  sql,
  tokenDe,
} from "./apoyo";

/*
 * Publicación de Empleos de punta a punta (Fase 3, PR B), con la sesión real del usuario
 * contra Supabase local: crear → completar → revisar → publicar → Mis avisos → pausar →
 * reactivar → eliminar, y los casos de error (límite diario, duplicado, remoto sin localidad,
 * redirección con canales, XSS en el editor e IDOR).
 */

/** Botón visible (Mis avisos repite acciones en vistas que se ocultan por CSS). */
const boton = (page: Page, nombre: string) =>
  page
    .getByRole("button", { name: nombre, exact: true })
    .filter({ visible: true });

test.describe.configure({ mode: "serial" });

test("flujo completo: crear, completar, revisar, publicar, pausar, reactivar y eliminar", async ({
  page,
}) => {
  const u = await crearUsuario("flujo");
  await ingresar(page, u);

  const id = await empezar(page);
  // Recargar el paso no duplica el borrador.
  await page.reload();
  expect(
    sql(`select count(*) from public.aviso where anunciante_id = '${u.id}'`),
  ).toBe("1");

  await completar(page, { titulo: "Supervisor de seguridad e higiene" });
  await continuarATipo(page);
  // El borrador quedó guardado al avanzar.
  expect(sql(`select titulo from public.aviso where id = ${id}`)).toBe(
    "Supervisor de seguridad e higiene",
  );
  await continuarARevisar(page);
  await expect(
    page.getByText("Supervisor de seguridad e higiene").first(),
  ).toBeVisible();
  await publicarDesdeRevisar(page);
  await page.waitForURL(`**/cuenta/publicar/${id}/publicado`);
  await expect(
    page.getByRole("heading", { name: "¡Tu aviso ya está publicado!" }),
  ).toBeVisible();
  expect(sql(`select estado from public.aviso where id = ${id}`)).toBe(
    "activa",
  );

  await page
    .getByRole("link", { name: "Ir a Mis avisos" })
    .filter({ visible: true })
    .first()
    .click();
  await page.waitForURL("**/cuenta/avisos**");
  await boton(page, "Pausar").first().click();
  await expect(boton(page, "Reactivar").first()).toBeVisible();
  await expect
    .poll(() =>
      sql(
        `select estado || '/' || pausada_por from public.aviso where id = ${id}`,
      ),
    )
    .toBe("pausada/anunciante");

  await boton(page, "Reactivar").first().click();
  await expect(boton(page, "Pausar").first()).toBeVisible();
  await expect
    .poll(() => sql(`select estado from public.aviso where id = ${id}`))
    .toBe("activa");

  await boton(page, "Eliminar").first().click();
  await boton(page, "Sí, eliminar").first().click();
  await expect
    .poll(() => sql(`select estado from public.aviso where id = ${id}`))
    .toBe("eliminada");
});

test("remoto: se publica sin localidad; sin localidad o sin «Qué buscamos» muestra el error en el campo", async ({
  page,
}) => {
  const u = await crearUsuario("remoto");
  await ingresar(page, u);

  await empezar(page);
  await completar(page, {
    titulo: "Analista de datos de producción",
    sinLocalidad: true,
  });
  // «Qué buscamos» vacío: obligatorio, con el error en el campo.
  await page.locator('textarea[name="requisitos"]').fill("");
  await page
    .getByRole("button", { name: "Continuar: tipo de aviso" })
    .filter({ visible: true })
    .first()
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "faltan datos" }),
  ).toBeVisible();
  await expect(page.locator('select[name="localidadId"]')).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await expect(page.getByText(msg("avisoLocalidad")).first()).toBeVisible();
  const requisitos = page.locator('textarea[name="requisitos"]');
  await expect(requisitos).toHaveAttribute("aria-invalid", "true");
  await expect(
    page.locator(`[id="${(await requisitos.getAttribute("aria-describedby"))!.split(" ")[0]}"]`),
  ).toHaveText(msg("avisoRequisitos"));
  await requisitos.fill("Experiencia en análisis de datos");

  // Con «Remoto» la localidad no se pide.
  await page.getByRole("radio", { name: "Remoto", exact: true }).click();
  await expect(page.locator('select[name="localidadId"]')).toBeDisabled();
  await continuarATipo(page);
  await continuarARevisar(page);
  await publicarDesdeRevisar(page);
  await expect(
    page.getByRole("heading", { name: "¡Tu aviso ya está publicado!" }),
  ).toBeVisible();
});

test("redirección a la web: aunque se fuercen canales en el formulario, se guardan apagados", async ({
  page,
}) => {
  const u = await crearUsuario("web");
  await ingresar(page, u);

  const id = await empezar(page);
  await completar(page, {
    titulo: "Técnico de mantenimiento eléctrico",
    web: "https://empresa.com.ar/empleos",
  });
  // Las preguntas y el CV no se ofrecen con redirección.
  await expect(page.getByText("Pedir CV")).toHaveCount(0);
  // Un cliente manipulado intenta mandar canales igual.
  await page.evaluate(() => {
    const f = document.getElementById("form-empleo") as HTMLFormElement;
    for (const [n, v] of [
      ["recibirEmail", "on"],
      ["recibirWhatsapp", "on"],
      ["pedirCv", "on"],
      ["preguntas", "¿Inyectada?"],
    ]) {
      const i = document.createElement("input");
      i.type = "hidden";
      i.name = n!;
      i.value = v!;
      f.appendChild(i);
    }
  });
  await continuarATipo(page);
  expect(
    sql(
      `select redireccion_url || '|' || recibir_email || '|' || recibir_whatsapp || '|' || pedir_cv || '|' ||
       (select count(*) from public.aviso_pregunta p where p.aviso_id = a.id) from public.aviso a where id = ${id}`,
    ),
  ).toBe("https://empresa.com.ar/empleos|false|false|false|0");
  await continuarARevisar(page);
  await publicarDesdeRevisar(page);
  await expect(
    page.getByRole("heading", { name: "¡Tu aviso ya está publicado!" }),
  ).toBeVisible();
});

test("XSS en el editor: lo pegado y lo forzado se sanea en el servidor", async ({
  page,
}) => {
  const u = await crearUsuario("xss");
  await ingresar(page, u);
  const dialogos: string[] = [];
  page.on("dialog", (d) => {
    dialogos.push(d.message());
    void d.dismiss();
  });

  const id = await empezar(page);
  await completar(page, { titulo: "Operador de planta de tratamiento" });
  // Pegar HTML malicioso en el editor.
  await page.locator(".ProseMirror").click();
  await page.evaluate(() => {
    const dt = new DataTransfer();
    dt.setData(
      "text/html",
      `<p>Pegado</p><img src=x onerror="alert('xss-pegado')"><script>alert('xss')</script>`,
    );
    dt.setData("text/plain", "Pegado");
    document.querySelector(".ProseMirror")!.dispatchEvent(
      new ClipboardEvent("paste", {
        clipboardData: dt,
        bubbles: true,
        cancelable: true,
      }),
    );
  });
  // Y además, un cliente manipulado que se saltea el editor y manda HTML crudo.
  await page.evaluate(() => {
    const f = document.getElementById("form-empleo") as HTMLFormElement;
    f.addEventListener(
      "formdata",
      (e) =>
        e.formData.set(
          "descripcionHtml",
          `<p>Buscamos operador de planta con experiencia en tratamiento de efluentes industriales.</p>` +
            `<img src=x onerror="alert('xss-forzado')"><a href="javascript:alert(1)">clic</a><p style="color:red" onclick="alert(2)">Hola</p><script>alert(3)</script>`,
        ),
      { once: true },
    );
  });
  await continuarATipo(page);
  const guardado = sql(
    `select descripcion_html from public.aviso where id = ${id}`,
  );
  expect(guardado).not.toMatch(/<script|<img|<a\b|on\w+=|style=|javascript:/i);
  expect(guardado).toContain("<p>Hola</p>");

  await continuarARevisar(page);
  await expect(
    page.locator(".vm-desc img, .vm-desc script, .vm-desc a"),
  ).toHaveCount(0);
  expect(dialogos).toEqual([]);
});

test("límite diario: el sexto Simple del día se rechaza con el mensaje aprobado", async ({
  page,
}) => {
  const u = await crearUsuario("limite");
  // Cinco publicados hoy (uno eliminado también cuenta). Se siembran sin disparadores: es solo preparación.
  sql(`
    set session_replication_role = replica;
    insert into public.aviso (anunciante_id, seccion_id, estado, titulo, publicado_en, eliminado_en, tipo_snapshot)
    select '${u.id}', (select id from public.seccion where slug = 'empleos'),
           case when g = 1 then 'eliminada' else 'activa' end::public.aviso_estado,
           'Semilla ' || g, now(), case when g = 1 then now() end, '{"precio_ars": 0}'::jsonb
    from generate_series(1, 5) g;`);
  await ingresar(page, u);
  const id = await hastaRevisar(page, {
    titulo: "Soldador calificado para cañerías",
  });
  await publicarDesdeRevisar(page);
  await expect(
    page.getByRole("alert").filter({ hasText: msg("avisoLimiteDiario") }),
  ).toBeVisible();
  expect(sql(`select estado from public.aviso where id = ${id}`)).toBe(
    "borrador",
  );
});

test("duplicado: el mismo aviso activo no se publica dos veces", async ({
  page,
}) => {
  const u = await crearUsuario("duplicado");
  await ingresar(page, u);
  await hastaRevisar(page, {
    titulo: "Chofer de camión con carnet profesional",
  });
  await publicarDesdeRevisar(page);
  await expect(
    page.getByRole("heading", { name: "¡Tu aviso ya está publicado!" }),
  ).toBeVisible();

  const id = await hastaRevisar(page, {
    titulo: "Chofer de camión con carnet profesional",
  });
  await publicarDesdeRevisar(page);
  await expect(
    page.getByRole("alert").filter({ hasText: msg("avisoDuplicado") }),
  ).toBeVisible();
  expect(sql(`select estado from public.aviso where id = ${id}`)).toBe(
    "borrador",
  );
});

test("IDOR: otra cuenta no ve, no edita ni cambia el estado de un aviso ajeno", async ({
  page,
  browser,
}) => {
  const duena = await crearUsuario("duena");
  const intrusa = await crearUsuario("intrusa");
  await ingresar(page, duena);
  const id = await hastaRevisar(page, { titulo: "Ayudante de perforación" });

  const ctx = await browser.newContext();
  const otra = await ctx.newPage();
  await ingresar(otra, intrusa);
  for (const sufijo of ["", "/tipo", "/revisar", "/publicado"]) {
    const r = await otra.goto(`/cuenta/publicar/${id}${sufijo}`);
    expect(r?.status(), `/cuenta/publicar/${id}${sufijo}`).toBe(404);
  }
  await otra.goto("/cuenta/avisos");
  await expect(otra.getByText("Ayudante de perforación")).toHaveCount(0);
  await ctx.close();

  // Directo contra la API de la base con la sesión de la intrusa: la RLS no deja tocar nada.
  const token = await tokenDe(intrusa);
  expect(
    await patchComo(token, `aviso?id=eq.${id}`, { titulo: "Hackeado" }),
  ).toEqual([]);
  expect(
    await patchComo(token, `aviso?id=eq.${id}`, { estado: "eliminada" }),
  ).toEqual([]);
  expect(
    sql(`select titulo || '|' || estado from public.aviso where id = ${id}`),
  ).toBe("Ayudante de perforación|borrador");
});

test("T109: el Simple vence a los días configurados y se renueva gratis 7 días antes", async ({
  page,
}) => {
  const u = await crearUsuario("renovar");
  await ingresar(page, u);
  const titulo = "Operador de grúa con carnet";
  const id = await hastaRevisar(page, { titulo });
  // Ninguna pantalla dice «no vence»: el Simple dura lo de BackOffice › Configuración.
  const dias = Number(
    sql(`select simple_duracion_dias from public.configuracion`),
  );
  await expect(
    page.getByText(msgCon("simpleRevisarCuando", { n: dias })).first(),
  ).toBeVisible();
  await publicarDesdeRevisar(page);
  await page.waitForURL(`**/cuenta/publicar/${id}/publicado`);
  await expect(
    page.getByText(msgCon("simplePublicado", { n: dias })).first(),
  ).toBeVisible();
  // La base fijó el vencimiento desde la publicación.
  expect(
    sql(
      `select (vence_en = publicado_en + make_interval(days => ${dias}))::text from public.aviso where id = ${id}`,
    ),
  ).toBe("true");

  // Lejos del vencimiento no hay «Renovar».
  await page.goto("/cuenta/avisos");
  await expect(boton(page, "Pausar").first()).toBeVisible();
  await expect(boton(page, msg("avisoRenovar"))).toHaveCount(0);

  // A 3 días de vencer (preparación sin disparadores) aparece «Renovar».
  sql(`
    set session_replication_role = replica;
    update public.aviso set vence_en = now() + interval '3 days' where id = ${id};`);
  await page.reload();
  await boton(page, msg("avisoRenovar")).first().click();
  await expect(
    page.getByText(new RegExp(`Renovaste «${titulo}»\\. Ahora vence el`)).first(),
  ).toBeVisible();
  // Los días vuelven a contar desde hoy y el botón desaparece.
  await expect
    .poll(() =>
      sql(
        `select (renovado_en is not null and vence_en = renovado_en + make_interval(days => ${dias}))::text from public.aviso where id = ${id}`,
      ),
    )
    .toBe("true");
  await expect(boton(page, msg("avisoRenovar"))).toHaveCount(0);

  // Pedirlo de nuevo directo a la API (sin pasar por la app) lo rechaza la base.
  const token = await tokenDe(u);
  const antes = sql(`select vence_en from public.aviso where id = ${id}`);
  expect(
    await patchComo(token, `aviso?id=eq.${id}`, {
      renovado_en: "2030-01-01T00:00:00Z",
    }),
  ).toEqual([]);
  expect(sql(`select vence_en from public.aviso where id = ${id}`)).toBe(
    antes,
  );
});

test("celular: el formulario se completa y se publica @celular", async ({
  page,
}) => {
  const u = await crearUsuario("celular");
  await ingresar(page, u);
  await hastaRevisar(page, { titulo: "Mecánico de equipos pesados" });
  await publicarDesdeRevisar(page);
  await expect(
    page.getByRole("heading", { name: "¡Tu aviso ya está publicado!" }),
  ).toBeVisible();
});
