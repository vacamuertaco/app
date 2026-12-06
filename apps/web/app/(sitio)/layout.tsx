import type { ReactNode } from "react";
import Link from "next/link";
import { obtenerUsuario } from "@vm/db/next";
import { MAILTO_SOPORTE, RUTA_PRIVACIDAD, RUTA_TERMINOS } from "../cuenta/_lib/enlaces";

/**
 * Estructura mínima del sitio público (la home completa es de otra fase). Usa los tokens y la
 * cabecera del diseño (Main.dc.html) sin portar todavía el buscador ni el menú de categorías.
 */
export default async function LayoutSitio({ children }: { children: ReactNode }) {
  // La sesión se resuelve en servidor: el HTML inicial ya trae el estado correcto.
  const usuario = await obtenerUsuario();
  const cuenta = usuario
    ? { href: "/cuenta", etiqueta: "Mi panel" }
    : { href: "/cuenta/ingresar", etiqueta: "Ingresar" };
  return (
    <div
      className="vm"
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--vm-font-body)",
        color: "var(--vm-ink)",
        background: "var(--vm-surface)",
      }}
    >
      <header style={{ background: "var(--vm-deep-teal)" }}>
        <div
          className="vm-sb vm-w1268"
          style={{
            maxWidth: "1268px",
            margin: "0 auto",
            padding: "0 24px",
            height: "64px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
          }}
        >
          <Link
            href="/"
            className="logo"
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "800",
              fontSize: "24px",
              letterSpacing: "-0.02em",
              color: "var(--vm-on-dark)",
              textDecoration: "none",
            }}
          >
            vacamuerta<span style={{ color: "var(--vm-yellow)" }}>.co</span>
          </Link>
          <Link href={cuenta.href} className="navl" style={{ fontSize: "15px", fontWeight: "600" }}>
            {cuenta.etiqueta}
          </Link>
        </div>
      </header>
      <main id="contenido" style={{ flex: "1 0 auto" }}>
        {children}
      </main>
      <footer
        style={{
          background: "var(--vm-deep-teal)",
          color: "var(--vm-on-dark)",
        }}
      >
        <div
          className="vm-w1268"
          style={{
            maxWidth: "1268px",
            margin: "0 auto",
            padding: "24px",
            display: "flex",
            flexWrap: "wrap",
            gap: "12px 24px",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: "14px",
          }}
        >
          <p>© {new Date().getFullYear()} vacamuerta.co</p>
          <nav aria-label="Legales" style={{ display: "flex", flexWrap: "wrap", gap: "12px 24px" }}>
            <Link href={RUTA_TERMINOS} className="navl">
              Términos y condiciones
            </Link>
            <Link href={RUTA_PRIVACIDAD} className="navl">
              Política de privacidad
            </Link>
            <a href={MAILTO_SOPORTE} className="navl">
              Contacto
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
