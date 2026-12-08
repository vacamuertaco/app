import Link from "next/link";
import { EstructuraPanel, type PropsEstructuraPanel } from "./EstructuraPanel";

/**
 * Aviso publicado (AvisoPublicado.dc.html, variante «simple»). Mismo DOM y estilos que el diseño.
 * Cambios declarados:
 * - Sin «Ver mi aviso» ni el enlace para compartir: la ficha pública llega en la Fase 4.
 * - Sin pagos (Fase 6): si se eligió Destacado o Premium se aclara que el destaque se activa cuando
 *   haya pagos, y el texto de «¿Querés que lo vean más personas?» no habla de Mercado Pago ([PROPUESTA]).
 */

export interface PropsAvisoPublicado {
  barra: Omit<PropsEstructuraPanel, "children" | "actual" | "pantalla">;
  aviso: { titulo: string; codigo: string; donde: string; iniciales: string };
  /** Tipo elegido si no es Simple (queda pendiente de pago). */
  elegido: string | null;
  precios: { destacado: string; premium: string; dias: number };
}

const BY =
  "min-height: 48px; display: inline-flex; align-items: center; justify-content: center; padding: 0 22px; border-radius: 8px; font-size: 15px; font-weight: 700; text-decoration: none; ";
const Y = { ...estilo(BY + "background: var(--vm-yellow); color: var(--vm-ink);") };
const G = { ...estilo(BY + "border: 1.5px solid var(--vm-deep-teal); background: var(--vm-on-dark); color: var(--vm-deep-teal);") };

function estilo(s: string): React.CSSProperties {
  const o: Record<string, string> = {};
  for (const d of s.split(";")) {
    const i = d.indexOf(":");
    if (i < 0) continue;
    const k = d.slice(0, i).trim().replace(/-([a-z])/g, (_, c: string) => c.toUpperCase());
    o[k] = d.slice(i + 1).trim();
  }
  return o as React.CSSProperties;
}

export function VistaAvisoPublicado(p: PropsAvisoPublicado) {
  const texto = p.elegido
    ? `Lo publicamos al instante como Simple: es gratis y no vence. Guardamos que elegiste ${p.elegido}: el destaque se activa cuando habilitemos los pagos y te avisamos por email.`
    : "Lo publicamos al instante como Simple: es gratis y no vence. Te avisamos por email cada vez que alguien se interese.";
  return (
    <EstructuraPanel
      {...p.barra}
      pantalla="p-aviso-publicado"
      actual="avisos"
      estiloMain={{
        padding: "32px 32px 56px",
        display: "flex",
        flexDirection: "column",
        gap: "24px",
        maxWidth: "1180px",
        width: "100%",
      }}
    >
      {" "}
      <div style={{ maxWidth: "760px", width: "100%", display: "flex", flexDirection: "column", gap: "20px" }}>
        {" "}
        <section
          style={{
            background: "var(--vm-on-dark)",
            border: "1px solid var(--vm-on-dark-muted)",
            borderRadius: "12px",
            padding: "32px",
            display: "flex",
            flexDirection: "column",
            gap: "18px",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "50%",
              background: "var(--vm-mint)",
              color: "var(--vm-deep-teal)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
              fontWeight: "800",
            }}
          >
            ✓
          </span>
          <h1
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "800",
              fontSize: "34px",
              letterSpacing: "-0.02em",
              margin: "0",
            }}
            className="vm-fs34"
          >
            ¡Tu aviso ya está publicado!
          </h1>
          <p style={{ fontSize: "17px", lineHeight: "1.55", margin: "0" }}>{texto}</p>
          <div
            style={{
              display: "flex",
              gap: "14px",
              padding: "16px",
              borderRadius: "12px",
              background: "var(--vm-surface-alt)",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                flex: "0 0 64px",
                height: "64px",
                borderRadius: "10px",
                background: "var(--vm-teal)",
                color: "var(--vm-on-dark)",
                fontFamily: "var(--vm-font-display)",
                fontWeight: "800",
                fontSize: "20px",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              {p.aviso.iniciales}
            </span>
            <div style={{ minWidth: "0", display: "flex", flexDirection: "column", gap: "4px" }}>
              <span
                style={{
                  height: "24px",
                  padding: "0 9px",
                  borderRadius: "4px",
                  fontSize: "12px",
                  fontWeight: "700",
                  display: "inline-flex",
                  alignItems: "center",
                  whiteSpace: "nowrap",
                  color: "var(--vm-slate)",
                  background: "var(--vm-mist)",
                  alignSelf: "flex-start",
                }}
              >
                Simple · no vence
              </span>
              <p style={{ margin: "0", fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px" }}>
                {p.aviso.titulo}
              </p>
              <p className="num" style={{ margin: "0", fontSize: "13px", color: "var(--vm-slate)" }}>
                <code style={{ fontFamily: "var(--vm-font-mono)", color: "var(--vm-deep-teal)" }}>
                  Publicación #{p.aviso.codigo}
                </code>{" "}
                · {p.aviso.donde}
              </p>
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
            <Link href="/cuenta/avisos" style={Y}>
              Ir a Mis avisos
            </Link>
            <Link href="/cuenta/publicar" style={G}>
              Publicar otro aviso
            </Link>
          </div>
        </section>
        <section
          aria-labelledby="h-up"
          style={{
            background: "var(--vm-on-dark)",
            border: "1px solid var(--vm-on-dark-muted)",
            borderRadius: "12px",
            padding: "22px",
            display: "grid",
            gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
            gap: "14px",
          }}
          className="g2a"
        >
          <h2
            id="h-up"
            style={{
              fontFamily: "var(--vm-font-display)",
              fontWeight: "700",
              fontSize: "22px",
              margin: "0",
              gridColumn: "1 / -1",
            }}
          >
            ¿Querés que lo vean más personas?
          </h2>
          <div style={{ padding: "16px", borderRadius: "12px", border: "1px solid var(--vm-line-strong)" }}>
            <p style={{ margin: "0", fontWeight: "800", fontSize: "17px" }}>Destacado · {p.precios.destacado}</p>
            <p style={{ margin: "6px 0 0", fontSize: "14px", color: "var(--vm-slate)" }}>
              {p.precios.dias} días arriba de los avisos Simple, con etiqueta Destacado.
            </p>
          </div>
          <div style={{ padding: "16px", borderRadius: "12px", border: "1.5px solid var(--vm-yellow)" }}>
            <p style={{ margin: "0", fontWeight: "800", fontSize: "17px" }}>Premium · {p.precios.premium}</p>
            <p style={{ margin: "6px 0 0", fontSize: "14px", color: "var(--vm-slate)" }}>
              {p.precios.dias} días primero en resultados y en la Home.
            </p>
          </div>
          <p style={{ gridColumn: "1 / -1", margin: "0", fontSize: "14px", color: "var(--vm-slate)" }}>
            Vas a poder destacarlo desde Mis avisos cuando habilitemos los pagos. Al vencer, el aviso sigue publicado como
            Simple.
          </p>
        </section>
      </div>{" "}
    </EstructuraPanel>
  );
}
