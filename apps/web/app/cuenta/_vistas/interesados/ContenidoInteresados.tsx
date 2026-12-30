import Link from "next/link";
import type { ClienteDb } from "@vm/db";
import { msg } from "@vm/validacion";
import {
  contarInteresados,
  hayFiltros,
  hrefInteresados,
  type FiltrosInteresados,
} from "@/lib/contactos/interesados-filtros";
import { listarInteresados } from "@/lib/contactos/interesados";
import { aFila } from "@/lib/contactos/interesados-vista";
import { ESTILO_ALERTA, estiloBotonContorno } from "./estilos";
import { ListaInteresados } from "./ListaInteresados";

/**
 * La lista con sus estados (Interesados.dc.html): error de servidor con reintento, vacío, sin resultados y
 * con datos. Es un componente asíncrono para que la página muestre el esqueleto mientras la base responde.
 */
export async function ContenidoInteresados({
  db,
  filtros,
  seccionId,
}: {
  db: ClienteDb;
  filtros: FiltrosInteresados;
  seccionId: number | undefined;
}) {
  const pagina = await listarInteresados(db, filtros, seccionId, undefined);
  const href = hrefInteresados(filtros);

  if (!pagina)
    return (
      <div role="alert" style={ESTILO_ALERTA}>
        <span style={{ color: "var(--vm-danger)", display: "inline-flex" }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9"></circle>
            <path d="M12 7v6M12 16.5v.5"></path>
          </svg>
        </span>{" "}
        <div style={{ flex: "1 1 220px", minWidth: "0" }}>
          <p style={{ fontSize: "15px", fontWeight: "700", color: "var(--vm-ink)" }}>No pudimos cargar tus interesados</p>
          <p style={{ fontSize: "14px", lineHeight: "1.5", color: "var(--vm-slate)", marginTop: "2px" }}>
            Puede ser un problema de conexión. Probá de nuevo en unos segundos.
          </p>
        </div>{" "}
        <Link
          href={href}
          prefetch={false}
          style={{ ...estiloBotonContorno, minHeight: "44px", borderColor: "var(--vm-danger)", color: "var(--vm-danger)" }}
        >
          Reintentar
        </Link>
      </div>
    );

  const con = hayFiltros(filtros);
  if (pagina.total === 0 && pagina.filas.length === 0) {
    const vacio = !con;
    return (
      <>
        {con && (
          <p className="num" style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "0" }}>
            Mostrando 0 de {contarInteresados(0)}
          </p>
        )}
        <div
          role="status"
          style={{
            padding: "48px 24px",
            border: "1px dashed var(--vm-line-strong)",
            borderRadius: "12px",
            background: "var(--vm-on-dark)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: "12px",
            textAlign: "center",
          }}
        >
          <span
            aria-hidden="true"
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "50%",
              background: "var(--vm-mist)",
              color: "var(--vm-deep-teal)",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: "800",
            }}
          >
            {vacio ? "@" : "?"}
          </span>
          <h2 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", margin: "0" }}>
            {vacio ? msg("interesadosVacioTitulo") : msg("interesadosSinResultadosTitulo")}
          </h2>
          <p style={{ fontSize: "15px", lineHeight: "1.55", color: "var(--vm-slate)", maxWidth: "480px", margin: "0" }}>
            {vacio ? msg("interesadosVacioTexto") : msg("interesadosSinResultadosTexto")}
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: "10px", marginTop: "4px" }}>
            <Link href={vacio ? "/cuenta/avisos" : "/cuenta/interesados"} style={estiloBotonContorno}>
              {vacio ? "Ver mis avisos" : "Borrar filtros"}
            </Link>
          </div>
        </div>
      </>
    );
  }

  const ahora = new Date();
  const dto = { filas: pagina.filas.map((i) => aFila(i, ahora)), total: pagina.total, siguiente: pagina.siguiente };
  const aplicados: Record<string, string> = {};
  if (filtros.categoria) aplicados.categoria = filtros.categoria;
  if (filtros.aviso) aplicados.aviso = String(filtros.aviso);
  if (filtros.estado) aplicados.estado = filtros.estado;
  if (filtros.q) aplicados.q = filtros.q;
  return <ListaInteresados inicial={dto} filtros={aplicados} hayFiltros={con} />;
}
