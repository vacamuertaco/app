import type { ReactNode } from "react";
import { ImagenMarca, estiloEnlaceMarca } from "@vm/ui/diseno";
import { NavBo, type GrupoNav } from "./NavBo";

/*
 * Shell del BackOffice (barra del celular, menú lateral y bloque de usuario) de BONotas.dc.html y
 * BONotaEditor.dc.html, con los mismos estilos (tokens en vez de colores sueltos). Sin imports con
 * alias «@/»: la verificación de píxeles las usa desde otra app.
 *
 * Solo muestra lo que existe: «Operación › Publicaciones y Reportes», «Contenido › Notas», «Sistema ›
 * Configuración» y «Cerrar sesión». El diseño trae además Panel, Contactos, Anunciantes, Ingresos,
 * Soporte, Rubros y Usuarios BO: no se construyen todavía, así que no hay enlaces rotos.
 */

const gruposMenu = (reportes: number): GrupoNav[] => [
  {
    titulo: "Operación",
    items: [
      { href: "/bo/publicaciones", etiqueta: "Publicaciones" },
      { href: "/bo/reportes", etiqueta: "Reportes", pendientes: reportes },
    ],
  },
  { titulo: "Contenido", items: [{ href: "/bo/notas", etiqueta: "Notas" }] },
  { titulo: "Sistema", items: [{ href: "/bo/configuracion", etiqueta: "Configuración" }] },
];

const estiloMarca = { ...estiloEnlaceMarca, alignSelf: "flex-start" } as const;

const estiloInsignia = {
  height: "22px",
  padding: "0 8px",
  borderRadius: "4px",
  background: "rgba(255,255,255,.12)",
  color: "var(--vm-on-dark)",
  fontSize: "11px",
  fontWeight: "700",
  letterSpacing: ".06em",
  textTransform: "uppercase",
  display: "inline-flex",
  alignItems: "center",
} as const;

const estiloEnlaceUsuario = {
  color: "var(--vm-mint)",
  fontWeight: "700",
  minHeight: "44px",
  display: "inline-flex",
  alignItems: "center",
} as const;

/** «Cerrar sesión» es un POST (nunca un enlace GET): un botón con el aspecto del enlace del diseño. */
const estiloBotonSalir = {
  font: "inherit",
  color: "var(--vm-mint)",
  fontWeight: "700",
  minHeight: "44px",
  display: "inline-flex",
  alignItems: "center",
  border: "0",
  background: "none",
  padding: "0",
  textDecoration: "underline",
  cursor: "pointer",
} as const;

function Marca() {
  return (
    <a href="/bo" aria-label="vacamuerta.co, ir al panel del BackOffice" style={estiloMarca}>
      <ImagenMarca variante="inverso" alto={28} />
    </a>
  );
}

export function ShellBo({
  email,
  rolEtiqueta,
  reportesAbiertos = 0,
  children,
}: {
  email: string | null;
  rolEtiqueta: string;
  reportesAbiertos?: number;
  children: ReactNode;
}) {
  const grupos = gruposMenu(reportesAbiertos);
  return (
    <div
      className="vm p-bo-notas"
      style={{
        width: "100%",
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--vm-font-body)",
        color: "var(--vm-ink)",
        background: "var(--vm-surface-alt)",
      }}
    >
      {/* Donde se montan los paneles laterales de los listados (ver ListadoModeracion). */}
      <div id="vm-capa" style={{ display: "contents" }} />
      <div className="botop" style={{ background: "var(--vm-ink)", color: "var(--vm-on-dark)", padding: "8px 16px" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 10px" }}>
            <Marca />
            <span style={estiloInsignia}>BackOffice</span>
          </div>
          <details className="bomenu" style={{ position: "relative" }}>
            <summary
              style={{
                minHeight: "44px",
                padding: "0 14px",
                borderRadius: "6px",
                border: "1px solid rgba(255,255,255,.35)",
                display: "inline-flex",
                alignItems: "center",
                fontWeight: "700",
                fontSize: "14px",
                cursor: "pointer",
              }}
            >
              Menú
            </summary>
            <nav
              className="bonav"
              aria-label="Secciones"
              style={{
                position: "absolute",
                right: "0",
                top: "52px",
                zIndex: "70",
                width: "260px",
                padding: "8px",
                borderRadius: "10px",
                background: "var(--vm-ink)",
                boxShadow: "0 16px 40px rgba(0,0,0,.35)",
              }}
            >
              <NavBo grupos={grupos}>
                <a href="/bo/contrasena">
                  <span>Cambiar contraseña</span>
                </a>
                <form action="/auth/salir" method="post" style={{ margin: "0" }}>
                  <button type="submit">
                    <span>Cerrar sesión</span>
                  </button>
                </form>
              </NavBo>
            </nav>
          </details>
        </div>
      </div>
      <div className="bowrap" style={{ flex: "1 1 auto", display: "grid", gridTemplateColumns: "236px minmax(0, 1fr)" }}>
        <aside
          className="boside"
          aria-label="Menú del BackOffice"
          style={{
            background: "var(--vm-ink)",
            color: "var(--vm-on-dark)",
            padding: "18px 12px",
            display: "flex",
            flexDirection: "column",
            gap: "4px",
          }}
        >
          <div style={{ padding: "0 12px 12px", display: "flex", flexDirection: "column", gap: "10px" }}>
            <Marca />
            <span style={estiloInsignia}>BackOffice</span>
          </div>
          <nav className="bonav" aria-label="Secciones">
            <NavBo grupos={grupos} />
          </nav>
          <div
            style={{
              marginTop: "auto",
              padding: "16px 12px 0",
              borderTop: "1px solid rgba(255,255,255,.12)",
              fontSize: "13px",
              color: "var(--vm-on-dark-muted)",
            }}
          >
            <p style={{ margin: "0", fontWeight: "700", color: "var(--vm-on-dark)", overflowWrap: "anywhere" }}>
              {email ?? "Tu cuenta"}
            </p>
            <p style={{ margin: "2px 0 8px" }}>{rolEtiqueta}</p>
            <div>
              <a href="/bo/contrasena" style={estiloEnlaceUsuario}>
                Cambiar contraseña
              </a>
            </div>
            <form action="/auth/salir" method="post" style={{ margin: "0" }}>
              <button type="submit" style={estiloBotonSalir}>
                Cerrar sesión
              </button>
            </form>
          </div>
        </aside>
        <main
          className="bomain"
          style={{ padding: "24px 28px 48px", display: "flex", flexDirection: "column", gap: "18px", minWidth: "0" }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
