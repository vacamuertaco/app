import Link from "next/link";
import type { Metadata } from "next";
import { EncabezadoPagina } from "@vm/ui/diseno";
import { msgCon } from "@vm/validacion";
import { leerDiasSimple } from "@/lib/avisos/vigencia";
import { EstructuraSitio } from "../_componentes/EstructuraSitio";

export const metadata: Metadata = {
  title: "Cómo funciona",
  description: "Buscar es gratis y no necesitás cuenta. Para publicar, creás una cuenta y validás tu email.",
};

/** Cómo funciona (docs/design/vacamuerta-diseno/pantallas/ComoFunciona.dc.html). */
export default async function ComoFunciona() {
  // T109: el Simple dura lo que diga BackOffice › Configuración (se refresca al cambiarlo).
  const diasSimple = await leerDiasSimple();
  return (
    <EstructuraSitio pantalla="como-funciona">
      <EncabezadoPagina Enlace={Link} migas="Cómo funciona" titulo="Cómo funciona vacamuerta.co">
        <p
          style={{
            fontSize: "17px",
            lineHeight: "1.55",
            color: "rgba(255,255,255,.94)",
            marginTop: "10px",
            maxWidth: "720px",
          }}
        >
          Buscar es gratis y no necesitás cuenta. Para publicar, creás una cuenta y validás tu email.
        </p>{" "}
      </EncabezadoPagina>{" "}
      <main
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "56px 24px 80px",
          display: "flex",
          flexDirection: "column",
          gap: "56px",
        }}
        className="vm-w1268"
      >
        {" "}
        <div className="g4" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "24px" }}>
          {" "}
          <section
            aria-labelledby="h-busca"
            style={{
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              padding: "24px",
              background: "var(--vm-surface-alt)",
            }}
          >
            <h2
              id="h-busca"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
                fontSize: "24px",
              }}
            >
              Si buscás
            </h2>
            <ol
              style={{
                listStyle: "none",
                margin: "20px 0 0",
                padding: "0",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  1
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>
                    Elegí la categoría y la zona
                  </p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    Empleos, inmuebles, vehículos o servicios, en la localidad que te sirva.
                  </p>
                </div>
              </li>{" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  2
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>Filtrá los resultados</p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    Usá los filtros para quedarte con lo que te interesa. Podés quitar cualquiera con un toque.
                  </p>
                </div>
              </li>{" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  3
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>
                    Abrí la ficha y contactá
                  </p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    Postulate, consultá o pedí presupuesto desde el formulario del aviso.
                  </p>
                </div>
              </li>{" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  4
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>
                    Cuidate al cerrar el trato
                  </p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    No adelantes dinero sin ver lo que comprás o alquilás. Si algo no te cierra, reportá el aviso.
                  </p>
                </div>
              </li>{" "}
            </ol>{" "}
            <Link
              className="btn-g"
              href="/empleo/ofertas/"
              style={{
                height: "48px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 22px",
                borderRadius: "8px",
                border: "1.5px solid var(--vm-deep-teal)",
                background: "var(--vm-on-dark)",
                color: "var(--vm-deep-teal)",
                font: "inherit",
                fontSize: "15px",
                fontWeight: "700",
                textDecoration: "none",
                cursor: "pointer",
                marginTop: "20px",
              }}
            >
              Empezar a buscar
            </Link>
          </section>{" "}
          <section
            aria-labelledby="h-publica"
            style={{
              border: "1px solid var(--vm-on-dark-muted)",
              borderRadius: "12px",
              padding: "24px",
              background: "var(--vm-surface-alt)",
            }}
          >
            <h2
              id="h-publica"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                letterSpacing: "-0.015em",
                color: "var(--vm-deep-teal)",
                fontSize: "24px",
              }}
            >
              Si publicás
            </h2>
            <ol
              style={{
                listStyle: "none",
                margin: "20px 0 0",
                padding: "0",
                display: "flex",
                flexDirection: "column",
                gap: "14px",
              }}
            >
              {" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  1
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>
                    Creá tu cuenta y validá el email
                  </p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    Te mandamos un link de activación. Podés publicar como persona o como empresa.
                  </p>
                </div>
              </li>{" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  2
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>Cargá el aviso</p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    Elegí la categoría y completá el formulario. Podés guardar un borrador.
                  </p>
                </div>
              </li>{" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  3
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>Elegí el tipo de aviso</p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    {msgCon("simpleComoFuncionaPaso", { n: diasSimple })} Destacado y Premium se pagan con Mercado Pago.
                  </p>
                </div>
              </li>{" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  4
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>Se publica al instante</p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    El aviso se publica apenas lo terminás. Si lo destacás, se publica con el destaque apenas Mercado
                    Pago aprueba el pago.
                  </p>
                </div>
              </li>{" "}
              <li style={{ display: "flex", gap: "16px", alignItems: "flex-start" }}>
                <span
                  aria-hidden="true"
                  className="num"
                  style={{
                    flex: "0 0 36px",
                    height: "36px",
                    borderRadius: "50%",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  5
                </span>
                <div>
                  <p style={{ fontSize: "16px", fontWeight: "700", color: "var(--vm-ink)" }}>Respondé desde tu panel</p>
                  <p style={{ lineHeight: "1.65", color: "var(--vm-slate)", fontSize: "15px", marginTop: "2px" }}>
                    Ahí ves los contactos, los pagos y el estado de cada aviso.
                  </p>
                </div>
              </li>{" "}
            </ol>{" "}
            <Link
              className="btn-y"
              href="/cuenta/crear"
              style={{
                height: "48px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "0 22px",
                border: "0",
                borderRadius: "8px",
                background: "var(--vm-yellow)",
                color: "var(--vm-ink)",
                font: "inherit",
                fontSize: "15px",
                fontWeight: "700",
                textDecoration: "none",
                cursor: "pointer",
                marginTop: "20px",
              }}
            >
              Publicar un aviso
            </Link>
          </section>{" "}
        </div>{" "}
        <section id="planes" aria-labelledby="h-planes">
          <h2
            id="h-planes"
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "700",
              fontSize: "28px",
              letterSpacing: "-0.015em",
              color: "var(--vm-deep-teal)",
            }}
          >
            Planes
          </h2>
          <p style={{ fontSize: "16px", lineHeight: "1.65", color: "var(--vm-slate)", marginTop: "6px" }}>
            Precios por aviso. Destacado y Premium se pagan una sola vez con Mercado Pago (dinero en cuenta, débito o
            crédito). Al vencer el destaque, el aviso vuelve a Simple y sigue publicado; te avisamos por email 3 días
            antes. La factura te la enviamos por email.
          </p>{" "}
          <div
            className="g4"
            style={{
              marginTop: "24px",
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: "20px",
            }}
          >
            {" "}
            <article
              style={{
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                border: "1px solid var(--vm-on-dark-muted)",
              }}
            >
              <h3
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  color: "var(--vm-ink)",
                  fontSize: "22px",
                }}
              >
                Simple
              </h3>
              <p
                className="num"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "800",
                  fontSize: "32px",
                  color: "var(--vm-deep-teal)",
                }}
              >
                $ 0
              </p>
              <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
                {msgCon("simpleDiasDesdePublicacion", { n: diasSimple })}
              </p>
              <ul
                style={{
                  margin: "6px 0 0",
                  paddingLeft: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  fontSize: "15px",
                  lineHeight: "1.5",
                }}
              >
                <li>Aparece en los resultados</li>
                <li>Recibís contactos y postulaciones</li>
                <li>Se publica al instante</li>
              </ul>
            </article>{" "}
            <article
              style={{
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                border: "1px solid var(--vm-line-strong)",
                boxShadow: "0 4px 20px rgba(4,47,52,.06)",
              }}
            >
              <h3
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  color: "var(--vm-ink)",
                  fontSize: "22px",
                }}
              >
                Destacado
              </h3>
              <p
                className="num"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "800",
                  fontSize: "32px",
                  color: "var(--vm-deep-teal)",
                }}
              >
                $ 18.000
              </p>
              <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
                30 días desde la publicación del destaque · pago único
              </p>
              <ul
                style={{
                  margin: "6px 0 0",
                  paddingLeft: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  fontSize: "15px",
                  lineHeight: "1.5",
                }}
              >
                <li>Todo lo de Simple</li>
                <li>Arriba de los avisos Simple, con etiqueta</li>
                <li>Se publica apenas se aprueba el pago</li>
              </ul>
            </article>{" "}
            <article
              style={{
                borderRadius: "12px",
                background: "var(--vm-on-dark)",
                padding: "24px",
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                border: "1.5px solid var(--vm-yellow)",
                boxShadow: "0 4px 20px rgba(4,47,52,.08)",
              }}
            >
              <h3
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "700",
                  color: "var(--vm-ink)",
                  fontSize: "22px",
                }}
              >
                Premium
              </h3>
              <p
                className="num"
                style={{
                  fontFamily: "var(--vm-font-display)",
                  fontWeight: "800",
                  fontSize: "32px",
                  color: "var(--vm-deep-teal)",
                }}
              >
                $ 45.000
              </p>
              <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
                30 días desde la publicación del destaque · pago único
              </p>
              <ul
                style={{
                  margin: "6px 0 0",
                  paddingLeft: "20px",
                  display: "flex",
                  flexDirection: "column",
                  gap: "6px",
                  fontSize: "15px",
                  lineHeight: "1.5",
                }}
              >
                <li>Todo lo de Destacado</li>
                <li>Primeros en los resultados, con borde y etiqueta</li>
                <li>Lugar en la Home, en Oportunidades destacadas</li>
              </ul>
            </article>{" "}
          </div>{" "}
          <p style={{ fontSize: "14px", color: "var(--vm-slate)", marginTop: "16px" }}>
            Podés destacar un aviso al publicarlo o después, desde Mis avisos. ¿Dudas? Mirá las&#32;
            <Link href="/preguntas-frecuentes" className="lnk">
              preguntas frecuentes
            </Link>
            .
          </p>{" "}
        </section>{" "}
      </main>
    </EstructuraSitio>
  );
}
