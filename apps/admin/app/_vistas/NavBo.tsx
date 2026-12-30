"use client";

import { usePathname } from "next/navigation";

export interface ItemNav {
  href: string;
  etiqueta: string;
  /** Lo que espera una decisión: se muestra al lado si es mayor que cero. */
  pendientes?: number;
}
export interface GrupoNav {
  titulo: string;
  items: ItemNav[];
}

const estiloPendientes = {
  minWidth: "22px",
  height: "22px",
  padding: "0 6px",
  borderRadius: "999px",
  background: "var(--vm-yellow)",
  color: "var(--vm-ink)",
  fontSize: "12px",
  fontWeight: "800",
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
} as const;

/**
 * Los grupos y enlaces del menú del BackOffice (`nav.bonav` de BONotas.dc.html). Es un componente de
 * cliente solo para marcar la sección actual con `aria-current="page"` (usePathname). Los enlaces y
 * grupos son los que existen: sin enlaces rotos.
 */
export function NavBo({ grupos, children }: { grupos: GrupoNav[]; children?: React.ReactNode }) {
  const ruta = usePathname() ?? "";
  return (
    <>
      {grupos.map((g) => (
        <div key={g.titulo} style={{ display: "contents" }}>
          <p className="bogrp">{g.titulo}</p>
          {g.items.map((i) => {
            const actual = ruta === i.href || ruta.startsWith(`${i.href}/`);
            return (
              <a key={i.href} href={i.href} aria-current={actual ? "page" : undefined}>
                <span>{i.etiqueta}</span>
                {!!i.pendientes && (
                  <span
                    className="num"
                    aria-label={i.pendientes === 1 ? "1 pendiente" : `${i.pendientes} pendientes`}
                    style={estiloPendientes}
                  >
                    {i.pendientes}
                  </span>
                )}
              </a>
            );
          })}
        </div>
      ))}
      {children}
    </>
  );
}
