import type { ReactNode } from "react";

/**
 * Sitio público. Cada página arma su raíz con <EstructuraSitio> (cabecera, contenido y pie del
 * diseño), porque la raíz lleva la clase de la pantalla que acota sus estilos (.vm.p-main, …).
 */
export default function LayoutSitio({ children }: { children: ReactNode }) {
  return children;
}
