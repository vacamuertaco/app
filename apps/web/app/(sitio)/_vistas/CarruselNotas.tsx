"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import type { TarjetaNota } from "@/lib/notas/vista";
import { ImagenNotaBloque } from "./TarjetaNota";

/**
 * Carrusel «Notas destacadas» de Main.dc.html: avanza cada 8 s salvo con el puntero o el foco
 * encima, en pausa o con «reducir movimiento»; flechas del teclado, deslizar en celular, puntos y
 * botones de pausa, anterior y siguiente.
 */
const CONSULTA_MOVIMIENTO = "(prefers-reduced-motion: reduce)";

function suscribirMovimiento(avisar: () => void): () => void {
  const m = window.matchMedia?.(CONSULTA_MOVIMIENTO);
  m?.addEventListener("change", avisar);
  return () => m?.removeEventListener("change", avisar);
}

function quiereReducir(): boolean {
  return window.matchMedia?.(CONSULTA_MOVIMIENTO).matches ?? false;
}

export function CarruselNotas({ notas }: { notas: TarjetaNota[] }) {
  const k = notas.length;
  const [slide, setSlide] = useState(0);
  // null: el visitante no tocó «pausa»; vale lo que pida su sistema (reducir movimiento).
  const [pausa, setPausa] = useState<boolean | null>(null);
  const reducir = useSyncExternalStore(suscribirMovimiento, quiereReducir, () => false);
  const paused = pausa ?? reducir;
  const [hold, setHold] = useState(false);
  const tx = useRef<number | null>(null);

  useEffect(() => {
    if (paused || hold || k < 2) return;
    const t = setInterval(() => setSlide((s) => s + 1), 8000);
    return () => clearInterval(t);
  }, [paused, hold, k]);

  const cur = ((slide % k) + k) % k;
  const go = (i: number) => setSlide(((i % k) + k) % k);

  return (
    <div
      role="region"
      aria-roledescription="carrusel"
      aria-label="Notas destacadas"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") {
          e.preventDefault();
          go(cur + 1);
        } else if (e.key === "ArrowLeft") {
          e.preventDefault();
          go(cur - 1);
        }
      }}
      onTouchStart={(e) => {
        tx.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (tx.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? tx.current) - tx.current;
        tx.current = null;
        if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
      }}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      style={{ marginTop: "28px", borderRadius: "16px", outlineOffset: "4px" }}
    >
      {" "}
      <div aria-live={paused || hold ? "polite" : "off"}>
        {" "}
        {notas.map((n, i) =>
          i === cur ? (
            <article
              key={n.id}
              className="slide"
              aria-roledescription="diapositiva"
              aria-label={`${i + 1} de ${k}`}
              style={{
                display: "grid",
                gridTemplateColumns: "minmax(0, 1.35fr) minmax(0, 1fr)",
                borderRadius: "16px",
                overflow: "hidden",
                background: "var(--vm-deep-teal)",
                color: "var(--vm-on-dark)",
                minHeight: "380px",
              }}
            >
              {" "}
              <ImagenNotaBloque imagen={n.imagen} style={{ minHeight: "380px" }} />{" "}
              <div style={{ padding: "36px 36px 32px", display: "flex", flexDirection: "column", gap: "14px" }}>
                {" "}
                <p
                  style={{
                    fontSize: "13px",
                    fontWeight: "700",
                    letterSpacing: ".05em",
                    textTransform: "uppercase",
                    color: "var(--vm-yellow)",
                  }}
                >
                  {`Destacada · ${n.meta}`}
                </p>{" "}
                <h3
                  style={{
                    fontFamily: "var(--vm-font-display)",
                    fontWeight: "800",
                    fontSize: "30px",
                    lineHeight: "1.15",
                    letterSpacing: "-0.015em",
                  }}
                >
                  <Link href={n.href} style={{ color: "var(--vm-on-dark)", textDecoration: "none" }}>
                    {n.titulo}
                  </Link>
                </h3>{" "}
                <p style={{ fontSize: "17px", lineHeight: "1.55", color: "rgba(255,255,255,.92)" }}>{n.bajada}</p>{" "}
                <p className="num" style={{ fontSize: "14px", color: "rgba(255,255,255,.86)" }}>
                  {n.fechas}
                </p>{" "}
                <p style={{ fontSize: "14px", color: "var(--vm-mint)" }}>{n.fuente}</p>{" "}
                <Link
                  className="btn-y"
                  href={n.href}
                  style={{
                    marginTop: "auto",
                    alignSelf: "flex-start",
                    height: "48px",
                    display: "inline-flex",
                    alignItems: "center",
                    padding: "0 22px",
                    borderRadius: "8px",
                    background: "var(--vm-yellow)",
                    color: "var(--vm-ink)",
                    fontWeight: "700",
                    fontSize: "15px",
                    textDecoration: "none",
                  }}
                >
                  Leer la nota
                </Link>{" "}
              </div>{" "}
            </article>
          ) : null,
        )}{" "}
      </div>{" "}
      <div
        style={{ marginTop: "16px", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }}
        className="vm-sb"
      >
        {" "}
        <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
          {" "}
          {notas.map((n, i) => (
            <button
              key={n.id}
              type="button"
              className="dot"
              aria-label={`Ir a la nota ${i + 1}: ${n.titulo}`}
              aria-current={i === cur ? "true" : "false"}
              onClick={() => go(i)}
            >
              <span></span>
            </button>
          ))}{" "}
        </div>{" "}
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {" "}
          <button
            type="button"
            className="car-btn"
            onClick={() => setPausa(!paused)}
            aria-label={paused ? "Reanudar el carrusel" : "Pausar el carrusel"}
          >
            {paused ? "▶" : "Ⅱ"}
          </button>{" "}
          <button type="button" className="car-btn" onClick={() => go(cur - 1)} aria-label="Nota anterior">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M15 6l-6 6 6 6"></path>
            </svg>
          </button>{" "}
          <button type="button" className="car-btn" onClick={() => go(cur + 1)} aria-label="Nota siguiente">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 6l6 6-6 6"></path>
            </svg>
          </button>{" "}
        </div>{" "}
      </div>{" "}
    </div>
  );
}
