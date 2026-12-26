"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { msg } from "@vm/validacion";
import { FormularioAviso } from "./FormularioAviso";
import type { ConfigRecaptcha } from "./recaptcha-cliente";

/**
 * Postulación a un empleo dentro de la ficha (T62). Los tres «Postularme» (cabecera, tarjeta lateral
 * y barra del celular) son enlaces a `#postular`; el formulario se abre en una sección de la
 * columna principal (sin modales: F-12) y se abre también si la página carga con `#postular`.
 *
 * «Ya te postulaste a este empleo.» lo confirma la base (una persona = un correo por aviso). Para
 * que la tarjeta lo siga diciendo al recargar, el navegador recuerda solo que ese aviso ya se
 * postuló (sin ningún dato personal).
 */
interface Contexto {
  abierto: boolean;
  enviado: boolean;
  abrir: () => void;
  cerrar: () => void;
  marcarEnviado: () => void;
}

const Ctx = createContext<Contexto | null>(null);
const HASH = "#postular";
const claveRecuerdo = (id: number) => `vm:postulado:${id}`;

function recordado(id: number): boolean {
  try {
    return window.localStorage.getItem(claveRecuerdo(id)) === "1";
  } catch {
    return false;
  }
}

export function ProveedorPostulacion({ avisoId, children }: { avisoId: number; children: ReactNode }) {
  const [abierto, setAbierto] = useState(false);
  const [enviado, setEnviado] = useState(false);

  useEffect(() => {
    // Lee el hash y lo recordado una vez montado (el HTML del servidor no los conoce).
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage solo existe en el navegador: el HTML del servidor no puede conocerlo
    setEnviado(recordado(avisoId));
    const alCambiarHash = () => {
      if (window.location.hash === HASH) setAbierto(true);
    };
    alCambiarHash();
    window.addEventListener("hashchange", alCambiarHash);
    return () => window.removeEventListener("hashchange", alCambiarHash);
  }, [avisoId]);

  const abrir = useCallback(() => setAbierto(true), []);
  const cerrar = useCallback(() => {
    setAbierto(false);
    if (window.location.hash === HASH) history.replaceState(null, "", window.location.pathname + window.location.search);
  }, []);
  const marcarEnviado = useCallback(() => {
    setEnviado(true);
    try {
      window.localStorage.setItem(claveRecuerdo(avisoId), "1");
    } catch {
      // Sin almacenamiento: la tarjeta lo dice hasta que se recargue.
    }
  }, [avisoId]);

  const valor = useMemo(() => ({ abierto, enviado, abrir, cerrar, marcarEnviado }), [abierto, enviado, abrir, cerrar, marcarEnviado]);
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

function usePostulacion(): Contexto {
  const c = useContext(Ctx);
  if (!c) throw new Error("Falta ProveedorPostulacion");
  return c;
}

/**
 * «Postularme»: el enlace a `#postular` del diseño. Mismo aspecto en los tres lugares; los estilos
 * los pasa la ficha. Con la postulación ya enviada queda deshabilitado.
 */
export function BotonPostularme({ className, style }: { className: string; style: CSSProperties }) {
  const { enviado, abrir } = usePostulacion();
  if (enviado) {
    return (
      <button
        type="button"
        className={className}
        disabled
        aria-disabled="true"
        style={{ border: "0", font: "inherit", fontWeight: style.fontWeight, fontSize: style.fontSize, ...style, opacity: ".5", cursor: "not-allowed" }}
      >
        Postularme
      </button>
    );
  }
  return (
    <a
      className={className}
      href={HASH}
      onClick={abrir}
      style={style}
    >
      Postularme
    </a>
  );
}

/** Línea bajo el botón de la tarjeta lateral (PRD §5.4). */
export function TextoEstadoPostulacion({ style }: { style: CSSProperties }) {
  const { enviado } = usePostulacion();
  return (
    <p style={style} role="status" aria-live="polite">
      {enviado ? msg("postularYaPostulado") : msg("postularCompleta")}
    </p>
  );
}

export interface PropsSeccionPostulacion {
  aviso: { id: number; titulo: string; codigo: string };
  seccion: string;
  preguntas: { id: number; texto: string }[];
  pedirCv: boolean;
  recaptcha: ConfigRecaptcha | null;
  hrefSeguir: string;
  estiloTitulo: CSSProperties;
}

/** El formulario de postulación: cerrado hasta que se abre con «Postularme» o `#postular`. */
export function SeccionPostulacion({ aviso, seccion, preguntas, pedirCv, recaptcha, hrefSeguir, estiloTitulo }: PropsSeccionPostulacion) {
  const { abierto, enviado, cerrar, marcarEnviado } = usePostulacion();
  // Al abrirse (con el botón o con `#postular` al cargar), la pantalla va al formulario y el foco al título.
  useEffect(() => {
    if (!abierto) return;
    const t = document.getElementById("postular-titulo");
    t?.scrollIntoView?.({ block: "start" });
    t?.focus({ preventScroll: true });
  }, [abierto]);
  // El ancla existe siempre; el contenido, solo con el formulario abierto.
  if (!abierto) return <section id="postular" aria-labelledby="postular-titulo" hidden />;
  return (
    <section id="postular" aria-labelledby="postular-titulo" style={{ scrollMarginTop: "24px" }}>
      <div
        style={{
          padding: "24px",
          border: "1.5px solid var(--vm-yellow)",
          borderRadius: "12px",
          background: "var(--vm-on-dark)",
          boxShadow: "0 4px 20px rgba(4,47,52,.08)",
          maxWidth: "640px",
        }}
      >
        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px", marginBottom: "16px" }}>
          <h2 id="postular-titulo" tabIndex={-1} style={{ ...estiloTitulo, outline: "none" }}>
            {msg("postularTitulo")}
          </h2>
          {!enviado && (
            <button
              type="button"
              className="linkbtn"
              onClick={cerrar}
              style={{ flex: "0 0 auto", minHeight: "44px", border: 0, background: "none", font: "inherit", fontSize: "14px", fontWeight: 600, color: "var(--vm-teal)", textDecoration: "underline", cursor: "pointer" }}
            >
              {msg("formPostularCerrar")}
            </button>
          )}
        </div>
        <FormularioAviso
          aviso={aviso}
          seccion={seccion}
          preguntas={preguntas}
          pedirCv={pedirCv}
          recaptcha={recaptcha}
          hrefSeguir={hrefSeguir}
          idTitulo="postular-titulo"
          yaEnviado={enviado}
          alTerminar={() => marcarEnviado()}
        />
      </div>
    </section>
  );
}
