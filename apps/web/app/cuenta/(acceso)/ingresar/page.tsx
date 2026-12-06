import type { Metadata } from "next";
import { PaginaAcceso } from "../../_vistas/PaginaAcceso";

export const metadata: Metadata = { title: "Ingresar" };

export default function Ingresar({ searchParams }: PageProps<"/cuenta/ingresar">) {
  return <PaginaAcceso modo="ingresar" parametros={searchParams} />;
}
