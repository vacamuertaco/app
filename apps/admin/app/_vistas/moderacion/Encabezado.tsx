import { AlertaError, estiloReintentar } from "@vm/ui/diseno";

/** Título y bajada de BOPublicaciones y BOReportes, iguales con datos, cargando y con error. */
export const ENCABEZADOS = {
  publicaciones: { titulo: "Publicaciones", bajada: "Todos los avisos del sitio. Se publican al instante, sin revisión previa." },
  reportes: { titulo: "Reportes", bajada: "Denuncias que llegan desde «Denunciar» en el pie de cada aviso." },
} as const;

export function Encabezado({ de }: { de: keyof typeof ENCABEZADOS }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
      <div style={{ minWidth: "0" }}>
        <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.01em", margin: "0" }}>
          {ENCABEZADOS[de].titulo}
        </h1>
        <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "2px 0 0" }}>{ENCABEZADOS[de].bajada}</p>
      </div>
    </div>
  );
}

export function ErrorListado({ de, reintentar }: { de: keyof typeof ENCABEZADOS; reintentar: () => void }) {
  return (
    <>
      <Encabezado de={de} />
      <AlertaError
        titulo="No pudimos cargar los datos"
        texto="Puede ser un problema de conexión. Probá de nuevo en unos segundos."
        accion={
          <button type="button" onClick={reintentar} style={estiloReintentar}>
            Reintentar
          </button>
        }
      />
    </>
  );
}
