import { expect, test, type Page } from "@playwright/test";
import { crearUsuario, sql, type Usuario } from "./apoyo";
import { msg } from "@vm/validacion";

/*
 * Postulación a un empleo con CV y preguntas (T62), de punta a punta contra Supabase local: el
 * formulario, la subida del CV al Storage privado, el contacto guardado, los emails encolados y que
 * nunca aparezca el correo o el teléfono del anunciante. reCAPTCHA corre con las claves de prueba de
 * Google (sin variables, fuera de producción).
 */

test.describe.configure({ mode: "serial" });

const LETRAS = "abcdefghijklmnopqrstuvwxyz";
const TEXTO_EXITO = msg("postularEnviadaTexto");
const PALABRA = "zp" + Array.from({ length: 8 }, () => LETRAS[Math.floor(Math.random() * 26)]).join("");
const EMAIL_ANUNCIANTE = `rrhh-${PALABRA}@empresa.e2e.vacamuerta.test`;
const TELEFONO_ANUNCIANTE = "+54 299 555 0188";
const URL_SUPABASE = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321";
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

const PDF = Buffer.from(`%PDF-1.7\n${" ".repeat(300)}\n%%EOF`);
const EJECUTABLE = Buffer.from(`MZ\x90\x00\x03\x00${" ".repeat(300)}`);

let anunciante: Usuario;
let avisoId = 0;
let slug = "";

function crearAviso(titulo: string, opciones: { pedirCv: boolean; preguntas: string[] }): number {
  const id = Number(
    sql(`
      with nuevo as (
        insert into public.aviso (anunciante_id, seccion_id, categoria_id, titulo, descripcion_html, localidad_id,
                                  nombre_anunciante, contacto_email, contacto_telefono, pedir_cv,
                                  precio_moneda, precio_desde, precio_hasta, atributos)
        select '${anunciante.id}', s.id,
               (select c.id from public.categoria c where c.seccion_id = s.id order by c.orden limit 1),
               '${titulo}', '<p>Sumate al equipo de ${titulo} en la cuenca.</p>',
               (select l.id from public.localidad l where l.slug = 'anelo' limit 1),
               'Petro Servicios E2E', '${EMAIL_ANUNCIANTE}', '${TELEFONO_ANUNCIANTE}', ${opciones.pedirCv},
               'USD', 2800, 3400, '{"experiencia":"senior","jornada":"completa","presencialidad":"presencial","requisitos":["Experiencia en yacimiento"],"tareas":["Operar la grúa en locación"]}'::jsonb
        from public.seccion s where s.slug = 'empleos'
        returning id
      )
      select id from nuevo`),
  );
  opciones.preguntas.forEach((t, i) =>
    sql(`insert into public.aviso_pregunta (aviso_id, orden, texto) values (${id}, ${i + 1}, '${t}')`),
  );
  sql(`update public.aviso set estado = 'activa' where id = ${id}`);
  return id;
}

test.beforeAll(async () => {
  anunciante = await crearUsuario("postula");
  avisoId = crearAviso(`Operador de grúa ${PALABRA}`, { pedirCv: true, preguntas: ["¿Tenés carnet profesional?", "¿Podés rotar 14x14?"] });
  slug = sql(`select slug from public.aviso where id = ${avisoId}`);
});

const contactos = (email: string) => Number(sql(`select count(*) from public.contacto where aviso_id = ${avisoId} and email = '${email}'`));
const objetosCv = () => Number(sql(`select count(*) from storage.objects where bucket_id = 'cv' and name like '${avisoId}/%'`));
const pendientesCv = () => Number(sql(`select count(*) from storage.objects where bucket_id = 'cv' and name like 'pendientes/%'`));

async function abrirFormulario(page: Page) {
  await page.goto(`/empleo/ofertas/${slug}/`);
  await expect(page.getByRole("heading", { level: 1, name: `Operador de grúa ${PALABRA}` })).toBeVisible();
  await expect(page.getByText("Completá el formulario de postulación.")).toBeVisible();
  // En el celular el de la cabecera puede no verse: se usa el primero visible.
  await page.getByRole("link", { name: "Postularme" }).filter({ visible: true }).first().click();
  await expect(page.getByRole("heading", { name: "Postulate a este empleo" })).toBeVisible();
}

async function completar(page: Page, email: string, archivo: { name: string; mimeType: string; buffer: Buffer } = { name: "mi-cv.pdf", mimeType: "application/pdf", buffer: PDF }) {
  await page.getByLabel(/Nombre y apellido/).fill("Lucía Gómez");
  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/^Teléfono/).fill("299 555 0101");
  await page.getByLabel(/^Mensaje/).fill("Hola, me interesa el puesto. <b>Gracias</b>");
  await page.locator('input[type="file"]').setInputFiles(archivo);
  await page.getByRole("group", { name: /Tenés carnet profesional/ }).getByLabel("Sí").check({ force: true });
  await page.getByRole("group", { name: /rotar 14x14/ }).getByLabel("No").check({ force: true });
}

