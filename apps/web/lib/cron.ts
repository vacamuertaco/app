import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

const LARGO_MINIMO = 16;
const SIN_CACHE = { "Cache-Control": "no-store" } as const;

function iguales(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * Las tareas programadas de Vercel llaman con `Authorization: Bearer <CRON_SECRET>`. Devuelve la
 * respuesta 401 si el pedido no corresponde (sin secreto configurado, o muy corto, rechaza todo) y
 * null si está autorizado. Compara en tiempo constante.
 */
export function rechazarSiNoEsCron(request: Request, nombre: string): NextResponse | null {
  const secreto = process.env.CRON_SECRET ?? "";
  if (secreto.length < LARGO_MINIMO) {
    console.error(`${nombre}: CRON_SECRET no está configurado (o es muy corto); se rechaza el pedido`);
    return NextResponse.json({ error: "no_autorizado" }, { status: 401, headers: SIN_CACHE });
  }
  const m = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "");
  if (!m || !iguales(m[1]!, secreto)) {
    return NextResponse.json({ error: "no_autorizado" }, { status: 401, headers: SIN_CACHE });
  }
  return null;
}
