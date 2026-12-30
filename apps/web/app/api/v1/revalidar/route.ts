import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { revalidateTag } from "next/cache";
import { ETIQUETA_NOTAS } from "@/lib/notas/etiqueta";
import { ETIQUETA_AVISOS } from "@/lib/listados/etiqueta";
import { ETIQUETA_CONFIGURACION } from "@/lib/avisos/etiqueta-configuracion";

export const dynamic = "force-dynamic";

const SIN_CACHE = { "Cache-Control": "no-store" } as const;

/** Largo mínimo del secreto: uno más corto se trata como «sin secreto» (rechaza todo). */
const LARGO_MINIMO = 16;

/**
 * Comparación en tiempo constante: se comparan los hashes (siempre de 32 bytes), así que ni el
 * largo ni el contenido del secreto se filtran por el tiempo de respuesta.
 */
function iguales(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}

/**
 * Invalida la caché de las notas, los avisos y la configuración públicos. La llama el BackOffice
 * (admin.vacamuerta.co, otro proyecto de Vercel: `updateTag` de allá no alcanza a este sitio)
 * después de crear, editar, publicar, despublicar o eliminar una nota, y después de cambiar la
 * vigencia del Simple (T109) y de pausar, reactivar o eliminar un aviso (T76).
 *
 * - Autenticada con `Authorization: Bearer <REVALIDAR_SECRETO>`. Sin el secreto configurado (o con
 *   uno demasiado corto) rechaza todo: no existe un modo «abierto».
 * - Invalida SOLO las etiquetas `notas-publicas`, `configuracion-publica` y `avisos-publicos`: no
 *   recibe ni lee ningún dato del pedido.
 * - Expira ya (`expire: 0`), no «a medias»: la próxima visita lee la base.
 */
export async function POST(request: Request) {
  const secreto = process.env.REVALIDAR_SECRETO ?? "";
  if (secreto.length < LARGO_MINIMO) {
    console.error("revalidar: REVALIDAR_SECRETO no está configurado (o es muy corto); se rechaza el pedido");
    return NextResponse.json({ error: "no_autorizado" }, { status: 401, headers: SIN_CACHE });
  }
  const m = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "");
  if (!m || !iguales(m[1]!, secreto)) {
    return NextResponse.json({ error: "no_autorizado" }, { status: 401, headers: SIN_CACHE });
  }
  revalidateTag(ETIQUETA_NOTAS, { expire: 0 });
  revalidateTag(ETIQUETA_CONFIGURACION, { expire: 0 });
  revalidateTag(ETIQUETA_AVISOS, { expire: 0 });
  return NextResponse.json({ ok: true, etiqueta: ETIQUETA_NOTAS }, { headers: SIN_CACHE });
}
