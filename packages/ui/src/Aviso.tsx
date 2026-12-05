import type { ReactNode } from "react";

export type TipoAviso = "error" | "exito" | "info" | "advertencia";

/**
 * Aviso en línea (nunca modal, F-12). Los errores usan role="alert" (se anuncian enseguida); el
 * resto, role="status" (aria-live polite).
 */
export function Aviso({
  tipo = "info",
  titulo,
  children,
  accion,
  id,
}: {
  tipo?: TipoAviso;
  titulo?: string;
  children?: ReactNode;
  accion?: ReactNode;
  id?: string;
}) {
  return (
    <div id={id} className={`vm-aviso vm-aviso--${tipo}`} role={tipo === "error" ? "alert" : "status"}>
      <div className="vm-aviso__texto">
        {titulo && <p className="vm-aviso__titulo">{titulo}</p>}
        {typeof children === "string" ? <p>{children}</p> : children}
      </div>
      {accion}
    </div>
  );
}
