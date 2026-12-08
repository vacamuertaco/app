import type { ReactNode } from "react";
import Link from "next/link";
import { obtenerUsuario } from "@vm/db/next";
import { CabeceraSitio, PieSitio, type Categoria } from "@vm/ui/diseno";

/** Pantallas del sitio con estilos propios (ver scripts/diseno/estilos.py): clase .p-{pantalla}. */
export type PantallaSitio = "main" | "como-funciona" | "contacto" | "preguntas-frecuentes" | "sobre-nosotros" | "legal";

/**
 * Raíz de una página del sitio público: cabecera, contenido y pie, como en el diseño (todas las
 * pantallas públicas repiten la misma cabecera y el mismo pie dentro de su raíz .vm). La raíz lleva
 * la clase de la pantalla para que apliquen sus estilos y no los de otra.
 * La sesión se resuelve en el servidor (getUser): el HTML inicial ya trae «Ingresar» o «Mi panel».
 */
export async function EstructuraSitio({
  pantalla,
  actual,
  children,
}: {
  pantalla: PantallaSitio;
  actual?: Categoria;
  children: ReactNode;
}) {
  const usuario = await obtenerUsuario();
  return (
    <div
      className={`vm p-${pantalla}`}
      style={{
        width: "100%",
        fontFamily: "var(--vm-font-body)",
        color: "var(--vm-ink)",
        background: "var(--vm-on-dark)",
      }}
    >
      {" "}
      <CabeceraSitio Enlace={Link} inicio={pantalla === "main"} actual={actual} conSesion={Boolean(usuario)} />{" "}
      {children} <PieSitio Enlace={Link} anio={new Date().getFullYear()} />{" "}
    </div>
  );
}
