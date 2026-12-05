import type { ReactNode } from "react";
import { Logo } from "./Logo";

export interface ItemMenuCuenta {
  href: string;
  etiqueta: string;
  actual?: boolean;
}

export function iniciales(nombre: string): string {
  const partes = nombre.trim().split(/\s+/).filter(Boolean);
  const letras = (partes.length > 1 ? [partes[0], partes[partes.length - 1]] : partes.slice(0, 1))
    .map((p) => (p ?? "").charAt(0))
    .join("");
  return letras.toUpperCase() || "?";
}

/** Estructura del panel del anunciante: lateral con perfil y menú, y área principal. */
export function EstructuraCuenta({
  nombre,
  menu,
  pieMenu,
  children,
}: {
  nombre: string;
  menu: readonly ItemMenuCuenta[];
  /** Acciones al final del menú (p. ej. el formulario de «Cerrar sesión»). */
  pieMenu?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="vm-cuenta">
      <aside className="vm-cuenta__lateral">
        <Logo />
        <div className="vm-cuenta__perfil">
          <span className="vm-cuenta__avatar" aria-hidden="true">
            {iniciales(nombre)}
          </span>
          <div>
            <p className="vm-cuenta__rol">Cuenta de anunciante</p>
            <p className="vm-cuenta__nombre">{nombre}</p>
          </div>
        </div>
        <nav aria-label="Cuenta">
          <ul className="vm-cuenta__menu">
            {menu.map((m) => (
              <li key={m.href}>
                <a href={m.href} aria-current={m.actual ? "page" : undefined}>
                  {m.etiqueta}
                </a>
              </li>
            ))}
            {pieMenu && <li>{pieMenu}</li>}
          </ul>
        </nav>
      </aside>
      <main id="contenido" className="vm-cuenta__principal">
        {children}
      </main>
    </div>
  );
}
