import type { ElementType, ReactNode } from "react";

export function Tarjeta({ como: Tag = "div", children, className }: { como?: ElementType; children: ReactNode; className?: string }) {
  return <Tag className={["vm-tarjeta", className].filter(Boolean).join(" ")}>{children}</Tag>;
}
