"use client";

import { guardarVigencia, vistaPreviaVigencia } from "../../_acciones/configuracion";
import { VistaConfiguracion, type PropsVistaConfiguracion } from "./VistaConfiguracion";

/** BOConfiguracion conectado a las server actions reales. */
export function FormConfiguracion(props: Omit<PropsVistaConfiguracion, "acciones">) {
  return <VistaConfiguracion {...props} acciones={{ vistaPrevia: vistaPreviaVigencia, guardar: guardarVigencia }} />;
}
