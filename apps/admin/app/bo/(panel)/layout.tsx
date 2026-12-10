import type { ReactNode } from "react";
import { exigirBackoffice } from "@/lib/acceso";

const enlace = { color: "var(--vm-on-dark)", textDecoration: "none", fontSize: "14px", fontWeight: "600" } as const;

/**
 * Todo `/bo` exige sesión y rol, comprobados acá en el servidor además de en proxy.ts. Un layout no
 * se vuelve a ejecutar en las navegaciones del cliente: por eso cada página y cada server action
 * llaman también a `exigirBackoffice()`.
 */
export default async function LayoutBo({ children }: { children: ReactNode }) {
  const { usuario } = await exigirBackoffice();
  return (
    <div
      className="vm p-bo"
      style={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        fontFamily: "var(--vm-font-body)",
        color: "var(--vm-ink)",
        background: "var(--vm-mist)",
      }}
    >
      <header style={{ background: "var(--vm-ink)", color: "var(--vm-on-dark)" }}>
        <div
          style={{
            maxWidth: "1268px",
            margin: "0 auto",
            padding: "0 24px",
            minHeight: "64px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "8px 16px",
          }}
        >
          <a href="/bo" style={{ ...enlace, display: "inline-flex", alignItems: "center", gap: "10px" }}>
            <span style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "22px" }}>
              vacamuerta<span style={{ color: "var(--vm-yellow)" }}>.co</span>
            </span>
            <span
              style={{
                height: "22px",
                padding: "0 8px",
                borderRadius: "4px",
                background: "var(--vm-on-dark)",
                color: "var(--vm-ink)",
                fontSize: "11px",
                fontWeight: "700",
                letterSpacing: ".06em",
                textTransform: "uppercase",
                display: "inline-flex",
                alignItems: "center",
              }}
            >
              BackOffice
            </span>
          </a>
          <nav aria-label="Tu cuenta" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 20px" }}>
            {usuario.email && <span style={{ ...enlace, opacity: 0.86 }}>{usuario.email}</span>}
            <a href="/bo/contrasena" className="navl" style={enlace}>
              Cambiar contraseña
            </a>
            <form action="/auth/salir" method="post" className="bo-salir">
              <button
                type="submit"
                className="navl"
                style={{ ...enlace, background: "none", border: "0", padding: "0", minHeight: "44px", cursor: "pointer", font: "inherit", fontWeight: "600", fontSize: "14px" }}
              >
                Salir
              </button>
            </form>
          </nav>
        </div>
      </header>
      <main style={{ flex: "1 1 auto" }}>{children}</main>
    </div>
  );
}
