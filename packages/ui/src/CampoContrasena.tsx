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
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {visible && <path d="M4 4l16 16" />}
          </svg>
          <span className="vm-sr">{visible ? "Ocultar contraseña" : "Mostrar contraseña"}</span>
        </button>
      }
    />
  );
}
