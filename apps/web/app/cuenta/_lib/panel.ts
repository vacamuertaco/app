import "server-only";
import { redirect } from "next/navigation";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import type { ClienteDb } from "@vm/db";
import { listarAvisosPropios } from "@/lib/avisos/propios";
import { contarNuevos } from "@/lib/contactos/interesados";
import type { Seccion } from "@/lib/avisos/resumen";
import type { AvisoPropio } from "@/lib/avisos/formulario";
import { datosSesion } from "./sesion";

/**
 * Lo que necesita toda página del panel: usuario validado con getUser(), cliente con su sesión,
 * datos de la barra lateral y sus avisos. Sin sesión, a ingresar; sin activar, a activar.
 */
export interface ContextoPanel {
  usuario: { id: string; email: string | null };
  db: ClienteDb;
  barra: { nombreCompleto: string; iniciales: string; empresa: string | null; avisos: number; interesados: number };
  nombre: string;
  avisos: AvisoPropio[] | null;
  secciones: Seccion[];
}

export async function contextoPanel(volverA: string): Promise<ContextoPanel> {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect(`/cuenta/ingresar?next=${encodeURIComponent(volverA)}`);
  if (!usuario.activado) redirect("/cuenta/activar");
  const db = await crearClienteServidor();
  if (!db) throw new Error("Sin conexión a la base");

  const [anunciante, avisos, secciones, nuevos] = await Promise.all([
    db.from("anunciante").select("nombre_visible, tipo, razon_social").eq("id", usuario.id).maybeSingle(),
    listarAvisosPropios(db, usuario.id),
    db.from("seccion").select("id, slug, nombre").eq("activo", true).order("orden"),
    contarNuevos(db),
  ]);
  const a = anunciante.data;
  const s = datosSesion(a?.nombre_visible ?? usuario.email ?? "");
  return {
    usuario: { id: usuario.id, email: usuario.email },
    db,
    barra: {
      nombreCompleto: s.nombreCompleto,
      iniciales: s.iniciales,
      empresa: a?.tipo === "empresa" ? a.razon_social : null,
      avisos: (avisos ?? []).filter((x) => x.estado !== "eliminada").length,
      interesados: nuevos,
    },
    nombre: s.nombre,
    avisos,
    secciones: secciones.data ?? [],
  };
}
