import type { Metadata } from "next";
import { PantallaAcceso } from "../../_componentes/PantallaAcceso";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Crear({ searchParams }: PageProps<"/cuenta/crear">) {
  return <PantallaAcceso modo="crear" parametros={searchParams} />;
}
