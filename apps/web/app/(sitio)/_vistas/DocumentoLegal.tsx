import { Fragment } from "react";
import { EncabezadoPagina } from "@vm/ui/diseno";
import Link from "next/link";
import { EstructuraSitio } from "../_componentes/EstructuraSitio";

/**
 * Documentos legales (docs/design/vacamuerta-diseno/pantallas/Legal.dc.html). Títulos y secciones
 * tal cual el diseño; el texto todavía no existe y el diseño lo marca como «Borrador sujeto a
 * revisión legal» con «[Texto a redactar por la asesoría legal]» en cada sección.
 */
export const DOCUMENTOS_LEGALES = {
  terminos: {
    titulo: "Términos y condiciones",
    secciones: [
      "Quiénes somos",
      "Aceptación de los términos",
      "Cuentas y validación",
      "Publicación de avisos",
      "Tipos de aviso, precios y pagos",
      "Facturación",
      "Revisión y baja de avisos",
      "Responsabilidad del anunciante",
      "Limitación de responsabilidad",
      "Propiedad intelectual",
      "Cambios en los términos",
      "Ley aplicable y jurisdicción",
      "Contacto",
    ],
  },
  privacidad: {
    titulo: "Política de privacidad",
    secciones: [
      "Responsable de los datos",
      "Qué datos recolectamos",
      "Para qué los usamos",
      "Base legal",
      "Con quién los compartimos",
      "Postulaciones y CV",
      "Cuánto tiempo los guardamos",
      "Tus derechos",
      "Seguridad",
      "Menores de edad",
      "Cambios en esta política",
      "Contacto",
    ],
  },
  reglas: {
    titulo: "Reglas de publicación",
    secciones: [
      "Qué se puede publicar",
      "Qué no se puede publicar",
      "Avisos de empleo",
      "Avisos de inmuebles",
      "Avisos de vehículos",
      "Avisos de servicios",
      "Fotos e imágenes",
      "Precios y datos de contacto",
      "Avisos duplicados",
      "Revisión, rechazo y baja",
      "Reportes",
    ],
  },
  cookies: {
    titulo: "Política de cookies",
    secciones: [
      "Qué son las cookies",
      "Qué cookies usamos",
      "Cookies de terceros",
      "Cómo gestionarlas",
      "Cambios en esta política",
      "Contacto",
    ],
  },
} as const;

export type DocumentoLegal = keyof typeof DOCUMENTOS_LEGALES;

export function metadatosLegal(doc: DocumentoLegal) {
  return {
    title: DOCUMENTOS_LEGALES[doc].titulo,
    description: `${DOCUMENTOS_LEGALES[doc].titulo} de vacamuerta.co (borrador sujeto a revisión legal).`,
  };
}

export function PaginaLegal({ doc }: { doc: DocumentoLegal }) {
  const { titulo, secciones } = DOCUMENTOS_LEGALES[doc];
  const secs = secciones.map((t, i) => ({ t, n: i + 1, id: `s${i + 1}`, href: `#s${i + 1}` }));
  return (
    <EstructuraSitio pantalla="legal">
      <EncabezadoPagina Enlace={Link} migas={titulo} titulo={titulo}>
        <p className="num" style={{ fontSize: "15px", color: "rgba(255,255,255,.9)", marginTop: "10px" }}>
          Versión: a definir · Última actualización: a definir
        </p>{" "}
      </EncabezadoPagina>{" "}
      <main
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "40px 24px 80px",
          display: "flex",
          flexDirection: "column",
          gap: "28px",
        }}
        className="vm-w1268"
      >
        {" "}
        <div
          role="note"
          style={{
            display: "flex",
            gap: "12px",
            alignItems: "flex-start",
            padding: "16px 18px",
            borderRadius: "12px",
            border: "1.5px solid var(--vm-yellow)",
            background: "#fffaf0",
          }}
        >
          <span style={{ color: "var(--vm-warning)", display: "inline-flex" }}>
            <svg
              width="28"
              height="28"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="9"></circle>
              <path d="M12 7v6M12 16.5v.5"></path>
            </svg>
          </span>
          <div>
            <p style={{ fontSize: "16px", fontWeight: "700" }}>Borrador sujeto a revisión legal</p>
            <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", marginTop: "2px" }}>
              Esta página muestra solo la estructura de títulos. El texto lo redacta y aprueba la asesoría legal antes
              de publicar el sitio.
            </p>
          </div>
        </div>{" "}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "32px", alignItems: "flex-start" }}>
          {" "}
          <nav
            aria-label="Contenido"
            style={{
              flex: "1 1 260px",
              maxWidth: "300px",
              borderRadius: "12px",
              padding: "24px",
              background: "var(--vm-surface-alt)",
              border: "0",
              alignSelf: "flex-start",
            }}
          >
            <p
              style={{
                fontSize: "13px",
                fontWeight: "700",
                letterSpacing: ".05em",
                textTransform: "uppercase",
                color: "var(--vm-deep-teal)",
              }}
            >
              Contenido
            </p>
            <ol
              style={{
                margin: "10px 0 0",
                paddingLeft: "20px",
                display: "flex",
                flexDirection: "column",
                gap: "6px",
                fontSize: "14px",
                lineHeight: "1.45",
              }}
            >
              {secs.map((x) => (
                <Fragment key={x.id}>
                  <li>
                    <a className="lnk" href={x.href}>
                      {x.t}
                    </a>
                  </li>
                </Fragment>
              ))}
            </ol>
          </nav>{" "}
          <div style={{ flex: "999 1 560px", minWidth: "0", display: "flex", flexDirection: "column", gap: "28px" }}>
            {" "}
            {secs.map((x) => (
              <Fragment key={x.id}>
                <section id={x.id} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                  <h2
                    style={{
                      fontFamily: "var(--vm-font-display)",
                      fontWeight: "700",
                      letterSpacing: "-0.015em",
                      color: "var(--vm-deep-teal)",
                      fontSize: "22px",
                    }}
                  >
                    {x.n}. {x.t}
                  </h2>
                  <p
                    style={{
                      padding: "14px 16px",
                      border: "1px dashed var(--vm-line-strong)",
                      borderRadius: "8px",
                      background: "var(--vm-surface-alt)",
                      fontSize: "15px",
                      color: "var(--vm-slate)",
                    }}
                  >
                    [Texto a redactar por la asesoría legal]
                  </p>
                </section>
              </Fragment>
            ))}{" "}
          </div>{" "}
        </div>{" "}
      </main>{" "}
    </EstructuraSitio>
  );
}
