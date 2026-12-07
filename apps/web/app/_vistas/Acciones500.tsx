"use client";

import { useEffect, useRef, useState } from "react";
import { sBotonAmarillo, sBotonContorno } from "./PantallaError";

const CLAVE = "vm-500-reintento";

/**
 * Reintentar del error 500 (Error.dc.html): «Reintentando…» mientras vuelve a pedir la página y,
 * si sigue fallando, el aviso «Sigue sin responder». `reintentar` llama al reset() del boundary.
 */
export function Acciones500({ reintentar }: { reintentar: () => void }) {
  const [ocupado, setOcupado] = useState(false);
  const [fallo, setFallo] = useState(false);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    // reset() vuelve a montar el boundary si el error persiste: el intento se recuerda en sessionStorage.
    let reciente = false;
    try {
      const t = Number(sessionStorage.getItem(CLAVE));
      reciente = t > 0 && Date.now() - t < 10_000;
      sessionStorage.removeItem(CLAVE);
    } catch {
      // Sin almacenamiento: no se muestra el aviso, el botón sigue funcionando.
    }
    if (reciente) {
      temporizador.current = setTimeout(() => {
        setOcupado(true);
        temporizador.current = setTimeout(() => {
          setOcupado(false);
          setFallo(true);
        }, 1000);
      }, 0);
    }
    return () => clearTimeout(temporizador.current);
  }, []);

  function alReintentar() {
    setOcupado(true);
    setFallo(false);
    try {
      sessionStorage.setItem(CLAVE, String(Date.now()));
    } catch {
      // Ver arriba.
    }
    reintentar();
    // Si después de 1 s esta pantalla sigue montada, el error persiste.
    temporizador.current = setTimeout(() => {
      setOcupado(false);
      setFallo(true);
    }, 1000);
  }

  return (
    <>
      {fallo && (
        <>
          <p
            role="alert"
            style={{
              margin: "0",
              padding: "10px 14px",
              borderRadius: "8px",
              background: "var(--vm-danger-bg)",
              color: "var(--vm-danger)",
              fontSize: "14px",
              fontWeight: "600",
            }}
          >
            Sigue sin responder. Esperá un minuto y probá otra vez.
          </p>
        </>
      )}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          gap: "10px",
        }}
      >
        <button type="button" onClick={alReintentar} aria-busy={ocupado} disabled={ocupado} style={sBotonAmarillo}>
          {ocupado ? "Reintentando…" : "Reintentar"}
        </button>
        {/* Recarga completa a propósito: desde una pantalla de error conviene empezar de cero. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" style={sBotonContorno}>
          Ir al inicio
        </a>
      </div>
    </>
  );
}
