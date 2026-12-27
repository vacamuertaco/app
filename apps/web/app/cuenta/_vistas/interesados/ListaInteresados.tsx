"use client";

import Link from "next/link";
import { Fragment, useState } from "react";
import { msg } from "@vm/validacion";
import { contarInteresados } from "@/lib/contactos/interesados-filtros";
import type { FilaDto } from "@/lib/contactos/interesados-vista";
import { masInteresados, type PaginaDto } from "../../(panel)/interesados/acciones";
import { ESTILO_ALERTA, estiloBotonContorno, estiloChip, estiloPildora } from "./estilos";
import { useInteresados } from "./ProveedorInteresados";
import { ETIQUETA_ESTADO } from "@/lib/contactos/interesados-filtros";

/**
 * Lista de interesados (Interesados.dc.html, `showList`): fila con iniciales, nombre, medio, estado, aviso y
 * código, mensaje en una línea y fecha. Viene la primera página del servidor; «Ver más» pide la que sigue
 * por cursor y la suma abajo (sin repetir ni saltear filas aunque entren contactos nuevos).
 */
export interface PropsLista {
  inicial: PaginaDto;
  /** Filtros de la URL, para volver a pedir con los mismos. */
  filtros: Record<string, string>;
  /** Cuando hay filtros, el enlace para borrarlos. */
  hayFiltros: boolean;
}

export function ListaInteresados({ inicial, filtros, hayFiltros }: PropsLista) {
  const { abrir, estados } = useInteresados();
  const [filas, setFilas] = useState<FilaDto[]>(inicial.filas);
  const [total, setTotal] = useState(inicial.total);
  const [siguiente, setSiguiente] = useState<string | null>(inicial.siguiente);
  const [cargando, setCargando] = useState(false);
  const [fallo, setFallo] = useState(false);

  function verMas() {
    if (!siguiente || cargando) return;
    setCargando(true);
    setFallo(false);
    masInteresados(filtros, siguiente)
      .then((p) => {
        if (!p) {
          setFallo(true);
          return;
        }
        // Por si una fila ya estaba (un contacto que cambió de lugar): nunca dos veces la misma.
        setFilas((actuales) => {
          const ya = new Set(actuales.map((f) => f.id));
          return [...actuales, ...p.filas.filter((f) => !ya.has(f.id))];
        });
        setTotal(p.total);
        setSiguiente(p.siguiente);
      })
      .catch(() => setFallo(true))
      .finally(() => setCargando(false));
  }

  return (
    <>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "4px 12px" }}>
        <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "0" }}>
          Mostrando {filas.length.toLocaleString("es-AR")} de {contarInteresados(total)}
        </p>
        {hayFiltros && (
          <Link href="/cuenta/interesados" className="linkbtn" style={{ display: "inline-flex", alignItems: "center" }}>
            Borrar filtros
          </Link>
        )}
      </div>
      <ul
        style={{
          listStyle: "none",
          margin: "0",
          padding: "0",
          background: "var(--vm-on-dark)",
          border: "1px solid var(--vm-on-dark-muted)",
          borderRadius: "12px",
          overflow: "hidden",
        }}
      >
        {filas.map((f) => {
          const estado = estados[f.id] ?? f.estado;
          const nuevo = estado === "nuevo";
          return (
            <Fragment key={f.id}>
              <li style={{ borderTop: "1px solid var(--vm-line-soft)" }}>
                <button
                  type="button"
                  onClick={(e) => abrir(f.id, e.currentTarget)}
                  style={{
                    width: "100%",
                    border: "0",
                    padding: "16px 18px",
                    display: "flex",
                    gap: "14px",
                    alignItems: "flex-start",
                    textAlign: "left",
                    font: "inherit",
                    color: "var(--vm-ink)",
                    cursor: "pointer",
                    background: nuevo ? "var(--vm-surface-alt)" : "var(--vm-on-dark)",
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      flex: "0 0 44px",
                      height: "44px",
                      borderRadius: "50%",
                      background: "var(--vm-mist)",
                      color: "var(--vm-deep-teal)",
                      fontFamily: "var(--vm-font-display)",
                      fontWeight: "800",
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {f.iniciales}
                  </span>{" "}
                  <span style={{ minWidth: "0", flex: "1", display: "flex", flexDirection: "column", gap: "4px" }}>
                    <span style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "6px 10px" }}>
                      <span style={{ fontSize: "16px", fontWeight: nuevo ? "800" : "600", overflowWrap: "anywhere" }}>
                        {f.nombre}
                      </span>
                      <span style={estiloChip(f.medio.tono)}>{f.medio.texto}</span>
                      <span style={estiloPildora(estado)}>{ETIQUETA_ESTADO[estado]}</span>
                    </span>
                    <span className="num" style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
                      {f.aviso} · <code style={{ fontFamily: "var(--vm-font-mono)" }}>#{f.codigo}</code>
                    </span>
                    <span
                      style={{
                        fontSize: "14px",
                        color: "var(--vm-slate)",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        whiteSpace: "nowrap",
                        maxWidth: "100%",
                      }}
                    >
                      {f.mensaje ?? msg("interesadoSinMensaje")}
                    </span>
                  </span>{" "}
                  <span className="num" style={{ flex: "0 0 auto", fontSize: "13px", color: "var(--vm-slate)" }}>
                    {f.cuando}
                  </span>
                </button>
              </li>{" "}
            </Fragment>
          );
        })}
      </ul>
      {fallo && (
        <div role="alert" style={ESTILO_ALERTA}>
          <p style={{ flex: "1 1 220px", fontSize: "15px", fontWeight: "700", color: "var(--vm-ink)" }}>
            {msg("errorServidor")}
          </p>
        </div>
      )}
      {siguiente && (
        <div style={{ display: "flex", justifyContent: "center" }}>
          <button type="button" onClick={verMas} aria-busy={cargando} disabled={cargando} style={estiloBotonContorno}>
            {cargando ? "Cargando…" : "Ver más interesados"}
          </button>
        </div>
      )}
    </>
  );
}
