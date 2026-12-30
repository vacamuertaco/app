import { Suspense } from "react";
import type { ClienteDb } from "@vm/db";
import type { FiltrosInteresados as Filtros } from "@/lib/contactos/interesados-filtros";
import type { DetalleDto } from "@/lib/contactos/interesados-vista";
import type { ContextoPanel } from "../_lib/panel";
import { BotonPublicar } from "./BotonPublicar";
import { EstructuraPanel } from "./EstructuraPanel";
import { ContenidoInteresados } from "./interesados/ContenidoInteresados";
import { EsqueletoInteresados } from "./interesados/EsqueletoInteresados";
import { FiltrosInteresados } from "./interesados/FiltrosInteresados";
import { PanelInteresado } from "./interesados/PanelInteresado";
import { ProveedorInteresados } from "./interesados/ProveedorInteresados";
import { ToastInteresados } from "./interesados/ToastInteresados";

/**
 * Interesados (Interesados.dc.html, PRD §7.7). Estructura del panel + filtros + lista. El panel de detalle
 * va en la capa superpuesta (antes de la estructura), como en el diseño.
 */
export function VistaInteresados({
  barra,
  db,
  filtros,
  seccionId,
  categorias,
  avisos,
  detalleInicial,
}: {
  barra: ContextoPanel["barra"];
  db: ClienteDb;
  filtros: Filtros;
  seccionId: number | undefined;
  categorias: { slug: string; nombre: string }[];
  avisos: { id: number; texto: string }[];
  detalleInicial: DetalleDto | null;
}) {
  // La clave cambia con los filtros: al filtrar vuelve el esqueleto y la lista arranca de cero.
  const clave = JSON.stringify(filtros);
  return (
    <ProveedorInteresados inicial={detalleInicial}>
      <EstructuraPanel
        {...barra}
        pantalla="p-interesados"
        actual="interesados"
        saludo="Interesados"
        bajada={
          <p style={{ fontSize: "16px", color: "var(--vm-slate)", margin: "4px 0 0" }}>
            Las personas que te escribieron, se postularon o pidieron presupuesto.
          </p>
        }
        accionesEncabezado={
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <BotonPublicar />
          </div>
        }
        superpuesto={<PanelInteresado />}
      >
        <ToastInteresados />
        <FiltrosInteresados actual={filtros} categorias={categorias} avisos={avisos} />
        <Suspense key={clave} fallback={<EsqueletoInteresados />}>
          <ContenidoInteresados db={db} filtros={filtros} seccionId={seccionId} />
        </Suspense>
      </EstructuraPanel>
    </ProveedorInteresados>
  );
}
