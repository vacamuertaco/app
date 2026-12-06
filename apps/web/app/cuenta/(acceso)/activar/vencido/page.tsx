import type { Metadata } from "next";
import { ActivacionVencida } from "../../../_vistas/ActivacionVencida";

export const metadata: Metadata = { title: "El link de activación venció" };

export default function Vencido() {
  return <ActivacionVencida />;
}
