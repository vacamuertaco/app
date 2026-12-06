import type { Metadata } from "next";
import { PaginaAcceso } from "../../_vistas/PaginaAcceso";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Crear({ searchParams }: PageProps<"/cuenta/crear">) {
  return <PaginaAcceso modo="crear" parametros={searchParams} />;
}
