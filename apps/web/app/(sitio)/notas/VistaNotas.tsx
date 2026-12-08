import Link from "next/link";
import { RUTA_NOTAS } from "@/lib/listados/rutas";
import { SECCIONES_NOTAS } from "@/lib/notas/filtros";
import type { TarjetaNota } from "@/lib/notas/vista";
import { TarjetaNotaVista } from "../_vistas/TarjetaNota";

export interface PropsVistaNotas {
  seccion: string;
  /** href de cada chip de sección (la URL es el filtro: compartible). */
  hrefSeccion: (slug: string) => string;
  notas: TarjetaNota[];
  /** «Mostrando 6 de 12 notas», o el mensaje del vacío o del error. */
  texto: string;
  /** href de «Mostrar más notas» o null si no hay más. */
  siguiente: string | null;
}

/**
 * Listado de notas (docs/design/vacamuerta-diseno/pantallas/Notas.dc.html). Los chips de sección y
 * «Mostrar más notas» son enlaces: el filtro y la página viven en la URL.
 */
export function VistaNotas({ seccion, hrefSeccion, notas, texto, siguiente }: PropsVistaNotas) {
  return (
    <>
      <section style={{ background: "var(--vm-deep-teal)", color: "var(--vm-on-dark)" }}>
        {" "}
        <div style={{ maxWidth: "1268px", margin: "0 auto", padding: "36px 24px 44px" }} className="vm-w1268">
          {" "}
          <nav
            aria-label="Ruta"
            style={{
              fontSize: "14px",
              color: "rgba(255,255,255,.9)",
              display: "flex",
              flexWrap: "wrap",
              gap: "8px",
              alignItems: "center",
            }}
          >
            <Link href="/" style={{ color: "var(--vm-on-dark)" }}>
              Inicio
            </Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">Notas</span>
          </nav>{" "}
          <h1
            className="h1"
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "800",
              fontSize: "40px",
              lineHeight: "1.08",
              letterSpacing: "-0.02em",
              marginTop: "14px",
            }}
          >
            Notas
          </h1>{" "}
          <p style={{ fontSize: "17px", lineHeight: "1.55", color: "rgba(255,255,255,.94)", marginTop: "10px", maxWidth: "720px" }}>
            Guías y novedades para quien vive, trabaja o se muda a la cuenca. Cuando una nota se basa en otro medio, lo
            citamos.
          </p>{" "}
        </div>{" "}
      </section>{" "}
      <main
        style={{
          maxWidth: "1268px",
          margin: "0 auto",
          padding: "40px 24px 80px",
          display: "flex",
          flexDirection: "column",
          gap: "24px",
        }}
        className="vm-w1268"
      >
        {" "}
        <nav aria-label="Filtrar por sección" className="tabs" style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          {" "}
          {SECCIONES_NOTAS.map((x) => {
            const on = x.slug === seccion;
            return (
              <Link
                key={x.slug || "todas"}
                href={hrefSeccion(x.slug)}
                scroll={false}
                aria-current={on ? "page" : undefined}
                style={{
                  height: "44px",
                  padding: "0 18px",
                  borderRadius: "999px",
                  font: "inherit",
                  fontSize: "15px",
                  fontWeight: "600",
                  cursor: "pointer",
                  display: "inline-flex",
                  alignItems: "center",
                  textDecoration: "none",
                  boxSizing: "border-box",
                  ...(on
                    ? { background: "var(--vm-deep-teal)", color: "var(--vm-on-dark)", border: "1px solid var(--vm-deep-teal)" }
                    : { background: "var(--vm-on-dark)", color: "var(--vm-deep-teal)", border: "1px solid var(--vm-line-strong)" }),
                }}
              >
                {x.etiqueta}
              </Link>
            );
          })}{" "}
        </nav>{" "}
        <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
          {texto}
        </p>{" "}
        {notas.length ? (
          <div className="g3n" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "24px" }}>
            {" "}
            {notas.map((n) => (
              <TarjetaNotaVista key={n.id} n={n} />
            ))}{" "}
          </div>
        ) : null}{" "}
        {siguiente ? (
          <div style={{ display: "flex", justifyContent: "center", marginTop: "8px" }}>
            <Link
              className="btn-g"
              href={`${RUTA_NOTAS}${siguiente}`}
              scroll={false}
              style={{
                height: "48px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                borderRadius: "8px",
                border: "1.5px solid var(--vm-deep-teal)",
                background: "var(--vm-on-dark)",
                color: "var(--vm-deep-teal)",
                font: "inherit",
                fontSize: "15px",
                fontWeight: "700",
                textDecoration: "none",
                cursor: "pointer",
                padding: "0 28px",
                boxSizing: "border-box",
              }}
            >
              Mostrar más notas
            </Link>
          </div>
        ) : null}{" "}
      </main>
    </>
  );
}
