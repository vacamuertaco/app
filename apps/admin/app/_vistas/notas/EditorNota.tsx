"use client";

import { descartarImagen, guardarNota, pedirSubidaImagen, procesarImagenSubida } from "../../_acciones/notas";
import { FormNota, type PropsFormNota } from "./FormNota";

/** El editor de BONotaEditor conectado a las server actions reales. */
export function EditorNota(props: Omit<PropsFormNota, "acciones">) {
  return (
    <FormNota
      {...props}
      acciones={{
        guardar: guardarNota,
        pedirSubida: pedirSubidaImagen,
        procesarImagen: procesarImagenSubida,
        descartarImagen,
      }}
    />
  );
}
