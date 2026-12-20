import { NextResponse } from "next/server";
import { rechazarSiNoEsCron } from "@/lib/cron";
import { limpiarPendientes } from "@/lib/contactos/cv";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Tarea programada (vercel.json, una vez por día): borra de `cv/pendientes/` los archivos que se
 * subieron y nunca se asociaron a una postulación (pestaña cerrada, abandono) pasadas 24 horas.
 * Lleva `Authorization: Bearer <CRON_SECRET>`. En los logs solo van cantidades.
 */
export async function GET(request: Request) {
  const rechazo = rechazarSiNoEsCron(request, "cv");
  if (rechazo) return rechazo;
  try {
    const r = await limpiarPendientes();
    console.info(`cv: ${r.borrados} pendientes borrados de ${r.revisados} revisados`);
    return NextResponse.json({ ok: true, ...r }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    console.error("cv: no se pudo limpiar los pendientes");
    return NextResponse.json({ error: "storage" }, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
