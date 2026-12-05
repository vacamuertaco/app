"use client";

import { useState } from "react";
import { Campo, type PropsCampo } from "./Campo";

/** Campo de contraseña con «Mostrar / Ocultar contraseña». Es el único campo con JS propio. */
export function CampoContrasena(props: Omit<PropsCampo, "type" | "accion">) {
  const [visible, setVisible] = useState(false);
  return (
    <Campo
      {...props}
      type={visible ? "text" : "password"}
      accion={
        <button
          type="button"
          className="vm-campo__accion"
          aria-controls={props.id}
          aria-pressed={visible}
          onClick={() => setVisible((v) => !v)}
        >
          {visible ? "Ocultar contraseña" : "Mostrar contraseña"}
        </button>
      }
    />
  );
}
