"use client";

import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { msg, msgCon } from "@vm/validacion";
import type { EstadoInteresado } from "@/lib/contactos/interesados-filtros";
import type { DetalleDto } from "@/lib/contactos/interesados-vista";
import { abrirInteresado, cambiarEstadoInteresado } from "../../(panel)/interesados/acciones";

/**
 * Estado compartido de la bandeja: el panel de detalle (que va en la capa superpuesta, antes de la
 * estructura del panel, como en el diseño), la lista, el aviso de «hecho / deshacer» y los estados que
 * cambiaron en esta visita. Todo lo importante (quién es el dueño, qué estados valen) lo decide el
 * servidor y la base; acá solo se muestra.
 */

export interface Aviso {
  texto: string;
  deshacer?: () => void;
}

interface ContextoInteresados {
  detalle: DetalleDto | null;
  error: string | null;
  ocupado: boolean;
  /** Estados cambiados en esta visita (id → estado): la fila y el panel los muestran sin recargar. */
  estados: Record<number, EstadoInteresado>;
  aviso: Aviso | null;
  abrir: (id: number, origen: HTMLElement | null) => void;
  cerrar: () => void;
  /** Cambia el estado de un contacto; `antes` es el estado actual (sirve para «Deshacer»). */
  cambiar: (id: number, estado: EstadoInteresado, nombre: string, antes: EstadoInteresado) => void;
  cerrarAviso: () => void;
  origen: React.RefObject<HTMLElement | null>;
}

const Ctx = createContext<ContextoInteresados | null>(null);

export function useInteresados(): ContextoInteresados {
  const c = useContext(Ctx);
  if (!c) throw new Error("useInteresados fuera de ProveedorInteresados");
  return c;
}

/** Textos del aviso de «hecho» (el diseño no los trae: marcados «Propio» en mensajes.ts). */
function textoHecho(estado: EstadoInteresado, antes: EstadoInteresado, nombre: string): string {
  if (estado === "respondido") return msgCon("interesadoHechoRespondido", { nombre });
  if (estado === "archivado") return msgCon("interesadoHechoArchivado", { nombre });
  return msgCon(antes === "archivado" ? "interesadoHechoDesarchivado" : "interesadoHechoNuevo", { nombre });
}

export function ProveedorInteresados({ inicial, children }: { inicial: DetalleDto | null; children: ReactNode }) {
  const router = useRouter();
  const [detalle, setDetalle] = useState<DetalleDto | null>(inicial);
  const [error, setError] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [estados, setEstados] = useState<Record<number, EstadoInteresado>>({});
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const origen = useRef<HTMLElement | null>(null);

  const abrir = useCallback((id: number, el: HTMLElement | null) => {
    origen.current = el;
    setError(null);
    setOcupado(true);
    abrirInteresado(id)
      .then((d) => {
        if (d) setDetalle(d);
        else setError(msg("errorServidor"));
      })
      .catch(() => setError(msg("errorServidor")))
      .finally(() => setOcupado(false));
  }, []);

  const cerrar = useCallback(() => {
    setDetalle(null);
    // Si se abrió desde el enlace del email (?ver=), la URL deja de apuntar a ese contacto.
    if (typeof window !== "undefined" && new URL(window.location.href).searchParams.has("ver")) {
      const u = new URL(window.location.href);
      u.searchParams.delete("ver");
      window.history.replaceState(null, "", `${u.pathname}${u.search}`);
    }
    origen.current?.focus();
  }, []);

  const cambiarRef = useRef<ContextoInteresados["cambiar"] | null>(null);
  const cambiar = useCallback<ContextoInteresados["cambiar"]>(
    (id, estado, nombre, antes) => {
      setOcupado(true);
      setError(null);
      cambiarEstadoInteresado(id, estado)
        .then((r) => {
          if (!r.ok || !r.estado) {
            setError(r.error ?? msg("errorServidor"));
            return;
          }
          const nuevo = r.estado;
          setEstados((e) => ({ ...e, [id]: nuevo }));
          setAviso({
            texto: textoHecho(nuevo, antes, nombre),
            deshacer: antes !== nuevo ? () => cambiarRef.current?.(id, antes, nombre, nuevo) : undefined,
          });
          // El contador del menú es de la estructura (servidor): se vuelve a pedir sin perder esta pantalla.
          startTransition(() => router.refresh());
          // El panel se cierra para que el aviso (arriba de la lista) se vea, como en Mis avisos.
          setDetalle(null);
          origen.current?.focus();
        })
        .catch(() => setError(msg("errorServidor")))
        .finally(() => setOcupado(false));
    },
    [router],
  );
  // «Deshacer» vuelve a llamar a `cambiar`: la referencia se actualiza fuera del render.
  useEffect(() => {
    cambiarRef.current = cambiar;
  }, [cambiar]);

  const cerrarAviso = useCallback(() => setAviso(null), []);

  const valor = useMemo<ContextoInteresados>(
    () => ({ detalle, error, ocupado, estados, aviso, abrir, cerrar, cambiar, cerrarAviso, origen }),
    [detalle, error, ocupado, estados, aviso, abrir, cerrar, cambiar, cerrarAviso],
  );
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}
