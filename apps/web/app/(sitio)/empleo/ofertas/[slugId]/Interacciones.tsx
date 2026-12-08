"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from "react";

/**
 * Cuenta una vista de la ficha (una vez por carga). El servidor deduplica por cookie, descarta
 * bots, limita por IP y verifica que el aviso sea público: acá no hay ninguna lógica que proteger.
 */
export function RegistrarVista({ id }: { id: number }) {
  const enviada = useRef(false);
  useEffect(() => {
    if (enviada.current) return;
    enviada.current = true;
    fetch(`/api/v1/avisos/${id}/vista`, { method: "POST", keepalive: true, credentials: "same-origin" }).catch(() => {});
  }, [id]);
  return null;
}

/**
 * «Compartir»: el menú del sistema si existe (celulares); si no, copia el enlace. El texto del botón
 * avisa el resultado unos segundos.
 */
export function BotonCompartir({
  titulo,
  url,
  className,
  style,
  icono,
}: {
  titulo: string;
  url: string;
  className?: string;
  style?: CSSProperties;
  icono: ReactNode;
}) {
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 2500);
    return () => clearTimeout(t);
  }, [aviso]);

  const compartir = async () => {
    const enlace = new URL(url, window.location.origin).toString();
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: titulo, url: enlace });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(enlace);
      setAviso("Enlace copiado");
    } catch {
      setAviso("No se pudo copiar");
    }
  };

  return (
    <button type="button" className={className} style={style} onClick={compartir}>
      {icono}
      <span aria-live="polite">{aviso ?? "Compartir"}</span>
    </button>
  );
}

/** Estado «error» del diseño (la base no respondió). «Reintentar» vuelve a pedir la ficha. */
export function ErrorFicha({ reintentar }: { reintentar?: () => void }) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  return (
    <div style={{ maxWidth: "760px", margin: "0 auto", padding: "56px 24px 80px" }}>
      {" "}
      <div
        role="alert"
        style={{
          padding: "40px 24px",
          borderRadius: "12px",
          border: "1px solid var(--vm-danger-border)",
          background: "var(--vm-danger-soft)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: "12px",
          textAlign: "center",
        }}
      >
        {" "}
        <span
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "50%",
            background: "var(--vm-danger-bg)",
            color: "var(--vm-danger)",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <svg
            width="28"
            height="28"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="9"></circle>
            <path d="M12 7v6M12 16.5v.5"></path>
          </svg>
        </span>{" "}
        <h3 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", color: "var(--vm-ink)" }}>
          No pudimos cargar el aviso
        </h3>{" "}
        <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "460px" }}>
          Puede ser un problema de conexión. Probá de nuevo en unos segundos.
        </p>{" "}
        <button
          type="button"
          className="btn-y"
          disabled={pendiente}
          onClick={() =>
            iniciar(() => {
              router.refresh();
              reintentar?.();
            })
          }
          style={{
            height: "48px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 22px",
            border: "0",
            borderRadius: "8px",
            background: "var(--vm-yellow)",
            color: "var(--vm-ink)",
            font: "inherit",
            fontSize: "15px",
            fontWeight: "700",
            textDecoration: "none",
            cursor: "pointer",
          }}
        >
          Reintentar
        </button>{" "}
      </div>{" "}
    </div>
  );
}
