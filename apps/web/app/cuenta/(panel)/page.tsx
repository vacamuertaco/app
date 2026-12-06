import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { datosSesion } from "../_lib/sesion";
import { EstructuraPanel } from "../_vistas/EstructuraPanel";

export const metadata: Metadata = { title: "Panel de control" };

/**
 * Panel de control (Panel.dc.html). proxy.ts ya redirige sin sesión; esto es la segunda barrera
 * (y la que vale si el proxy no corrió, por ejemplo en un prefetch).
 */
export default async function Panel() {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/cuenta/ingresar?next=/cuenta");
  if (!usuario.activado) redirect("/cuenta/activar");

  const db = await crearClienteServidor();
  const { data } = (await db
    ?.from("anunciante")
    .select("nombre_visible, tipo, razon_social")
    .eq("id", usuario.id)
    .maybeSingle()) ?? { data: null };
  const s = datosSesion(data?.nombre_visible ?? usuario.email ?? "");
  return (
    <EstructuraPanel
      nombreCompleto={s.nombreCompleto}
      iniciales={s.iniciales}
      empresa={data?.tipo === "empresa" ? data.razon_social : null}
      saludo={`Hola, ${s.nombre}`}
    />
  );
}
