import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Pantallas de acceso: cada una trae su propia cabecera, como en el diseño. */
export default function LayoutAcceso({ children }: { children: ReactNode }) {
  return children;
}
