import { beforeEach, describe, expect, it, vi } from "vitest";
import { msg } from "@vm/validacion";

/*
 * T109 · Email «tu aviso Simple está por vencer»: plantilla (escapado, enlace, fechas), cliente de
 * Brevo (qué se reintenta) y la ruta que vacía la cola (secreto, sin datos personales en logs).
 */

vi.mock("server-only", () => ({}));
const base = vi.hoisted(() => ({ rpc: vi.fn(), crear: vi.fn() }));
vi.mock("@vm/db/admin", () => ({ crearClienteServicio: base.crear }));

const { emailSimplePorVencer, escapar, fechasDelEmail } = await import("../lib/emails/simplePorVencer");
const { enviarConBrevo, URL_BREVO } = await import("../lib/emails/brevo");
const { GET } = await import("../app/api/v1/emails/enviar/route");

const DATOS = {
  avisoId: 42,
  codigo: "VM-0042",
  titulo: "Chofer <b>con</b> carnet & \"B1\"",
  venceEn: "2026-12-08T15:00:00Z",
  nombre: "Mariela",
};

describe("plantilla del email por vencer", () => {
  it("fechas en hora de Argentina: «martes 08/12» y «Martes 08/12/2026»", () => {
    expect(fechasDelEmail("2026-12-08T15:00:00Z")).toEqual({ corta: "martes 08/12", larga: "Martes 08/12/2026" });
    // 02:00 UTC del 9 todavía es el 8 en Argentina (UTC-3).
    expect(fechasDelEmail("2026-12-09T02:00:00Z").corta).toBe("martes 08/12");
  });

  it("escapa todo lo que viene de la base", () => {
    const e = emailSimplePorVencer({ ...DATOS, nombre: "<script>alert(1)</script>" }, "https://vacamuerta.co");
    expect(e.html).not.toContain("<script>");
    expect(e.html).not.toContain("<b>con</b>");
    expect(e.html).toContain(escapar(DATOS.titulo));
    expect(e.html).toContain("&lt;script&gt;");
  });

  it("enlace de renovación a Mis avisos con el id del aviso, desde el origen configurado", () => {
    const e = emailSimplePorVencer(DATOS, "https://vacamuerta.co/");
    expect(e.html).toContain('href="https://vacamuerta.co/cuenta/avisos?aviso=42"');
    expect(e.texto).toContain("https://vacamuerta.co/cuenta/avisos?aviso=42");
    expect(e.html).toContain(msg("emailSimpleBoton"));
  });

  it("asunto, datos y pie con la estructura de EmailDestaquePorVencer", () => {
    const e = emailSimplePorVencer(DATOS, "https://vacamuerta.co");
    expect(e.asunto).toBe("Tu aviso vence el martes 08/12");
    expect(e.html).toContain("Hola Mariela,");
    expect(e.html).toContain("#VM-0042");
    expect(e.html).toContain("Martes 08/12/2026");
    expect(e.html).toContain(msg("emailSimpleMotivo"));
    expect(e.html).toContain("Este email se envía desde una casilla que no recibe respuestas. © 2026 Dibrand LLC.");
    expect(e.html).toContain('bgcolor="#042f34"');
    expect(e.html).toContain('bgcolor="#fdc732"');
  });

  it("sin nombre ni código: saludo genérico y sin la fila de publicación", () => {
    const e = emailSimplePorVencer({ ...DATOS, nombre: null, codigo: null }, "https://vacamuerta.co");
    expect(e.html).toContain("Hola, tu aviso Simple");
    expect(e.html).not.toContain("Publicación");
  });
});

describe("cliente de Brevo", () => {
  const remitente = { email: "no-responder@vacamuerta.co", nombre: "vacamuerta.co" };
  const email = { para: { email: "ana@ejemplo.com", nombre: "Ana" }, asunto: "A", html: "<p>x</p>", texto: "x", etiqueta: "t" };

  it("manda la clave en el encabezado api-key y el cuerpo que pide Brevo", async () => {
    const f = vi.fn(async () => new Response("{}", { status: 201 }));
    expect(await enviarConBrevo(email, { clave: "clave-de-prueba", remitente, fetch: f as typeof fetch })).toEqual({ ok: true });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(URL_BREVO);
    expect((init.headers as Record<string, string>)["api-key"]).toBe("clave-de-prueba");
    expect(JSON.parse(init.body as string)).toEqual({
      sender: { name: "vacamuerta.co", email: "no-responder@vacamuerta.co" },
      to: [{ email: "ana@ejemplo.com", name: "Ana" }],
      subject: "A",
      htmlContent: "<p>x</p>",
      textContent: "x",
      tags: ["t"],
    });
  });

  it("400 no se reintenta; 429, 5xx y la red caída sí", async () => {
    const con = (r: Response | Error) =>
      enviarConBrevo(email, {
        clave: "k",
        remitente,
        fetch: (async () => {
          if (r instanceof Error) throw r;
          return r;
        }) as typeof fetch,
      });
    expect(await con(new Response("", { status: 400 }))).toEqual({ ok: false, reintentar: false, estado: 400 });
    expect(await con(new Response("", { status: 429 }))).toMatchObject({ reintentar: true });
    expect(await con(new Response("", { status: 503 }))).toMatchObject({ reintentar: true });
    expect(await con(new Error("red"))).toEqual({ ok: false, reintentar: true, estado: null });
  });
});

