import type { ReactNode } from "react";

type Variante = "primario" | "secundario";

export function Boton({
  href,
  variante = "primario",
  children,
}: {
  href: string;
  variante?: Variante;
  children: ReactNode;
}) {
  return (
    <a className={`vm-boton vm-boton--${variante}`} href={href}>
      {children}
    </a>
  );
}
