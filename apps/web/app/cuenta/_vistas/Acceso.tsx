import Link from "next/link";
import { TarjetaAcceso, type PropsTarjetaAcceso } from "./TarjetaAcceso";

/**
 * Acceso (ingresar / crear cuenta). Portado de docs/design/vacamuerta-diseno/pantallas/Acceso.dc.html
 * con scripts/diseno/dc2jsx.py: mismo DOM y estilos. La parte estática (cabecera y panel de marca)
 * es Server Component; la tarjeta con los formularios es de cliente.
 */
export function Acceso(props: PropsTarjetaAcceso) {
  return (
    <div
      className="vm p-cuenta"
      data-fondo="niebla"
      style={{
        width: "100%",
        minHeight: "100%",
        fontFamily: "var(--vm-font-body)",
        color: "var(--vm-ink)",
        background: "var(--vm-mist)",
      }}
    >
      {" "}
      <header style={{ background: "var(--vm-deep-teal)" }}>
        {" "}
        <div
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
          className="vm-sb vm-w1268"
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
            }}
          >
            vacamuerta<span style={{ color: "var(--vm-yellow)" }}>.co</span>
          </Link>{" "}
          <Link
            href="/"
            className="navl"
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              fontSize: "15px",
              fontWeight: "600",
            }}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M19 12H5M11 6l-6 6 6 6"></path>
            </svg>
            Volver al sitio
          </Link>{" "}
        </div>{" "}
      </header>{" "}
      <div className="split" style={{ display: "flex", flexWrap: "wrap", minHeight: "900px" }}>
        {" "}
        {/* PANEL DE MARCA */}{" "}
        <section
          className="hero-bg brand"
          style={{
            flex: "1 1 520px",
            position: "relative",
            color: "var(--vm-on-dark)",
            display: "flex",
            alignItems: "center",
            overflow: "hidden",
          }}
        >
          {" "}
          <div
            aria-hidden="true"
            style={{
              position: "absolute",
              inset: "0",
              background: "linear-gradient(180deg, rgba(4,47,52,.94) 0%, rgba(4,47,52,.9) 55%, rgba(4,47,52,.82) 100%)",
            }}
          ></div>{" "}
          <div className="brand-in" style={{ position: "relative", padding: "64px", maxWidth: "620px" }}>
            {" "}
            <p
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "8px",
                fontSize: "13px",
                fontWeight: "700",
                letterSpacing: ".06em",
                textTransform: "uppercase",
                color: "var(--vm-mint)",
              }}
            >
              <span
                aria-hidden="true"
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "50%",
                  background: "var(--vm-yellow)",
                }}
              ></span>
              Cuenta de anunciante
            </p>{" "}
            <h1
              className="h1 hero-txt"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "46px",
                lineHeight: "1.06",
                letterSpacing: "-0.02em",
                marginTop: "16px",
              }}
            >
              Publicá y gestioná tus avisos en un solo lugar.
            </h1>{" "}
            <p
              className="hero-txt"
              style={{
                fontSize: "17px",
                lineHeight: "1.55",
                color: "rgba(255,255,255,.92)",
                marginTop: "16px",
              }}
            >
              Con tu cuenta administrás tus avisos de todas las categorías, recibís a los interesados y llevás el
              control de tus pagos.
            </p>{" "}
            <ol
              className="brand-list"
              style={{
                listStyle: "none",
                margin: "28px 0 0",
                padding: "0",
                display: "flex",
                flexDirection: "column",
                gap: "16px",
              }}
            >
              {" "}
              <li
                style={{
                  display: "flex",
                  gap: "14px",
                  alignItems: "flex-start",
                  fontSize: "15px",
                  lineHeight: "1.5",
                }}
              >
                <span
                  className="num"
                  style={{
                    flex: "0 0 28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "var(--vm-mint)",
                    color: "var(--vm-deep-teal)",
                    fontWeight: "700",
                    fontSize: "14px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  1
                </span>
                Publicá en Empleos, Inmuebles, Vehículos o Servicios.
              </li>{" "}
              <li
                style={{
                  display: "flex",
                  gap: "14px",
                  alignItems: "flex-start",
                  fontSize: "15px",
                  lineHeight: "1.5",
                }}
              >
                <span
                  className="num"
                  style={{
                    flex: "0 0 28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "var(--vm-mint)",
                    color: "var(--vm-deep-teal)",
                    fontWeight: "700",
                    fontSize: "14px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  2
                </span>
                Mirá el estado de cada aviso: activo o pausado.
              </li>{" "}
              <li
                style={{
                  display: "flex",
                  gap: "14px",
                  alignItems: "flex-start",
                  fontSize: "15px",
                  lineHeight: "1.5",
                }}
              >
                <span
                  className="num"
                  style={{
                    flex: "0 0 28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "var(--vm-mint)",
                    color: "var(--vm-deep-teal)",
                    fontWeight: "700",
                    fontSize: "14px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  3
                </span>
                Respondé a los interesados por email o WhatsApp desde tu panel.
              </li>{" "}
              <li
                style={{
                  display: "flex",
                  gap: "14px",
                  alignItems: "flex-start",
                  fontSize: "15px",
                  lineHeight: "1.5",
                }}
              >
                <span
                  className="num"
                  style={{
                    flex: "0 0 28px",
                    height: "28px",
                    borderRadius: "50%",
                    background: "var(--vm-mint)",
                    color: "var(--vm-deep-teal)",
                    fontWeight: "700",
                    fontSize: "14px",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  4
                </span>
                Los avisos Simple son gratis. Destacado y Premium se pagan una sola vez por aviso.
              </li>{" "}
            </ol>{" "}
            <p
              className="brand-list"
              style={{
                marginTop: "28px",
                paddingTop: "20px",
                borderTop: "1px solid rgba(255,255,255,.2)",
                fontSize: "15px",
                color: "rgba(255,255,255,.92)",
              }}
            >
              ¿Solo querés buscar o consultar avisos?{" "}
              <strong style={{ color: "var(--vm-on-dark)" }}>No necesitás cuenta.</strong>{" "}
              <Link href="/" style={{ color: "var(--vm-yellow)", fontWeight: "600" }}>
                Ir a buscar
              </Link>
            </p>{" "}
          </div>{" "}
        </section>{" "}
        {/* FORMULARIO */}{" "}
        <section
          style={{
            flex: "1 1 520px",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "center",
            padding: "56px 24px",
          }}
        >
          {" "}
          <div
            style={{
              width: "100%",
              maxWidth: "460px",
              background: "var(--vm-on-dark)",
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "16px",
              boxShadow: "0 10px 40px rgba(4,47,52,.10)",
              padding: "28px",
            }}
          >
            {" "}
            <TarjetaAcceso {...props} />
          </div>{" "}
        </section>{" "}
      </div>{" "}
    </div>
  );
}
