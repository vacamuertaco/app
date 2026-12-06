import type { Metadata } from "next";
import { destinoSeguro } from "@vm/validacion";
import { conSiguiente } from "../../_lib/enlaces";
import { PantallaError } from "../../../_vistas/PantallaError";

export const metadata: Metadata = { title: "Tu sesión se cerró" };

/** Sesión vencida (Error.dc.html, tipo sesion-expirada). */
export default async function SesionExpirada({ searchParams }: PageProps<"/cuenta/sesion-expirada">) {
  const siguiente = destinoSeguro((await searchParams).next);
  return <PantallaError tipo="sesion-expirada" rutaIngresar={conSiguiente("/cuenta/ingresar", siguiente)} />;
}
