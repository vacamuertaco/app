import type { ElementType, ReactNode } from "react";

export function Contenedor({
  como: Tag = "div",
  children,
  className,
}: {
  como?: ElementType;
  children: ReactNode;
  className?: string;
}) {
  return <Tag className={["vm-contenedor", className].filter(Boolean).join(" ")}>{children}</Tag>;
}
