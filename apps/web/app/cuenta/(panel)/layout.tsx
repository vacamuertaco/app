import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Área privada: cada página arma la estructura del panel (EstructuraPanel) con sus datos. */
export default function LayoutPanel({ children }: { children: ReactNode }) {
  return children;
}
