import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { resolverAcceso } from "@/lib/acceso";
import { RUTA_DENEGADO, destinoBo } from "@/lib/rutas";
import { FormIngreso } from "../_vistas/FormIngreso";
import { PantallaBo } from "../_vistas/piezas";

export const metadata: Metadata = { title: "Ingresar" };

export default async function Ingresar({ searchParams }: PageProps<"/ingresar">) {
  const p = await searchParams;
  const destino = destinoBo(p.next);
  const acceso = await resolverAcceso();
  if (acceso.tipo === "ok") redirect(destino);
  if (acceso.tipo === "sin_rol") redirect(RUTA_DENEGADO);
  return (
    <PantallaBo>
      <FormIngreso destino={destino} rutaRecuperar="/recuperar" aviso={p.aviso === "contrasena" ? "contrasena" : undefined} />
    </PantallaBo>
  );
}
