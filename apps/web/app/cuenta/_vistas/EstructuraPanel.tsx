import Link from "next/link";
import type { ReactNode } from "react";

/**
 * Estructura del panel del anunciante: barra lateral (264 px) y barra superior en celular.
 * Portado de docs/design/vacamuerta-diseno/pantallas/Panel.dc.html con scripts/diseno/dc2jsx.py
 * (mismo DOM y estilos). En esta fase el menú solo tiene «Panel de control»: el resto de las
 * secciones (Mis avisos, Interesados, Mi empresa, Pagos, Ajustes, Ayuda) llega con sus tickets.
 */
export interface PropsEstructuraPanel {
  nombreCompleto: string;
  iniciales: string;
  /** Razón social (cuentas de empresa). */
  empresa?: string | null;
  saludo: string;
  children?: ReactNode;
}

export function EstructuraPanel(p: PropsEstructuraPanel) {
  return (
    <>
      <div
        className="vm p-cuenta"
        style={{
          width: "100%",
          minHeight: "100%",
          fontFamily: "var(--vm-font-body)",
          color: "var(--vm-ink)",
          background: "var(--vm-mist)",
        }}
      >
        {" "}
        {/* Alto mínimo: el diseño usa 1180 px por su contenido; acá, la ventana. */}
        <div className="shell" style={{ display: "flex", alignItems: "stretch", minHeight: "100vh" }}>
          {/* BARRA LATERAL */}{" "}
          <aside
            className="side"
            aria-label="Menú de la cuenta"
            style={{
              flex: "0 0 264px",
              background: "var(--vm-deep-teal)",
              color: "var(--vm-on-dark)",
              display: "flex",
              flexDirection: "column",
              padding: "24px 16px",
            }}
          >
            {" "}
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
                padding: "0 8px",
              }}
            >
              vacamuerta<span style={{ color: "var(--vm-yellow)" }}>.co</span>
            </Link>{" "}
            <p
              style={{
                fontSize: "11px",
                fontWeight: "700",
                letterSpacing: ".08em",
                textTransform: "uppercase",
                color: "var(--vm-mint)",
                padding: "4px 8px 0",
              }}
            >
              Cuenta de anunciante
            </p>{" "}
            <div
              style={{
                marginTop: "20px",
                display: "flex",
                gap: "12px",
                alignItems: "center",
                padding: "12px",
                borderRadius: "12px",
                background: "rgba(255,255,255,.07)",
              }}
            >
              {" "}
              <span
                aria-hidden="true"
                style={{
                  flex: "0 0 40px",
                  height: "40px",
                  borderRadius: "50%",
                  background: "var(--vm-mint)",
                  color: "var(--vm-deep-teal)",
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "800",
                  fontSize: "15px",
                  display: "inline-flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                {p.iniciales}
              </span>{" "}
              <div style={{ minWidth: "0" }}>
                <p style={{ fontSize: "15px", fontWeight: "700" }}>{p.nombreCompleto}</p>
                {p.empresa && <p style={{ fontSize: "13px", color: "rgba(255,255,255,.82)" }}>{p.empresa}</p>}
              </div>{" "}
            </div>{" "}
            <nav
              aria-label="Secciones de la cuenta"
              style={{
                marginTop: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              {" "}
              <Link
                href="/cuenta"
                aria-current="page"
                className="pnav on vm-sb"
                style={{
                  minHeight: "44px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  padding: "0 12px",
                  borderRadius: "8px",
                  textDecoration: "none",
                  fontSize: "15px",
                  fontWeight: "600",
                  background: "var(--vm-mint)",
                  color: "var(--vm-deep-teal)",
                }}
              >
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "12px",
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M4 20V14M10 20V9M16 20V4M2 20h20"></path>
                  </svg>
                  Panel de control
                </span>
              </Link>{" "}
            </nav>{" "}
            <div
              style={{
                marginTop: "auto",
                paddingTop: "16px",
                borderTop: "1px solid rgba(255,255,255,.14)",
                display: "flex",
                flexDirection: "column",
                gap: "4px",
              }}
            >
              {" "}
              <Link
                href="/"
                className="pnav"
                style={{
                  minHeight: "44px",
                  display: "flex",
                  alignItems: "center",
                  gap: "12px",
                  padding: "0 12px",
                  borderRadius: "8px",
                  color: "var(--vm-on-dark)",
                  textDecoration: "none",
                  fontSize: "15px",
                  fontWeight: "600",
                }}
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 11l9-7 9 7"></path>
                  <path d="M5 10v10h14V10"></path>
                </svg>
                Ver el sitio
              </Link>{" "}
              <form action="/auth/salir" method="post" style={{ display: "flex", flexDirection: "column" }}>
                <button
                  type="submit"
                  className="pnav"
                  style={{
                    minHeight: "44px",
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    padding: "0 12px",
                    borderRadius: "8px",
                    color: "var(--vm-on-dark)",
                    textDecoration: "none",
                    fontSize: "15px",
                    fontWeight: "600",
                    width: "100%",
                    border: "0",
                    background: "none",
                    fontFamily: "inherit",
                    cursor: "pointer",
                    textAlign: "left",
                  }}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"></path>
                  </svg>
                  Cerrar sesión
                </button>
              </form>{" "}
            </div>{" "}
          </aside>{" "}
          {/* CONTENIDO */}{" "}
          <div
            style={{
              flex: "1 1 auto",
              minWidth: "0",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* BARRA SUPERIOR EN CELULAR */}{" "}
            <header className="only-mob" style={{ background: "var(--vm-deep-teal)" }}>
              {" "}
              <div
                style={{
                  height: "64px",
                  padding: "0 16px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "12px",
                  flexWrap: "nowrap",
                }}
                className="vm-sb"
              >
                {" "}
                <Link
                  href="/"
                  className="logo"
                  style={{
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    fontSize: "20px",
                    color: "var(--vm-on-dark)",
                    textDecoration: "none",
                  }}
                >
                  vacamuerta
                  <span style={{ color: "var(--vm-yellow)" }}>.co</span>
                </Link>{" "}
                <details className="mnav">
                  {" "}
                  <summary
                    aria-label="Abrir menú de la cuenta"
                    style={{
                      width: "44px",
                      height: "44px",
                      borderRadius: "8px",
                      border: "1px solid rgba(255,255,255,.35)",
                      color: "var(--vm-on-dark)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      aria-hidden="true"
                    >
                      <path d="M4 7h16M4 12h16M4 17h16"></path>
                    </svg>
                  </summary>{" "}
                  <nav className="mnav-panel" aria-label="Secciones de la cuenta">
                    {" "}
                    <Link href="/cuenta" aria-current="page">
                      Panel de control
                    </Link>
                    <Link
                      href="/"
                      style={{
                        borderTop: "1px solid rgba(255,255,255,.14)",
                        borderRadius: "0",
                        marginTop: "4px",
                      }}
                    >
                      Ver el sitio
                    </Link>
                    <form action="/auth/salir" method="post">
                      <button type="submit" className="vm-boton-menu">
                        Cerrar sesión
                      </button>
                    </form>{" "}
                  </nav>{" "}
                </details>{" "}
              </div>{" "}
            </header>{" "}
            <main
              className="pmain"
              style={{
                padding: "32px 32px 56px",
                display: "flex",
                flexDirection: "column",
                gap: "24px",
                maxWidth: "1180px",
                width: "100%",
              }}
            >
              {" "}
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "flex-end",
                  justifyContent: "space-between",
                  gap: "16px",
                }}
                className="vm-sb"
              >
                {" "}
                <div>
                  {" "}
                  <h1
                    className="h1"
                    style={{
                      fontFamily: "var(--vm-font-display)",
                      fontWeight: "800",
                      fontSize: "38px",
                      letterSpacing: "-0.02em",
                    }}
                  >
                    {p.saludo}
                  </h1>{" "}
                </div>{" "}
              </div>{" "}
              {p.children}
            </main>{" "}
          </div>{" "}
        </div>{" "}
      </div>
    </>
  );
}
