import type { ReactNode } from "react";
import { Contenedor } from "./Contenedor";
import { Logo } from "./Logo";

export interface EnlaceNav {
  href: string;
  etiqueta: string;
}

/**
 * Cabecera del sitio. Se renderiza en servidor: la sesión llega resuelta como prop, así el HTML
 * inicial ya trae el estado correcto (sin parpadeo).
 */
export function Cabecera({
  enlaces,
  sesion,
  acciones,
  cuenta,
}: {
  enlaces: readonly EnlaceNav[];
  /** null = anónimo. */
  sesion: { email: string | null } | null;
  /** Slot libre para acciones (lo usa apps/admin). */
  acciones?: ReactNode;
  /** Enlace a la cuenta: "Ingresar" sin sesión, "Mi panel" con sesión. */
  cuenta?: { href: string; etiqueta: string };
}) {
  return (
    <header className="vm-cabecera" data-sesion={sesion ? "activa" : "anonima"}>
      <Contenedor className="vm-cabecera__fila">
        <Logo className="vm-cabecera__marca" />
        {enlaces.length > 0 && (
          <nav className="vm-cabecera__nav" aria-label="Secciones">
            {enlaces.map((e) => (
              <a key={e.href} href={e.href}>
                {e.etiqueta}
              </a>
            ))}
          </nav>
        )}
        {(cuenta || acciones || (sesion && !cuenta)) && (
          <div className="vm-cabecera__sesion">
            {!cuenta && sesion?.email}
            {cuenta && (
              <a className="vm-cabecera__enlace" href={cuenta.href}>
                {cuenta.etiqueta}
              </a>
            )}
            {acciones}
          </div>
        )}
      </Contenedor>
    </header>
  );
}

/** Cabecera mínima de las pantallas de acceso: logo + «Volver al sitio». */
export function CabeceraSimple({ volverHref = "/" }: { volverHref?: string }) {
  return (
    <header className="vm-cabecera">
      <Contenedor className="vm-cabecera__fila">
        <Logo />
        <a className="vm-cabecera__enlace" href={volverHref}>
          Volver al sitio
        </a>
      </Contenedor>
    </header>
  );
}
