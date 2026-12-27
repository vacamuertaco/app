import { NextResponse } from "next/server";
import { rechazarSiNoEsCron } from "@/lib/cron";
import { procesarCola } from "@/lib/emails/cola";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const SIN_CACHE = { "Cache-Control": "no-store" } as const;
/**
 * Envía los emails transaccionales que la base dejó en la cola `emails` (pgmq), por la API de
 * Brevo (D-11). La lógica está en lib/emails/cola.ts (también la usan las consultas y postulaciones
 * para no esperar al cron). Tipos: «tu aviso Simple está por vencer» (T109, lo encola la base cada
 * hora), «nuevo interesado» y la confirmación a quien contactó (T61 y T62, los encola
 * `contacto_crear`).
 *
 * - La llama el cron de Vercel (vercel.json, una vez por día) con `Authorization: Bearer
 *   <CRON_SECRET>`. Sin el secreto configurado (o con uno corto) rechaza todo.
 * - En los logs solo van cantidades: nunca emails, nombres ni títulos.
 */
export async function GET(request: Request) {
  const rechazo = rechazarSiNoEsCron(request, "emails");
  if (rechazo) return rechazo;

  const r = await procesarCola();
  if (!r.ok) {
    const estado = r.error === "cola" ? 500 : 503;
    return NextResponse.json({ error: r.error, ...r.cuenta }, { status: estado, headers: SIN_CACHE });
  }
  const c = r.cuenta;
  console.info(`emails: ${c.enviados} enviados, ${c.descartados} descartados, ${c.archivados} archivados, ${c.pendientes} pendientes`);
  return NextResponse.json({ ok: true, ...c }, { headers: SIN_CACHE });
}
