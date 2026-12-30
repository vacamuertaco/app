import { NextResponse } from "next/server";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { urlDescargaCv } from "@/lib/contactos/cv";
import { enteroPositivo } from "@/lib/contactos/interesados-filtros";

export const dynamic = "force-dynamic";

const SIN_CACHE = { "Cache-Control": "no-store" };

/**
 * Descarga del CV de un interesado: solo para el dueño del aviso. La base decide quién es el dueño
 * (`interesado` + `contacto_cv_ruta`, ambos con la sesión de la persona); el servidor, con la ruta que
 * la base le devuelve, pide una **URL firmada de 60 segundos** al Storage privado y redirige ahí. El
 * bucket no tiene ninguna política: sin esa URL nadie lee el archivo. Cada clic genera una URL nueva;
 * ninguna se guarda. Cualquier falla (sin sesión, contacto ajeno, sin CV) responde 404 sin explicar cuál.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = enteroPositivo((await params).id);
  const usuario = await obtenerUsuario();
  if (!id || !usuario) return new NextResponse(null, { status: 404, headers: SIN_CACHE });
  const db = await crearClienteServidor();
  if (!db) return new NextResponse(null, { status: 404, headers: SIN_CACHE });

  // La vista oculta los contactos de avisos eliminados y los ajenos (RLS).
  const { data: fila } = await db.from("interesado").select("tiene_cv, cv_nombre").eq("id", id).maybeSingle();
  if (!fila?.tiene_cv || !fila.cv_nombre) return new NextResponse(null, { status: 404, headers: SIN_CACHE });
  const { data: ruta, error } = await db.rpc("contacto_cv_ruta", { p_contacto_id: id });
  const url = error ? null : await urlDescargaCv(ruta, fila.cv_nombre);
  if (!url) return new NextResponse(null, { status: 404, headers: SIN_CACHE });
  return NextResponse.redirect(url, { status: 302, headers: SIN_CACHE });
}
