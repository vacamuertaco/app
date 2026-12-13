"use client";

import { usePathname } from "next/navigation";

export interface ItemNav {
  href: string;
  etiqueta: string;
}
export interface GrupoNav {
  titulo: string;
  items: ItemNav[];
}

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
              </a>
            );
          })}
        </div>
      ))}
      {children}
    </>
  );
}
