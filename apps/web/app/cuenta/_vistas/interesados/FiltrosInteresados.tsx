"use client";

import { useEffect, useRef, useState, useTransition, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ESTADOS_INTERESADO,
  ETIQUETA_ESTADO,
  esEstadoInteresado,
  hrefInteresados,
  type FiltrosInteresados as Filtros,
} from "@/lib/contactos/interesados-filtros";

/**
 * Filtros de la bandeja (PRD §7.7: Categoría, Aviso, Estado y búsqueda en nombre y mensaje). Viven en la URL:
 * cambiar uno pide la página otra vez al servidor (que filtra en la base) y se puede compartir o recargar.
 * Mismo formulario y estilos que el de Mis avisos / Interesados.dc.html.
 */
export interface PropsFiltros {
  actual: Filtros;
  categorias: { slug: string; nombre: string }[];
  avisos: { id: number; texto: string }[];
}

const etiqueta = { display: "flex", flexDirection: "column", gap: "6px", minWidth: "0" } as const;

export function FiltrosInteresados({ actual, categorias, avisos }: PropsFiltros) {
  const router = useRouter();
  const [pendiente, empezar] = useTransition();
  const [q, setQ] = useState(actual.q ?? "");
  const ultimo = useRef(actual.q ?? "");

  function ir(f: Filtros) {
    empezar(() => router.replace(hrefInteresados(f), { scroll: false }));
  }

  // La búsqueda espera a que dejes de escribir; Enter la manda en el acto.
  useEffect(() => {
    const t = q.trim();
    if (t === ultimo.current) return;
    const espera = setTimeout(() => {
      ultimo.current = t;
      empezar(() => router.replace(hrefInteresados({ ...actual, q: t || undefined }), { scroll: false }));
    }, 400);
    return () => clearTimeout(espera);
  }, [q, actual, router]);

  function alEnviar(e: FormEvent) {
    e.preventDefault();
    ultimo.current = q.trim();
    ir({ ...actual, q: q.trim() || undefined });
  }

  return (
    <form
      role="search"
      aria-label="Filtrar interesados"
      aria-busy={pendiente}
      onSubmit={alEnviar}
      style={{
        background: "var(--vm-on-dark)",
        border: "1px solid var(--vm-on-dark-muted)",
        borderRadius: "12px",
        padding: "16px",
        display: "flex",
        flexWrap: "wrap",
        gap: "12px",
        alignItems: "flex-end",
      }}
    >
      {" "}
      <label style={{ ...etiqueta, flex: "1 1 180px" }}>
        <span className="lbl">Categoría</span>
        <select
          className="fld"
          value={actual.categoria ?? ""}
          onChange={(e: ChangeEvent<HTMLSelectElement>) => ir({ ...actual, categoria: e.target.value || undefined })}
        >
          <option value="">Todas</option>
          {categorias.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.nombre}
            </option>
          ))}
        </select>
      </label>{" "}
      <label style={{ ...etiqueta, flex: "2 1 260px" }}>
        <span className="lbl">Aviso</span>
        <select
          className="fld"
          value={actual.aviso ? String(actual.aviso) : ""}
          onChange={(e: ChangeEvent<HTMLSelectElement>) =>
            ir({ ...actual, aviso: e.target.value ? Number(e.target.value) : undefined })
          }
        >
          <option value="">Todos los avisos</option>
          {avisos.map((a) => (
            <option key={a.id} value={String(a.id)}>
              {a.texto}
            </option>
          ))}
        </select>
      </label>{" "}
      <label style={{ ...etiqueta, flex: "1 1 180px" }}>
        <span className="lbl">Estado</span>
        <select
          className="fld"
          value={actual.estado ?? ""}
          onChange={(e: ChangeEvent<HTMLSelectElement>) =>
            ir({ ...actual, estado: esEstadoInteresado(e.target.value) ? e.target.value : undefined })
          }
        >
          <option value="">Todos</option>
          {ESTADOS_INTERESADO.map((e) => (
            <option key={e} value={e}>
              {ETIQUETA_ESTADO[e]}
            </option>
          ))}
        </select>
      </label>{" "}
      <label style={{ ...etiqueta, flex: "2 1 260px" }}>
        <span className="lbl">Buscar</span>
        <input
          className="fld"
          type="search"
          value={q}
          maxLength={80}
          onChange={(e: ChangeEvent<HTMLInputElement>) => setQ(e.target.value)}
          placeholder="Nombre o mensaje"
        />
      </label>{" "}
    </form>
  );
}