describe("GET /api/v1/emails/enviar", () => {
  const SECRETO = "s".repeat(32);
  const pedido = (auth?: string) =>
    GET(new Request("https://vacamuerta.co/api/v1/emails/enviar", { headers: auth ? { authorization: auth } : {} }));
  const fila = (msg_id: number, datos: unknown, intentos = 1) => ({ msg_id, intentos, tipo: "simple_por_vencer", datos });
  const DATOS_COLA = {
    aviso_id: 42,
    codigo: "VM-0042",
    titulo: "Chofer",
    vence_en: "2026-12-08T15:00:00Z",
    email: "ana@ejemplo.com",
    nombre: "Ana",
  };
  let fetchFalso: ReturnType<typeof vi.fn>;
  let logs: string[];

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv("CRON_SECRET", SECRETO);
    vi.stubEnv("BREVO_API_KEY", "clave-brevo");
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://vacamuerta.co");
    base.crear.mockReturnValue({ rpc: base.rpc });
    fetchFalso = vi.fn(async () => new Response("{}", { status: 201 }));
    vi.stubGlobal("fetch", fetchFalso);
    logs = [];
    for (const n of ["info", "error", "log", "warn"] as const)
      vi.spyOn(console, n).mockImplementation((...a: unknown[]) => void logs.push(a.join(" ")));
  });

  /** La cola devuelve estas filas en la primera lectura y después nada. */
  function cola(filas: unknown[]) {
    base.rpc.mockImplementation(async (f: string) =>
      f === "email_cola_leer" ? { data: base.rpc.mock.calls.filter((c) => c[0] === f).length === 1 ? filas : [], error: null } : { data: true, error: null },
    );
  }
  const llamadas = (f: string) => base.rpc.mock.calls.filter((c) => c[0] === f).map((c) => c[1]);

  it("sin secreto configurado o con uno incorrecto: 401 y no toca la base", async () => {
    vi.stubEnv("CRON_SECRET", "");
    expect((await pedido(`Bearer ${SECRETO}`)).status).toBe(401);
    vi.stubEnv("CRON_SECRET", SECRETO);
    expect((await pedido("Bearer otro-secreto-cualquiera")).status).toBe(401);
    expect((await pedido()).status).toBe(401);
    expect(base.rpc).not.toHaveBeenCalled();
  });

  it("sin BREVO_API_KEY no lee la cola (no gasta intentos)", async () => {
    vi.stubEnv("BREVO_API_KEY", "");
    expect((await pedido(`Bearer ${SECRETO}`)).status).toBe(503);
    expect(base.rpc).not.toHaveBeenCalled();
  });

  it("envía, borra lo enviado y descarta lo que ya no corresponde", async () => {
    cola([fila(1, DATOS_COLA), fila(2, null)]);
    const r = await pedido(`Bearer ${SECRETO}`);
    expect(await r.json()).toMatchObject({ ok: true, enviados: 1, descartados: 1, archivados: 0, pendientes: 0 });
    expect(fetchFalso).toHaveBeenCalledTimes(1);
    expect(llamadas("email_cola_borrar")).toEqual([{ p_msg_id: 1 }, { p_msg_id: 2 }]);
    const cuerpo = JSON.parse((fetchFalso.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(cuerpo.htmlContent).toContain("https://vacamuerta.co/cuenta/avisos?aviso=42");
  });

  it("error definitivo o demasiados intentos: archiva; transitorio: lo deja y corta la corrida", async () => {
    cola([fila(1, DATOS_COLA), fila(2, DATOS_COLA, 5), fila(3, DATOS_COLA), fila(4, DATOS_COLA)]);
    fetchFalso
      .mockResolvedValueOnce(new Response("", { status: 400 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }))
      .mockResolvedValueOnce(new Response("", { status: 503 }));
    const r = await pedido(`Bearer ${SECRETO}`);
    expect(await r.json()).toMatchObject({ enviados: 0, archivados: 2, pendientes: 1 });
    expect(llamadas("email_cola_archivar")).toEqual([{ p_msg_id: 1 }, { p_msg_id: 2 }]);
    expect(llamadas("email_cola_borrar")).toEqual([]);
    // Con el 503 del mensaje 3 deja de intentar: el 4 queda para la próxima corrida.
    expect(fetchFalso).toHaveBeenCalledTimes(3);
  });

  it("en los logs solo hay cantidades: nunca el email, el nombre ni el título", async () => {
    cola([fila(1, DATOS_COLA)]);
    await pedido(`Bearer ${SECRETO}`);
    const todo = logs.join("\n");
    expect(todo).toContain("1 enviados");
    for (const dato of ["ana@ejemplo.com", "Ana", "Chofer", "clave-brevo", SECRETO]) expect(todo).not.toContain(dato);
  });

  it("lee de a lotes chicos con tiempo oculto acotado", async () => {
    cola([]);
    await pedido(`Bearer ${SECRETO}`);
    expect(llamadas("email_cola_leer")[0]).toEqual({ p_cantidad: 50, p_segundos: 300 });
  });
});
