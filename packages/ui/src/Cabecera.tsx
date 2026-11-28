import type { ReactNode } from "react";
import { Contenedor } from "./Contenedor";

export interface EnlaceNav {
  href: string;
  etiqueta: string;
}

/**
 * Cabecera común. Se renderiza en servidor: la sesión llega resuelta como prop,
 * así el HTML inicial ya trae el estado correcto (sin parpadeo).
 */
export function Cabecera({
  enlaces,
  sesion,
  acciones,
}: {
  enlaces: readonly EnlaceNav[];
  /** null = anónimo. */
  sesion: { email: string | null } | null;
  /** Slot para acciones de la sesión (ingresar/salir) cuando existan. */
  acciones?: ReactNode;
}) {
  return (
    <header className="vm-cabecera" data-sesion={sesion ? "activa" : "anonima"}>
      <Contenedor className="vm-cabecera__fila">
        <a className="vm-cabecera__marca" href="/">
          vacamuerta<span>.co</span>
        </a>
        <nav className="vm-cabecera__nav" aria-label="Secciones">
          {enlaces.map((e) => (
            <a key={e.href} href={e.href}>
              {e.etiqueta}
            </a>
          ))}
        </nav>
        {(sesion || acciones) && (
          <div className="vm-cabecera__sesion">
            {sesion?.email}
            {acciones}
          </div>
        )}
      </Contenedor>
    </header>
  );
}
