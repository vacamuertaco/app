import Link from "next/link";
import { RUTA_NOTAS } from "@/lib/listados/rutas";
import type { FichaNota, TarjetaNota } from "@/lib/notas/vista";
import { ImagenNotaBloque, TarjetaNotaVista } from "../../_vistas/TarjetaNota";

const sFuente = { color: "var(--vm-ink)" } as const;

/**
 * Ficha de una nota (docs/design/vacamuerta-diseno/pantallas/FichaNota.dc.html). El cuerpo es HTML
 * saneado (lista blanca, sin atributos). Sin foto, no hay figura: el diseño solo la dibuja con imagen.
 */
export function VistaFichaNota({ n, relacionadas }: { n: FichaNota; relacionadas: TarjetaNota[] }) {
  const fuente = n.fuenteUrl ? (
    <a className="lnk" href={n.fuenteUrl} rel="noopener noreferrer nofollow" target="_blank">
      {n.fuenteNombre}
    </a>
  ) : null;
  return (
    <>
      <div id="inicio-nota"></div>{" "}
      <article>
        {" "}
        <header style={{ maxWidth: "880px", margin: "0 auto", padding: "32px 24px 0" }}>
          {" "}
          <nav
            aria-label="Ruta"
            style={{ fontSize: "14px", color: "var(--vm-slate)", display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}
          >
            <Link href="/" className="lnk">
              Inicio
            </Link>
            <span aria-hidden="true">›</span>
            <Link href={RUTA_NOTAS} className="lnk">
              Notas
            </Link>
            <span aria-hidden="true">›</span>
            <span aria-current="page">{n.seccion}</span>
          </nav>{" "}
          <p
            style={{
              marginTop: "20px",
              fontSize: "13px",
              fontWeight: "700",
              letterSpacing: ".05em",
              textTransform: "uppercase",
              color: "var(--vm-teal)",
            }}
          >
            {n.meta}
          </p>{" "}
          <h1
            className="h1"
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "800",
              fontSize: "42px",
              lineHeight: "1.1",
              letterSpacing: "-0.02em",
              color: "var(--vm-deep-teal)",
              marginTop: "8px",
            }}
          >
            {n.titulo}
          </h1>{" "}
          <p style={{ fontSize: "20px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "14px" }}>{n.bajada}</p>{" "}
          <div
            className="num"
            style={{
              marginTop: "18px",
              padding: "14px 0",
              borderTop: "1px solid var(--vm-on-dark-muted)",
              borderBottom: "1px solid var(--vm-on-dark-muted)",
              display: "flex",
              flexWrap: "wrap",
              gap: "6px 20px",
              fontSize: "14px",
              color: "var(--vm-slate)",
            }}
          >
            {" "}
            <span>
              <time>{`Publicado el ${n.pub}`}</time>
            </span>
            <span>
              <time>{`Actualizado el ${n.upd}`}</time>
            </span>{" "}
            <span>Fuente: {fuente ?? <strong style={sFuente}>{n.fuenteNombre}</strong>}</span>{" "}
          </div>{" "}
        </header>{" "}
        {n.imagen.alt ? (
          <figure style={{ maxWidth: "1080px", margin: "28px auto 0", padding: "0 24px" }}>
            {" "}
            <ImagenNotaBloque imagen={n.imagen} style={{ aspectRatio: "16 / 8", borderRadius: "16px", overflow: "hidden" }} />{" "}
            <figcaption style={{ marginTop: "8px", fontSize: "13px", color: "var(--vm-slate)" }}>
              {`${n.imagen.alt}.${n.credito ? ` ${n.credito}` : ""}`}
            </figcaption>{" "}
          </figure>
        ) : null}{" "}
        <div
          style={{
            maxWidth: "720px",
            margin: "0 auto",
            padding: "32px 24px 0",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          {" "}
          <div className="vm-cuerpo-nota" dangerouslySetInnerHTML={{ __html: n.cuerpoHtml }} />{" "}
          <div
            style={{ marginTop: "12px", padding: "16px 18px", borderRadius: "12px", background: "var(--vm-mist)", fontSize: "15px", lineHeight: "1.55" }}
          >
            {" "}
            <p>
              <strong>Fuente:</strong>{" "}
              {fuente ? (
                <>
                  {fuente}. Escribimos esta nota con nuestras palabras a partir de esa fuente.
                </>
              ) : (
                <>{`${n.fuenteNombre}.`}</>
              )}
            </p>{" "}
            <p className="num" style={{ marginTop: "4px", color: "var(--vm-slate)" }}>
              {`Publicado el ${n.pub} · Actualizado el ${n.upd}`}
            </p>{" "}
          </div>{" "}
        </div>{" "}
      </article>{" "}
      <section aria-labelledby={relacionadas.length ? "h-rel" : undefined} style={{ maxWidth: "1268px", margin: "0 auto", padding: "56px 24px 80px" }} className="vm-w1268">
        {" "}
        {relacionadas.length ? (
          <>
            <h2 id="h-rel" style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "26px", color: "var(--vm-deep-teal)" }}>
              Notas relacionadas
            </h2>{" "}
            <div className="g3n" style={{ marginTop: "20px", display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "24px" }}>
              {" "}
              {relacionadas.map((r) => (
                <TarjetaNotaVista key={r.id} n={r} />
              ))}{" "}
            </div>{" "}
          </>
        ) : null}
        <Link
          className="btn-g"
          href={RUTA_NOTAS}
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
            marginTop: "28px",
          }}
        >
          Ver todas las notas
        </Link>{" "}
      </section>
    </>
  );
}
