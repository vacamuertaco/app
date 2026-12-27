import Link from "next/link";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import { ImagenMarca, estiloEnlaceMarca } from "@vm/ui/diseno";

/**
 * Estructura del panel del anunciante: barra lateral (264 px) y barra superior en celular.
 * Portado de docs/design/vacamuerta-diseno/pantallas/Panel.dc.html con scripts/diseno/dc2jsx.py
 * (mismo DOM y estilos). El menú tiene «Panel de control», «Mis avisos», «Interesados» y «Mi empresa»: el
 * resto de las secciones (Pagos, Ajustes, Ayuda) llega con sus fases.
 */
export interface PropsEstructuraPanel {
  nombreCompleto: string;
  iniciales: string;
  /** Razón social (cuentas de empresa). */
  empresa?: string | null;
  /** Clase de la pantalla (CSS acotado por grupo en estilos.css). Por defecto, `p-cuenta`. */
  pantalla?: string;
  /** Ítem del menú marcado como actual (las pantallas de Publicar no marcan ninguno). */
  actual?: "panel" | "avisos" | "interesados" | "empresa" | null;
  /** Avisos no eliminados del anunciante (número junto a «Mis avisos»). */
  avisos?: number;
  /** Interesados nuevos, sin responder (número junto a «Interesados»). */
  interesados?: number;
  /** Título de la página (Panel, Mis avisos). Sin título, la página arma su propio encabezado. */
  saludo?: string;
  bajada?: ReactNode;
  accionesEncabezado?: ReactNode;
  estiloMain?: CSSProperties;
  /** Clases del <main> (las pantallas de Publicar suman `vm-p2832`). */
  claseMain?: string;
  /** Capa sobre la página (panel lateral de detalle), antes de la estructura, como en el diseño. */
  superpuesto?: ReactNode;
  children?: ReactNode;
}

const ICONO = (d: ReactNode) => (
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
    {d}
  </svg>
);

/** Secciones del menú implementadas (en el orden del diseño). El resto (Pagos…) llega con sus fases. */
const ITEMS = [
  { clave: "panel", href: "/cuenta", texto: "Panel de control", icono: ICONO(<path d="M4 20V14M10 20V9M16 20V4M2 20h20"></path>) },
  {
    clave: "avisos",
    href: "/cuenta/avisos",
    texto: "Mis avisos",
    icono: ICONO(
      <>
        <rect x="4" y="4" width="16" height="16" rx="2"></rect>
        <path d="M8 9h8M8 13h8M8 17h5"></path>
      </>,
    ),
  },
  {
    clave: "interesados",
    href: "/cuenta/interesados",
    texto: "Interesados",
    icono: ICONO(
      <>
        <rect x="3" y="5" width="18" height="14" rx="2"></rect>
        <path d="M3 7l9 6 9-6"></path>
      </>,
    ),
  },
  {
    clave: "empresa",
    href: "/cuenta/empresa",
    texto: "Mi empresa",
    icono: ICONO(
      <>
        <rect x="3" y="7" width="18" height="13" rx="2"></rect>
        <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
      </>,
    ),
  },
] as const;

export function EstructuraPanel(p: PropsEstructuraPanel) {
  /** Número junto al ítem del menú (avisos no eliminados; interesados nuevos). */
  const contador = (clave: string): number =>
    clave === "avisos" ? (p.avisos ?? 0) : clave === "interesados" ? (p.interesados ?? 0) : 0;
  return (
    <>
      <div
        className={`vm ${p.pantalla ?? "p-cuenta"}`}
        style={{
          width: "100%",
          minHeight: "100%",
          fontFamily: "var(--vm-font-body)",
          color: "var(--vm-ink)",
          background: "var(--vm-mist)",
        }}
      >
        {" "}
        {p.superpuesto}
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
aria-label="vacamuerta.co, ir al inicio"
style={{ ...estiloEnlaceMarca, alignSelf: "flex-start", padding: "0 8px", marginBottom: "8px" }}
>
<ImagenMarca variante="inverso" alto={32} />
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
              {ITEMS.map((it) => {
                const on = p.actual === it.clave;
                return (
                  <Fragment key={it.clave}>
                    <Link
                      href={it.href}
                      aria-current={on ? "page" : undefined}
                      className={on ? "pnav on vm-sb" : "pnav vm-sb"}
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
                        ...(on
                          ? { background: "var(--vm-mint)", color: "var(--vm-deep-teal)" }
                          : { color: "var(--vm-on-dark)" }),
                      }}
                    >
                      <span style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
                        {it.icono}
                        {it.texto}
                      </span>
                      {contador(it.clave) > 0 && (
                        <span
                          className="num"
                          style={{
                            minWidth: "24px",
                            height: "22px",
                            padding: "0 7px",
                            borderRadius: "999px",
                            background: "var(--vm-yellow)",
                            color: "var(--vm-ink)",
                            fontSize: "12px",
                            fontWeight: "700",
                            display: "inline-flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          {contador(it.clave)}
                        </span>
                      )}
                    </Link>{" "}
                  </Fragment>
                );
              })}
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
aria-label="vacamuerta.co, ir al inicio"
style={estiloEnlaceMarca}
>
<ImagenMarca variante="inverso" alto={28} />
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
                    {ITEMS.map((it) => (
                      <Link key={it.clave} href={it.href} aria-current={p.actual === it.clave ? "page" : undefined}>
                        {it.texto}
                        {contador(it.clave) > 0 ? ` (${contador(it.clave)})` : ""}
                      </Link>
                    ))}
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
              className={p.claseMain ?? "pmain"}
              style={
                p.estiloMain ?? {
                  padding: "32px 32px 56px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "24px",
                  maxWidth: "1180px",
                  width: "100%",
                }
              }
            >
              {" "}
              {p.saludo !== undefined && (
                <>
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
                      {p.bajada}
                    </div>{" "}
                    {p.accionesEncabezado}
                  </div>{" "}
                </>
              )}
              {p.children}
            </main>{" "}
          </div>{" "}
        </div>{" "}
      </div>
    </>
  );
}
