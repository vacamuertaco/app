"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { msg } from "@vm/validacion";
import { ETIQUETA_ESTADO } from "@/lib/contactos/interesados-filtros";
import { ESTILO_ALERTA, estiloBotonAmarillo, estiloBotonContorno, estiloChip, estiloPildora } from "./estilos";
import { useInteresados } from "./ProveedorInteresados";

/**
 * Panel lateral con el detalle de un interesado (Interesados.dc.html, `detOpen`): 480 px, ancho
 * completo en celular. Va en la capa superpuesta de la estructura del panel (como el de Mis avisos).
 * Quedan fuera lo que el PRD §7.7 no pide para este PR: la «Respuesta rápida» con plantillas (la
 * respuesta es el correo propio de la persona, con «Responder por email») y «Responder por WhatsApp» (T64).
 */
export function PanelInteresado() {
  const { detalle, ocupado, error, estados, cerrar, cambiar } = useInteresados();
  const cerrarRef = useRef<HTMLButtonElement>(null);
  const id = detalle?.id ?? null;

  // Foco al botón de cerrar al abrir; Escape cierra y el foco vuelve a donde estaba (lo hace `cerrar`).
  useEffect(() => {
    if (id === null) return;
    cerrarRef.current?.focus();
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape") cerrar();
    };
    document.addEventListener("keydown", tecla);
    return () => document.removeEventListener("keydown", tecla);
  }, [id, cerrar]);

  if (!detalle) return null;
  const estado = estados[detalle.id] ?? detalle.estado;
  const contorno = { ...estiloBotonContorno, minHeight: "44px" };

  return (
    <div style={{ position: "sticky", top: "0", height: "0", zIndex: "90" }}>
      {" "}
      <button
        type="button"
        className="scrim"
        tabIndex={-1}
        aria-label="Cerrar panel"
        onClick={cerrar}
        style={{
          position: "absolute",
          left: "0",
          right: "0",
          top: "0",
          height: "100vh",
          border: "0",
          padding: "0",
          background: "rgba(4,47,52,.5)",
          cursor: "pointer",
        }}
      ></button>{" "}
      <section
        className="so"
        role="dialog"
        aria-labelledby="so-int"
        aria-busy={ocupado}
        style={{
          position: "absolute",
          top: "0",
          right: "0",
          height: "100vh",
          width: "min(480px, 100%)",
          boxSizing: "border-box",
          display: "flex",
          flexDirection: "column",
          background: "var(--vm-on-dark)",
          boxShadow: "-16px 0 48px rgba(4,47,52,.28)",
          fontFamily: "var(--vm-font-body)",
          color: "var(--vm-ink)",
        }}
      >
        {" "}
        <header
          className="vm-sb"
          style={{
            flex: "0 0 auto",
            padding: "16px 20px",
            borderBottom: "1px solid var(--vm-on-dark-muted)",
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          {" "}
          <div style={{ minWidth: "0" }}>
            <h2
              id="so-int"
              style={{
                fontFamily: "var(--vm-font-display)",
                fontWeight: "700",
                fontSize: "21px",
                lineHeight: "1.25",
                margin: "0",
                overflowWrap: "anywhere",
              }}
            >
              {detalle.nombre}
            </h2>
            <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "4px 0 0" }}>
              {detalle.aviso} · #{detalle.codigo}
            </p>
          </div>{" "}
          <button
            type="button"
            aria-label="Cerrar"
            ref={cerrarRef}
            onClick={cerrar}
            style={{
              flex: "0 0 44px",
              width: "44px",
              height: "44px",
              border: "0",
              borderRadius: "8px",
              background: "var(--vm-mist)",
              color: "var(--vm-deep-teal)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18"></path>
            </svg>
          </button>{" "}
        </header>{" "}
        <div style={{ flex: "1 1 auto", overflowY: "auto", padding: "20px" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            {error && (
              <div role="alert" style={ESTILO_ALERTA}>
                <p style={{ flex: "1 1 220px", fontSize: "15px", fontWeight: "700", color: "var(--vm-ink)" }}>{error}</p>
              </div>
            )}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", alignItems: "center" }}>
              <span style={estiloChip(detalle.medio.tono)}>{detalle.medio.texto}</span>
              <span style={estiloPildora(estado)}>{ETIQUETA_ESTADO[estado]}</span>
              <span className="num" style={{ fontSize: "14px", color: "var(--vm-slate)" }}>
                {detalle.cuando}
              </span>
            </div>
            <div
              style={{
                padding: "14px 16px",
                borderRadius: "12px",
                background: "var(--vm-surface-alt)",
                fontSize: "15px",
                lineHeight: "1.6",
                whiteSpace: "pre-line",
                overflowWrap: "anywhere",
                ...(detalle.mensajeCompleto ? {} : { color: "var(--vm-slate)" }),
              }}
            >
              {detalle.mensajeCompleto ?? msg("interesadoSinMensaje")}
            </div>
            {detalle.cv && (
              <a href={detalle.cv.href} style={{ ...contorno, alignSelf: "flex-start" }}>
                Descargar CV ({detalle.cv.tipo})
              </a>
            )}
            {detalle.respuestas.length > 0 && (
              <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "6px", fontSize: "14px" }}>
                {detalle.respuestas.map((r, i) => (
                  <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                    <dt style={{ color: "var(--vm-slate)" }}>{r.pregunta}</dt>
                    <dd style={{ margin: "0", fontWeight: "700" }}>{r.respuesta ? msg("postularSi") : msg("postularNo")}</dd>
                  </div>
                ))}
              </dl>
            )}
            <dl style={{ margin: "0", display: "flex", flexDirection: "column", gap: "8px", fontSize: "15px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <dt style={{ color: "var(--vm-slate)" }}>Email</dt>
                <dd style={{ margin: "0", overflowWrap: "anywhere" }}>{detalle.email}</dd>
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: "12px" }}>
                <dt style={{ color: "var(--vm-slate)" }}>Teléfono</dt>
                <dd className="num" style={{ margin: "0" }}>
                  {detalle.telefono ?? "—"}
                </dd>
              </div>
            </dl>
            <div
              style={{
                paddingTop: "16px",
                borderTop: "1px solid var(--vm-on-dark-muted)",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <p className="lbl" style={{ margin: "0" }}>
                Estado
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {estado !== "respondido" && (
                  <button
                    type="button"
                    disabled={ocupado}
                    onClick={() => cambiar(detalle.id, "respondido", detalle.nombre, estado)}
                    style={contorno}
                  >
                    Marcar como respondido
                  </button>
                )}
                <button
                  type="button"
                  disabled={ocupado}
                  onClick={() => cambiar(detalle.id, estado === "archivado" ? "nuevo" : "archivado", detalle.nombre, estado)}
                  style={contorno}
                >
                  {estado === "archivado" ? "Desarchivar" : "Archivar"}
                </button>
                <Link href={detalle.hrefAviso} style={contorno}>
                  Ver aviso
                </Link>
              </div>
            </div>
          </div>
        </div>{" "}
        <footer
          style={{
            flex: "0 0 auto",
            padding: "14px 20px 18px",
            borderTop: "1px solid var(--vm-on-dark-muted)",
            display: "flex",
            flexWrap: "wrap",
            gap: "10px",
          }}
        >
          <a href={detalle.mailto} style={{ ...estiloBotonAmarillo, flex: "1 1 180px" }}>
            Responder por email
          </a>
        </footer>
      </section>
    </div>
  );
}
