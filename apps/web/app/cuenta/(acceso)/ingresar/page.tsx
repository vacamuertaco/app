import type { Metadata } from "next";
import { PantallaAcceso } from "../../_componentes/PantallaAcceso";

export const metadata: Metadata = { title: "Ingresar" };

export default function Ingresar({ searchParams }: PageProps<"/cuenta/ingresar">) {
  return <PantallaAcceso modo="ingresar" parametros={searchParams} />;
}
