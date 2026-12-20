import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { crearClienteServicio } from "@vm/db/admin";
import { origenSitio } from "@/lib/cuenta/origen";
import { enviarConBrevo, type EmailSaliente, type ResultadoEnvio } from "@/lib/emails/brevo";
import { emailSimplePorVencer } from "@/lib/emails/simplePorVencer";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SIN_CACHE = { "Cache-Control": "no-store" } as const;
const LARGO_MINIMO = 16;
/** Mensajes por lectura de la cola y tope por corrida (Brevo gratis: 300 emails por día en total). */
const LOTE = 50;
const TOPE_POR_CORRIDA = 250;
/** Segundos que un mensaje leído queda oculto: si la corrida se corta, vuelve a la cola. */
const OCULTO_SEGUNDOS = 300;
/** Pasados estos intentos, el mensaje se archiva (pgmq.a_emails) y no se reintenta más. */
const INTENTOS_MAXIMOS = 5;

function iguales(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

interface DatosCola {
  aviso_id: number;
  codigo: string | null;
  titulo: string | null;
  vence_en: string;
  email: string;
  nombre: string | null;
}

function datosValidos(v: unknown): v is DatosCola {
  if (!v || typeof v !== "object") return false;
  const d = v as Record<string, unknown>;
  return typeof d.aviso_id === "number" && typeof d.vence_en === "string" && typeof d.email === "string" && d.email.includes("@");
}

/**
 * Envía los emails transaccionales que la base dejó en la cola `emails` (pgmq), por la API de
 * Brevo (D-11). Hoy hay un solo tipo: «tu aviso Simple está por vencer» (T109), que encola la base
 * cada hora (`privado.encolar_simple_por_vencer`, 7 días antes del vencimiento).
 *
 * - La llama el cron de Vercel (vercel.json, una vez por día) con `Authorization: Bearer
 *   <CRON_SECRET>`. Sin el secreto configurado (o con uno corto) rechaza todo.
 * - La cola solo guarda el id del aviso y su vencimiento: el email y el nombre los arma la base al
 *   leer (`email_cola_leer`), y si el aviso ya no corresponde (se renovó, se pausó, venció o se
 *   borró) el mensaje se descarta sin enviar.
 * - Enviado o descartado: se borra. Error definitivo o muchos intentos: se archiva. Error
 *   transitorio (Brevo caído, límite): queda en la cola y se reintenta en la próxima corrida.
 * - En los logs solo van cantidades: nunca emails, nombres ni títulos.
 */
export async function GET(request: Request) {
  const secreto = process.env.CRON_SECRET ?? "";
  if (secreto.length < LARGO_MINIMO) {
    console.error("emails: CRON_SECRET no está configurado (o es muy corto); se rechaza el pedido");
    return NextResponse.json({ error: "no_autorizado" }, { status: 401, headers: SIN_CACHE });
  }
  const m = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "");
  if (!m || !iguales(m[1]!, secreto)) {
    return NextResponse.json({ error: "no_autorizado" }, { status: 401, headers: SIN_CACHE });
  }

  const clave = process.env.BREVO_API_KEY ?? "";
  if (!clave) {
    // Sin clave no se lee la cola: los mensajes esperan (no se gastan intentos).
    console.error("emails: BREVO_API_KEY no está configurada; la cola queda sin enviar");
    return NextResponse.json({ error: "sin_proveedor" }, { status: 503, headers: SIN_CACHE });
  }
  const remitente = {
    email: process.env.EMAIL_REMITENTE?.trim() || "no-responder@vacamuerta.co",
    nombre: "vacamuerta.co",
  };

  let db: ReturnType<typeof crearClienteServicio>;
  try {
    db = crearClienteServicio();
  } catch {
    console.error("emails: falta la conexión de servicio a la base");
    return NextResponse.json({ error: "sin_base" }, { status: 503, headers: SIN_CACHE });
  }

  const origen = origenSitio();
  const cuenta = { enviados: 0, descartados: 0, archivados: 0, pendientes: 0 };
  let leidos = 0;
  let cortar = false;

  while (!cortar && leidos < TOPE_POR_CORRIDA) {
    const { data, error } = await db.rpc("email_cola_leer", {
      p_cantidad: Math.min(LOTE, TOPE_POR_CORRIDA - leidos),
      p_segundos: OCULTO_SEGUNDOS,
    });
    if (error) {
      console.error("emails: no se pudo leer la cola");
      return NextResponse.json({ error: "cola", ...cuenta }, { status: 500, headers: SIN_CACHE });
    }
    if (!data || data.length === 0) break;
    leidos += data.length;

    for (const fila of data) {
      if (fila.tipo !== "simple_por_vencer" || !datosValidos(fila.datos)) {
        // Ya no corresponde (o tipo desconocido): no se manda.
        await db.rpc("email_cola_borrar", { p_msg_id: fila.msg_id });
        cuenta.descartados++;
        continue;
      }
      const d = fila.datos;
      const armado = emailSimplePorVencer(
        { avisoId: d.aviso_id, codigo: d.codigo, titulo: d.titulo, venceEn: d.vence_en, nombre: d.nombre },
        origen,
      );
      const email: EmailSaliente = {
        para: { email: d.email, nombre: d.nombre },
        ...armado,
        etiqueta: "simple_por_vencer",
      };
      const r: ResultadoEnvio = await enviarConBrevo(email, { clave, remitente });
      if (r.ok) {
        await db.rpc("email_cola_borrar", { p_msg_id: fila.msg_id });
        cuenta.enviados++;
      } else if (!r.reintentar || fila.intentos >= INTENTOS_MAXIMOS) {
        await db.rpc("email_cola_archivar", { p_msg_id: fila.msg_id });
        cuenta.archivados++;
      } else {
        // Queda en la cola: vuelve a estar visible pasado el tiempo oculto.
        cuenta.pendientes++;
        // Límite, Brevo caído o clave rechazada: no tiene sentido seguir probando en esta corrida.
        cortar = true;
        break;
      }
    }
  }

  console.info(
    `emails: ${cuenta.enviados} enviados, ${cuenta.descartados} descartados, ${cuenta.archivados} archivados, ${cuenta.pendientes} pendientes`,
  );
  return NextResponse.json({ ok: true, ...cuenta }, { headers: SIN_CACHE });
}
