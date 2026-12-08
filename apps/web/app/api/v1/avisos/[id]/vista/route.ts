import { NextResponse, type NextRequest } from "next/server";
import { crearClienteServicio } from "@vm/db/admin";
import { claveLimite, consumirLimite, ipCliente } from "@/lib/cuenta/limitador";
import { leerAvisoPublico } from "@/lib/listados/datos";
import {
  COOKIE_VISTAS,
  HORAS_DEDUPLICACION,
  RUTA_COOKIE_VISTAS,
  esBot,
  horaDe,
  leerRecordados,
  mismoOrigen,
  recordar,
  yaVisto,
} from "@/lib/listados/vistas";

export const dynamic = "force-dynamic";

const SIN_CACHE = { "Cache-Control": "no-store" };

function sinContenido() {
  return new NextResponse(null, { status: 204, headers: SIN_CACHE });
}

/**
 * Registra una vista de la ficha. Solo el servidor escribe (clave de servicio): con la clave
 * pública nadie puede insertar. Antes de insertar: mismo origen, filtro de bots, deduplicación por
 * cookie de la visita, aviso público y límite por IP (falla cerrado). No se registra ni se loguea
 * ningún dato personal: la tabla guarda aviso y hora; la clave del límite es un HMAC de la IP.
 * Responde 204 tanto si contó como si no (no revela nada).
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id: crudo } = await ctx.params;
  if (!/^\d{1,18}$/.test(crudo)) return new NextResponse(null, { status: 400, headers: SIN_CACHE });
  const id = Number(crudo);
  if (!Number.isSafeInteger(id) || id <= 0) return new NextResponse(null, { status: 400, headers: SIN_CACHE });

  if (!mismoOrigen(req.headers.get("origin"), req.headers.get("host"))) {
    return new NextResponse(null, { status: 403, headers: SIN_CACHE });
  }
  if (esBot(req.headers.get("user-agent"))) return sinContenido();

  const hora = horaDe(Date.now());
  const recordados = leerRecordados(req.cookies.get(COOKIE_VISTAS)?.value, hora);
  if (yaVisto(recordados, id)) return sinContenido();

  // Aviso público (lectura anónima cacheada); la función de la base lo vuelve a verificar.
  try {
    if (!(await leerAvisoPublico(id))) return sinContenido();
  } catch {
    return sinContenido();
  }

  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return sinContenido();
  let permitido = false;
  try {
    permitido = (await consumirLimite("vista_ip", claveLimite(await ipCliente()))).permitido;
  } catch {
    permitido = false;
  }
  if (!permitido) return new NextResponse(null, { status: 429, headers: SIN_CACHE });

  const { error } = await crearClienteServicio().rpc("registrar_vista_aviso", { p_aviso_id: id });
  if (error) {
    console.error("vistas: no se pudo registrar", error.code);
    return sinContenido();
  }

  const res = sinContenido();
  res.cookies.set(COOKIE_VISTAS, recordar(recordados, id, hora), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: RUTA_COOKIE_VISTAS,
    maxAge: HORAS_DEDUPLICACION * 3600,
  });
  return res;
}