test("la ficha y sus datos públicos no exponen el correo ni el teléfono del anunciante", async ({ page, request }) => {
  await abrirFormulario(page);
  const html = await page.content();
  expect(html).not.toContain(EMAIL_ANUNCIANTE);
  expect(html).not.toContain(TELEFONO_ANUNCIANTE);
  expect(html).not.toContain("contacto_email");
  // Las preguntas del anunciante se ven en el formulario, no su correo.
  await expect(page.getByRole("group", { name: /Tenés carnet profesional/ })).toBeVisible();

  // Ni por la API pública de la base (cliente anónimo): la vista y la tabla no devuelven contacto.
  const vista = await request.get(`${URL_SUPABASE}/rest/v1/aviso_publico?select=*&id=eq.${avisoId}`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
  expect(JSON.stringify(await vista.json())).not.toMatch(/contacto_email|contacto_telefono|rrhh-/);
  const tabla = await request.get(`${URL_SUPABASE}/rest/v1/aviso?select=contacto_email&id=eq.${avisoId}`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
  expect(await tabla.text()).not.toContain(EMAIL_ANUNCIANTE);
  // Y el anónimo no lee contactos ni el bucket de CV.
  const contacto = await request.get(`${URL_SUPABASE}/rest/v1/contacto?select=*`, { headers: { apikey: ANON, Authorization: `Bearer ${ANON}` } });
  expect([401, 403]).toContain(contacto.status());
  const objeto = await request.get(`${URL_SUPABASE}/storage/v1/object/public/cv/${avisoId}/x.pdf`);
  expect(objeto.ok()).toBe(false);
});

test("errores de validación: campos, preguntas y CV obligatorios, con foco y mensajes", async ({ page }) => {
  await abrirFormulario(page);
  await page.getByRole("button", { name: "Enviar postulación" }).click();
  await expect(page.getByText("Ingresá tu nombre y apellido.")).toBeVisible();
  await expect(page.getByText("Ingresá tu email.")).toBeVisible();
  await expect(page.getByText("Escribí tu teléfono, con código de área.")).toBeVisible();
  await expect(page.getByText("Adjuntá tu CV en PDF, DOC o DOCX.")).toBeVisible();
  await expect(page.getByText("Respondé Sí o No.")).toHaveCount(2);
  // El foco va al primer campo con error.
  await expect(page.getByLabel(/Nombre y apellido/)).toBeFocused();
  expect(contactos("nadie@ejemplo.com")).toBe(0);
});

test("CV con extensión falsa, o de más de 5 MB: se rechaza y no se guarda nada", async ({ page }) => {
  const email = `falso-${PALABRA}@ejemplo.com`;
  await abrirFormulario(page);
  await completar(page, email, { name: "inofensivo.pdf", mimeType: "application/pdf", buffer: EJECUTABLE });
  await page.getByRole("button", { name: "Enviar postulación" }).click();
  await expect(page.getByText("El CV tiene que ser un PDF, DOC o DOCX.")).toBeVisible();
  expect(contactos(email)).toBe(0);
  expect(objetosCv()).toBe(0);
  expect(pendientesCv()).toBe(0);

  // Otra extensión: ni se pide permiso de subida.
  await page.locator('input[type="file"]').setInputFiles({ name: "script.exe", mimeType: "application/octet-stream", buffer: PDF });
  await page.getByRole("button", { name: "Enviar postulación" }).click();
  await expect(page.getByText("El CV tiene que ser un PDF, DOC o DOCX.")).toBeVisible();

  // Más de 5 MB.
  await page.locator('input[type="file"]').setInputFiles({ name: "grande.pdf", mimeType: "application/pdf", buffer: Buffer.concat([PDF, Buffer.alloc(5 * 1024 * 1024)]) });
  await page.getByRole("button", { name: "Enviar postulación" }).click();
  await expect(page.getByText("El CV pesa más de 5 MB. Probá con uno más liviano.")).toBeVisible();
  expect(contactos(email)).toBe(0);
  expect(pendientesCv()).toBe(0);
});

for (const dispositivo of ["escritorio", "celular @celular"]) {
  test(`postulación completa con CV y respuestas, y el aviso al anunciante (${dispositivo})`, async ({ page }) => {
    const email = `lucia-${dispositivo.startsWith("c") ? "cel" : "esc"}-${PALABRA}@ejemplo.com`;
    await abrirFormulario(page);
    await completar(page, email);
    await page.getByRole("button", { name: "Enviar postulación" }).click();
    await expect(page.getByRole("heading", { name: "Postulación enviada" })).toBeVisible();
    await expect(page.getByText("Ya te postulaste a este empleo.").first()).toBeVisible();
    const pantallaExito = await page.locator("#postular").innerText();
    expect(pantallaExito).toContain(TEXTO_EXITO);

    // La base: un contacto de postulación con CV definitivo y las dos respuestas Sí/No.
    expect(contactos(email)).toBe(1);
    expect(sql(`select medio || '|' || (cv_ruta is not null) || '|' || cv_nombre from public.contacto where aviso_id = ${avisoId} and email = '${email}'`)).toBe("postulacion|true|mi-cv.pdf");
    expect(sql(`select string_agg(respuesta::text, ',' order by orden) from public.contacto_respuesta where contacto_id = (select id from public.contacto where aviso_id = ${avisoId} and email = '${email}')`)).toBe("true,false");
    // El CV quedó en su ruta definitiva (nombre al azar) y no queda nada en la carpeta de staging.
    expect(sql(`select cv_ruta ~ '^${avisoId}/[0-9a-f]{32}\\.pdf$' from public.contacto where email = '${email}' and aviso_id = ${avisoId}`)).toBe("t");
    expect(objetosCv()).toBeGreaterThanOrEqual(1);
    expect(pendientesCv()).toBe(0);
    // Dos emails en la cola (anunciante y confirmación) con solo el tipo y el id.
    const emailsEnCola = () =>
      sql(`select count(*) from pgmq.q_emails where message ->> 'contacto_id' = (select id::text from public.contacto where aviso_id = ${avisoId} and email = '${email}') and (select count(*) from jsonb_object_keys(message)) = 2`);
    expect(emailsEnCola()).toBe("2");
    const objetosAntes = objetosCv();

    // Recargar: la tarjeta sigue diciendo que ya se postuló y «Postularme» queda deshabilitado.
    await page.reload();
    await expect(page.getByText("Ya te postulaste a este empleo.").first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Postularme" }).first()).toBeDisabled();

    // Otro navegador (sin lo recordado) con el mismo correo: se responde EXACTAMENTE igual que un envío
    // exitoso (misma pantalla, mismo texto) y no se guarda ni se manda nada: nadie puede averiguar si un
    // correo ya se postuló. «una persona = un correo por aviso» lo cuida la base, en silencio.
    await page.evaluate(() => window.localStorage.clear());
    await abrirFormulario(page);
    await completar(page, email);
    await page.getByRole("button", { name: "Enviar postulación" }).click();
    await expect(page.getByRole("heading", { name: "Postulación enviada" })).toBeVisible();
    expect(await page.locator("#postular").innerText()).toBe(pantallaExito);
    expect(contactos(email)).toBe(1);
    expect(emailsEnCola()).toBe("2");
    // El CV que subió la segunda vez no queda guardado (se borra después de responder).
    await expect.poll(() => pendientesCv() + objetosCv() - objetosAntes).toBe(0);
  });
}

test("se abre con #postular y el HTML sigue sin el contacto del anunciante", async ({ page }) => {
  await page.goto(`/empleo/ofertas/${slug}/#postular`);
  await expect(page.getByRole("heading", { name: "Postulate a este empleo" })).toBeVisible();
  const html = await page.content();
  expect(html).not.toContain(EMAIL_ANUNCIANTE);
  expect(html).not.toContain(TELEFONO_ANUNCIANTE);
});

test("aviso que ya no está activo: no recibe postulaciones", async ({ page }) => {
  const id = crearAviso(`Pausado ${PALABRA}`, { pedirCv: false, preguntas: [] });
  const slugPausado = sql(`select slug from public.aviso where id = ${id}`);
  await page.goto(`/empleo/ofertas/${slugPausado}/#postular`);
  await expect(page.getByRole("heading", { name: "Postulate a este empleo" })).toBeVisible();
  // Se pausa mientras la persona completa el formulario.
  sql(`update public.aviso set estado = 'pausada' where id = ${id}`);
  await page.getByLabel(/Nombre y apellido/).fill("Pedro Ruiz");
  await page.getByLabel(/^Email/).fill(`pedro-${PALABRA}@ejemplo.com`);
  await page.getByLabel(/^Teléfono/).fill("299 555 0102");
  await page.getByRole("button", { name: "Enviar postulación" }).click();
  await expect(page.getByText("Este aviso ya no está activo.")).toBeVisible();
  expect(Number(sql(`select count(*) from public.contacto where aviso_id = ${id}`))).toBe(0);
});
