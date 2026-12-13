"use client";

import { despublicarNota, eliminarNota, publicarNota } from "../../_acciones/notas";
import { VistaNotas, type PropsVistaNotas } from "./VistaNotas";

/** El listado de BONotas conectado a las server actions reales. */
export function ListadoNotas(props: Omit<PropsVistaNotas, "acciones">) {
  return <VistaNotas {...props} acciones={{ publicar: publicarNota, despublicar: despublicarNota, eliminar: eliminarNota }} />;
}
