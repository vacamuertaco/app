import { NextResponse } from "next/server";
import { crearClienteServicio } from "@vm/db/admin";
import { leerPendiente } from "@/lib/cuenta/cookies";
import { claveLimite, consumirLimite } from "@/lib/cuenta/limitador";

export const dynamic = "force-dynamic";

/**
 * ¿Ya se activó la cuenta pendiente? Lo consulta la pantalla "Activá tu cuenta" cada pocos
 * segundos, así se actualiza sola aunque el link se abra en otro dispositivo. Solo responde por
 * la cuenta de la cookie firmada de este navegador, y solo un sí/no.
 */
export async function GET() {
  const sinCache = { "Cache-Control": "no-store" };
  const pendiente = await leerPendiente();
  if (!pendiente?.id || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json({ activada: false }, { headers: sinCache });
  }
  const limite = await consumirLimite("activacion_consulta", claveLimite(pendiente.id));
  if (!limite.permitido) return NextResponse.json({ activada: false }, { status: 429, headers: sinCache });

  const { data } = await crearClienteServicio().auth.admin.getUserById(pendiente.id);
  const activada = Boolean(
    data.user?.email_confirmed_at && data.user.email?.toLowerCase() === pendiente.email,
  );
  return NextResponse.json({ activada }, { headers: sinCache });
}
