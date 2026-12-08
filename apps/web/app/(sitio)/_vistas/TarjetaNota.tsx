import Link from "next/link";
import type { ImagenNota, TarjetaNota } from "@/lib/notas/vista";

/**
 * Bloque de imagen de una nota (div con fondo, como el diseño). Con foto lleva role=img y su texto
 * alternativo; sin foto el degradé es decorativo y queda oculto para lectores de pantalla.
 */
export function ImagenNotaBloque({ imagen, style }: { imagen: ImagenNota; style: React.CSSProperties }) {
  return imagen.alt ? (
    <div role="img" aria-label={imagen.alt} className="nimg" style={{ ...style, backgroundImage: imagen.fondo }}></div>
  ) : (
    <div aria-hidden="true" className="nimg" style={{ ...style, backgroundImage: imagen.fondo }}></div>
  );
}

/** Tarjeta `.ncard` de Main.dc.html, Notas.dc.html y FichaNota.dc.html (Notas relacionadas). */
export function TarjetaNotaVista({ n }: { n: TarjetaNota }) {
  return (
    <article className="ncard">
      <ImagenNotaBloque imagen={n.imagen} style={{ aspectRatio: "16 / 9" }} />
      <div style={{ padding: "18px 20px 20px", display: "flex", flexDirection: "column", gap: "8px", flex: "1" }}>
        <p style={{ fontSize: "13px", fontWeight: "700", color: "var(--vm-teal)" }}>{n.meta}</p>
        <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "19px", lineHeight: "1.3" }}>
          <Link className="ntxt stretch" href={n.href}>
            {n.titulo}
          </Link>
        </h3>
        <p style={{ fontSize: "15px", lineHeight: "1.5", color: "var(--vm-slate)" }}>{n.bajada}</p>
        <div
          className="num"
          style={{
            marginTop: "auto",
            paddingTop: "10px",
            borderTop: "1px solid var(--vm-on-dark-muted)",
            display: "flex",
            flexDirection: "column",
            gap: "2px",
            fontSize: "13px",
            color: "var(--vm-slate)",
          }}
        >
          <span>{n.fechas}</span>
          <span>{n.fuente}</span>
        </div>
      </div>
    </article>
  );
}
