import type { ButtonHTMLAttributes, ReactNode } from "react";

/** "secundario" se mantiene por compatibilidad: equivale a "contorno". */
export type VarianteBoton = "primario" | "oscuro" | "contorno" | "claro" | "peligro" | "enlace" | "secundario";

interface Comunes {
  variante?: VarianteBoton;
  grande?: boolean;
  bloque?: boolean;
  className?: string;
  children: ReactNode;
}

export function clasesBoton({ variante = "primario", grande, bloque, className }: Omit<Comunes, "children">) {
  const v = variante === "secundario" ? "contorno" : variante;
  return ["vm-boton", `vm-boton--${v}`, grande && "vm-boton--grande", bloque && "vm-boton--bloque", className]
    .filter(Boolean)
    .join(" ");
}

type ComoEnlace = Comunes & {
  href: string;
  type?: never;
  onClick?: never;
  disabled?: never;
};
type ComoBoton = Comunes &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className" | "children"> & {
    href?: undefined;
  };

/** Botón o enlace con aspecto de botón. Con `href` renderiza <a>; sin él, <button> (type="button" por defecto). */
export function Boton(props: ComoEnlace | ComoBoton) {
  const { variante, grande, bloque, className, children } = props;
  const clases = clasesBoton({ variante, grande, bloque, className });
  if (typeof props.href === "string") {
    return (
      <a className={clases} href={props.href}>
        {children}
      </a>
    );
  }
  const resto: Partial<ComoBoton> = { ...(props as ComoBoton) };
  for (const k of ["variante", "grande", "bloque", "className", "children", "href", "type"] as const) delete resto[k];
  const type = (props as ComoBoton).type ?? "button";
  return (
    <button {...resto} type={type} className={clases}>
      {children}
    </button>
  );
}
