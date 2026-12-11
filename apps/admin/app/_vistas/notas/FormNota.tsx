"use client";

import Link from "next/link";
import { useRef, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertaError, ErrorCampo, estiloReintentar } from "@vm/ui/diseno";
import {
  ayudaOrdenHome,
  fechaCorta,
  IMAGEN_NOTA,
  msg,
  resumenErrores,
  validarNota,
  type CampoNota,
  type DestacadaHome,
  type EntradaNota,
  type ImagenNotaMeta,
} from "@vm/validacion";
import type {
  ErrorImagenNota,
  ResultadoGuardarNota,
  ResultadoPedirSubida,
  ResultadoProcesarImagen,
} from "../../_acciones/tipos";
import { BS } from "./estilos";

/*
 * Editor de notas del BackOffice. Portado de BONotaEditor.dc.html (mismo DOM, textos y estilos,
 * tokens en vez de colores sueltos) y conectado: valida con las mismas reglas que el servidor,
 * sube la imagen con una URL firmada (no por una server action: Vercel limita el cuerpo a 4,5 MB)
 * y guarda con la server action `guardarNota`, que vuelve a validar todo.
 * Sin imports con alias «@/»: la verificación de píxeles las usa desde otra app.
 */

/** Las server actions que usa el editor; la pantalla conectada pasa las reales (y la verificación de píxeles, unas falsas). */
export interface AccionesEditor {
  guardar: (entrada: EntradaNota, id: number | null, aceptaPerdida: boolean) => Promise<ResultadoGuardarNota>;
  pedirSubida: (tipo: string) => Promise<ResultadoPedirSubida>;
  procesarImagen: (ruta: string, nombre: string) => Promise<ResultadoProcesarImagen>;
  descartarImagen: (url: string) => Promise<void>;
}

export interface PropsFormNota {
  acciones: AccionesEditor;
  /** null = nota nueva. */
  id: number | null;
  inicial: EntradaNota;
  temas: { slug: string; etiqueta: string }[];
  destacadas: DestacadaHome[];
  /** Formato del cuerpo que el texto no conserva (ver notas-cuerpo.ts). */
  perdidas: { formatos: string[]; estructura: boolean };
  /** Aviso de «guardada» al llegar desde crear (la página recarga con ?ok=). */
  guardadoInicial: { estado: "borrador" | "publicada" | "programada"; fecha: string; urlSitio: string | null; demora: boolean } | null;
}

const ID_CAMPO: Record<CampoNota, string> = {
  titulo: "ne-title",
  bajada: "ne-lead",
  seccion: "ne-cat",
  cuerpo: "ne-body",
  alt: "ne-alt",
  credito: "ne-credit",
  fuente: "ne-src",
  fuenteUrl: "ne-url",
  orden: "ne-ord",
  fecha: "ne-date",
};

const CAMPOS_ORDEN: CampoNota[] = ["titulo", "bajada", "seccion", "cuerpo", "alt", "credito", "fuente", "fuenteUrl", "orden", "fecha"];

const MENSAJE_IMAGEN: Record<ErrorImagenNota, "notaImagenTipo" | "notaImagenPeso" | "notaImagenAncho" | "notaImagenError" | "notaImagenLimite"> = {
  tipo: "notaImagenTipo",
  peso: "notaImagenPeso",
  ancho: "notaImagenAncho",
  error: "notaImagenError",
  limite: "notaImagenLimite",
};

function tamanoLegible(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`;
}

const estiloSeccion = {
  background: "var(--vm-on-dark)",
  border: "1px solid var(--vm-on-dark-muted)",
  borderRadius: "10px",
  padding: "18px",
  display: "flex",
  flexDirection: "column",
  gap: "12px",
} as const;

const estiloTituloSeccion = { fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "18px", margin: "0" } as const;
const estiloCampo = { display: "flex", flexDirection: "column", gap: "4px" } as const;

function Obligatorio() {
  return (
    <>
      {" "}
      <span className="req" aria-hidden="true">
        *
      </span>
      <span className="sr"> (obligatorio)</span>
    </>
  );
}

export function FormNota({ acciones, id, inicial, temas, destacadas, perdidas, guardadoInicial }: PropsFormNota) {
  const router = useRouter();
  const [v, setV] = useState<EntradaNota>(inicial);
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [srv, setSrv] = useState(false);
  const [noExiste, setNoExiste] = useState(false);
  const [erroresSrv, setErroresSrv] = useState<Partial<Record<string, string>>>({});
  const [confirmar, setConfirmar] = useState(false);
  const [guardado, setGuardado] = useState<{ texto: string; urlSitio: string | null } | null>(() =>
    guardadoInicial
      ? {
          texto:
            guardadoInicial.estado === "publicada"
              ? "Guardamos y publicamos la nota."
              : guardadoInicial.estado === "programada"
                ? msg("notaGuardadaProgramada").replace("{fecha}", guardadoInicial.fecha)
                : "Guardamos la nota como borrador.",
          urlSitio: guardadoInicial.urlSitio,
        }
      : null,
  );
  const [demora, setDemora] = useState(guardadoInicial?.demora ?? false);
  const [subiendo, setSubiendo] = useState(false);
  const [errorImagen, setErrorImagen] = useState<string | null>(null);
  // Imágenes subidas en esta sesión que todavía no están en ninguna nota guardada.
  const subidas = useRef(new Set<string>());
  const guardadas = useRef(inicial.imagenUrl);

  const pub = v.estado === "publicada";
  const nuevo = id === null;
  const errores = validarNota(v);
  const malos = CAMPOS_ORDEN.filter((c) => errores[c]);
  const mostrar = (c: CampoNota): string => (tried ? (errores[c] ?? erroresSrv[c] ?? "") : "");

  const cambiar = (patch: Partial<EntradaNota>) => {
    setV((a) => ({ ...a, ...patch }));
    setGuardado(null);
    setConfirmar(false);
  };
  const texto = (campo: keyof EntradaNota) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    cambiar({ [campo]: e.target.value } as Partial<EntradaNota>);

  const formatosPerdidos = [...perdidas.formatos, ...(perdidas.estructura ? ["estructura"] : [])].join(", ");
  const hayPerdidas = formatosPerdidos !== "";

  async function guardar(aceptaPerdida = false) {
    if (busy) return;
    if (malos.length > 0) {
      setTried(true);
      setGuardado(null);
      document.getElementById(ID_CAMPO[malos[0] as CampoNota])?.focus();
      return;
    }
    setBusy(true);
    setSrv(false);
    setNoExiste(false);
    setConfirmar(false);
    try {
      const r = await acciones.guardar(v, id, aceptaPerdida);
      if (r.tipo === "ok") {
        subidas.current.delete(v.imagenUrl);
        guardadas.current = v.imagenUrl;
        setTried(false);
        setErroresSrv({});
        if (nuevo) {
          const ok = r.estado === "publicada" ? (r.programada ? "programada" : "publicada") : "borrador";
          router.replace(`/bo/notas/${r.id}?ok=${ok}${r.sitioAvisado ? "" : "&demora=1"}`);
          return;
        }
        setDemora(!r.sitioAvisado);
        setGuardado({
          texto:
            r.estado === "publicada"
              ? r.programada
                ? msg("notaGuardadaProgramada").replace("{fecha}", fechaCorta(v.fecha))
                : "Guardamos y publicamos la nota."
              : "Guardamos la nota como borrador.",
          urlSitio: r.urlSitio,
        });
        router.refresh();
      } else if (r.tipo === "validacion") {
        setErroresSrv(r.errores);
        setTried(true);
      } else if (r.tipo === "confirmar_formato") {
        setConfirmar(true);
      } else if (r.tipo === "no_existe") {
        setNoExiste(true);
      } else {
        setSrv(true);
      }
    } catch {
      setSrv(true);
    } finally {
      setBusy(false);
    }
  }

  async function subirImagen(e: ChangeEvent<HTMLInputElement>) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setErrorImagen(null);
    if (archivo.type !== "image/jpeg" && archivo.type !== "image/png") return setErrorImagen(msg("notaImagenTipo"));
    if (archivo.size > IMAGEN_NOTA.maximoBytes) return setErrorImagen(msg("notaImagenPeso"));
    setSubiendo(true);
    try {
      const pedido = await acciones.pedirSubida(archivo.type);
      if (pedido.tipo !== "ok") return setErrorImagen(msg(MENSAJE_IMAGEN[pedido.error]));
      const cuerpo = new FormData();
      cuerpo.append("cacheControl", "3600");
      cuerpo.append("", archivo);
      const subida = await fetch(pedido.urlSubida, { method: "PUT", body: cuerpo, headers: { "x-upsert": "false" } });
      if (!subida.ok) return setErrorImagen(msg("notaImagenError"));
      const final = await acciones.procesarImagen(pedido.ruta, archivo.name);
      if (final.tipo !== "ok") return setErrorImagen(msg(MENSAJE_IMAGEN[final.error]));
      subidas.current.add(final.url);
      cambiar({ imagenUrl: final.url, imagenMeta: final.meta });
    } catch {
      setErrorImagen(msg("notaImagenError"));
    } finally {
      setSubiendo(false);
    }
  }

  function quitarImagen() {
    // Una imagen que recién subimos y no se guardó en ninguna nota se borra del Storage ya; la de una
    // nota guardada se borra cuando se guarda el cambio.
    if (subidas.current.has(v.imagenUrl)) {
      subidas.current.delete(v.imagenUrl);
      void acciones.descartarImagen(v.imagenUrl);
    }
    setErrorImagen(null);
    cambiar({ imagenUrl: "", imagenMeta: null, alt: "" });
  }

  const meta: ImagenNotaMeta | null = v.imagenMeta;
  const ordenAyuda = ayudaOrdenHome(destacadas, id, v.orden);

  return (
    <>
      <p style={{ margin: "0" }}>
        <Link className="lnk" href="/bo/notas">
          ← Volver a Notas
        </Link>
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-end", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
        <div style={{ minWidth: "0" }}>
          <h1 style={{ fontFamily: "var(--vm-font-display)", fontWeight: "800", fontSize: "28px", letterSpacing: "-0.01em", margin: "0" }}>
            {nuevo ? "Nueva nota" : "Editar nota"}
          </h1>
          <p style={{ fontSize: "14px", color: "var(--vm-slate)", margin: "2px 0 0" }}>
            Los campos con <span className="req">*</span> son obligatorios para publicar. Para guardar como borrador alcanza con el título.
          </p>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <button type="button" onClick={() => void guardar()} aria-busy={busy ? "true" : "false"} disabled={busy} style={BS.d}>
            {busy ? "Guardando…" : pub ? "Guardar y publicar" : "Guardar borrador"}
          </button>
        </div>
      </div>
      {srv && !busy && (
        <AlertaError
          titulo="No pudimos guardar la nota"
          texto="Tu texto sigue acá. Probá de nuevo en unos segundos."
          accion={
            <button type="button" onClick={() => void guardar()} style={estiloReintentar}>
              Reintentar
            </button>
          }
        />
      )}
      {noExiste && <AlertaError titulo="No pudimos guardar la nota" texto={msg("notaNoExiste")} />}
      {guardado && (
        <div
          role="status"
          style={{ padding: "12px 14px", borderRadius: "8px", background: "var(--vm-mint)", color: "var(--vm-deep-teal)", fontSize: "14px", fontWeight: "600" }}
        >
          {guardado.texto}
          {demora ? ` ${msg("notaSitioDemora")}` : ""}
          {guardado.urlSitio && (
            <>
              {" "}
              <a className="lnk" href={guardado.urlSitio} target="_blank" rel="noopener">
                Ver en el sitio
              </a>
            </>
          )}
        </div>
      )}
      {tried && malos.length > 0 && (
        <div role="alert" style={{ padding: "12px 14px", borderRadius: "8px", background: "var(--vm-danger-bg)", color: "var(--vm-danger)", fontSize: "14px" }}>
          <strong>Faltan datos para publicar:</strong> {resumenErrores(errores)}
        </div>
      )}
      <div className="g2b" style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.6fr) minmax(0, 1fr)", gap: "16px", alignItems: "start" }}>
        <section aria-label="Contenido" style={{ ...estiloSeccion, gap: "16px" }}>
          <div style={estiloCampo}>
            <label className="lbl" htmlFor="ne-title">
              Título
              <Obligatorio />
            </label>
            <input
              id="ne-title"
              className="fld"
              value={v.titulo}
              onChange={texto("titulo")}
              aria-invalid={mostrar("titulo") ? "true" : "false"}
              aria-describedby="h-title e-title"
              placeholder="Por ejemplo: Cuánto cobra un operario petrolero en 2026"
            />
            <span id="h-title" className="hint num">
              {v.titulo.length} de 120 caracteres
            </span>
            <ErrorCampo id="e-title" mensaje={mostrar("titulo")} />
          </div>
          <div style={estiloCampo}>
            <label className="lbl" htmlFor="ne-lead">
              Bajada
              <Obligatorio />
            </label>
            <textarea
              id="ne-lead"
              className="fld"
              value={v.bajada}
              onChange={texto("bajada")}
              aria-invalid={mostrar("bajada") ? "true" : "false"}
              aria-describedby="h-lead e-lead"
              placeholder="Una o dos oraciones que resuman la nota"
              style={{ minHeight: "80px" }}
            ></textarea>
            <span id="h-lead" className="hint num">
              {v.bajada.length} de 220 caracteres
            </span>
            <ErrorCampo id="e-lead" mensaje={mostrar("bajada")} />
          </div>
          <div style={estiloCampo}>
            <label className="lbl" htmlFor="ne-cat">
              Tema
              <Obligatorio />
            </label>
            <select
              id="ne-cat"
              className="fld"
              value={v.seccion}
              onChange={texto("seccion")}
              aria-invalid={mostrar("seccion") ? "true" : "false"}
              aria-describedby="e-cat"
            >
              <option value="">Elegí un tema</option>
              {temas.map((t) => (
                <option key={t.slug} value={t.slug}>
                  {t.etiqueta}
                </option>
              ))}
            </select>
            <ErrorCampo id="e-cat" mensaje={mostrar("seccion")} />
          </div>
          <div style={estiloCampo}>
            <label className="lbl" htmlFor="ne-body">
              Cuerpo
              <Obligatorio />
            </label>
            <textarea
              id="ne-body"
              className="fld"
              value={v.cuerpo}
              onChange={texto("cuerpo")}
              aria-invalid={mostrar("cuerpo") ? "true" : "false"}
              aria-describedby="h-body e-body"
              placeholder="Escribí la nota. Separá los párrafos con una línea en blanco."
              style={{ minHeight: "260px" }}
            ></textarea>
            <span id="h-body" className="hint num">
              {v.cuerpo.length} caracteres · mínimo 300 para publicar
            </span>
            {hayPerdidas && (
              <span className="hint" style={{ color: "var(--vm-warning)" }}>
                {msg("notaFormatoPerdido").replace("{formato}", formatosPerdidos)}
              </span>
            )}
            <ErrorCampo id="e-body" mensaje={mostrar("cuerpo")} />
            {confirmar && (
              <div role="group" aria-label="Confirmar acción" style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                <p style={{ margin: "0", fontSize: "14px", fontWeight: "600", color: "var(--vm-danger)" }}>
                  {msg("notaFormatoConfirmar").replace("{formato}", formatosPerdidos)}
                </p>
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  <button type="button" onClick={() => void guardar(true)} style={BS.rf}>
                    {msg("notaFormatoConfirmarBoton")}
                  </button>
                  <button type="button" onClick={() => setConfirmar(false)} style={BS.g}>
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <section aria-labelledby="h-img" style={estiloSeccion}>
            <h2 id="h-img" style={estiloTituloSeccion}>
              Imagen principal
            </h2>
            {v.imagenUrl && (
              <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
                {/* eslint-disable-next-line @next/next/no-img-element -- la CSP deja cargar solo el Storage de este Supabase */}
                <img
                  src={v.imagenUrl}
                  alt=""
                  width={96}
                  height={64}
                  style={{ width: "96px", height: "64px", borderRadius: "6px", objectFit: "cover", background: "linear-gradient(135deg, var(--vm-teal), var(--vm-deep-teal))" }}
                />
                <div style={{ minWidth: "0" }}>
                  <p className="num" style={{ margin: "0", fontSize: "13px", fontWeight: "700", overflowWrap: "anywhere" }}>
                    {meta?.nombre ?? "imagen"}
                  </p>
                  {meta && (
                    <p className="hint" style={{ margin: "0" }}>
                      {meta.ancho} × {meta.alto} · {tamanoLegible(meta.bytes)}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={quitarImagen}
                  style={{ ...BS.g, minHeight: "44px", padding: "0 12px", fontSize: "13px", marginLeft: "auto" }}
                >
                  Quitar
                </button>
              </div>
            )}
            {!v.imagenUrl && !subiendo && (
              <label
                style={{ padding: "18px", border: "2px dashed var(--vm-line-strong)", borderRadius: "8px", background: "var(--vm-surface-alt)", textAlign: "center", cursor: "pointer", display: "flex", flexDirection: "column", gap: "6px", alignItems: "center" }}
              >
                <span style={{ fontSize: "14px", fontWeight: "700" }}>Elegí una imagen</span>
                <span className="hint">JPG o PNG · mínimo 1200 px de ancho · hasta 5 MB</span>
                <input
                  type="file"
                  accept="image/jpeg,image/png"
                  onChange={(e) => void subirImagen(e)}
                  style={{ position: "absolute", width: "1px", height: "1px", opacity: "0" }}
                />
                <span style={BS.g}>Subir imagen</span>
              </label>
            )}
            {subiendo && (
              <p role="status" className="hint" style={{ margin: "0", padding: "18px", border: "2px dashed var(--vm-line-strong)", borderRadius: "8px", background: "var(--vm-surface-alt)", textAlign: "center" }}>
                {msg("notaImagenSubiendo")}
              </p>
            )}
            {errorImagen && <ErrorCampo id="e-img" mensaje={errorImagen} />}
            <div style={estiloCampo}>
              <label className="lbl" htmlFor="ne-alt">
                Texto alternativo
                <Obligatorio />
              </label>
              <input
                id="ne-alt"
                className="fld"
                value={v.alt}
                onChange={texto("alt")}
                aria-invalid={mostrar("alt") ? "true" : "false"}
                aria-describedby="h-alt e-alt"
                placeholder="Qué se ve en la imagen, para quien no puede verla"
              />
              <span id="h-alt" className="hint num">
                {v.imagenUrl ? "Obligatorio porque la nota tiene imagen." : "Se pide cuando subís una imagen."}
              </span>
              <ErrorCampo id="e-alt" mensaje={mostrar("alt")} />
            </div>
            <div style={estiloCampo}>
              <label className="lbl" htmlFor="ne-credit">
                Crédito de la imagen <span style={{ fontWeight: "500", color: "var(--vm-slate)" }}>(opcional)</span>
              </label>
              <input
                id="ne-credit"
                className="fld"
                value={v.credito}
                onChange={texto("credito")}
                aria-invalid={mostrar("credito") ? "true" : "false"}
                aria-describedby="h-credit e-credit"
                placeholder="Por ejemplo: Foto: Archivo vacamuerta.co"
              />
              <span id="h-credit" className="hint num">
                Se muestra debajo de la imagen.
              </span>
              <ErrorCampo id="e-credit" mensaje={mostrar("credito")} />
            </div>
          </section>
          <section aria-labelledby="h-src" style={estiloSeccion}>
            <h2 id="h-src" style={estiloTituloSeccion}>
              Fuente
            </h2>
            <div style={estiloCampo}>
              <label className="lbl" htmlFor="ne-src">
                Nombre de la fuente
                <Obligatorio />
              </label>
              <input
                id="ne-src"
                className="fld"
                value={v.fuente}
                onChange={texto("fuente")}
                aria-invalid={mostrar("fuente") ? "true" : "false"}
                aria-describedby="h-src-hint e-src"
                placeholder="Organismo, empresa o relevamiento"
              />
              <span id="h-src-hint" className="hint num">
                Se muestra al pie de la nota.
              </span>
              <ErrorCampo id="e-src" mensaje={mostrar("fuente")} />
            </div>
            <div style={estiloCampo}>
              <label className="lbl" htmlFor="ne-url">
                Enlace a la fuente <span style={{ fontWeight: "500", color: "var(--vm-slate)" }}>(opcional)</span>
              </label>
              <input
                id="ne-url"
                className="fld"
                value={v.fuenteUrl}
                onChange={texto("fuenteUrl")}
                aria-invalid={mostrar("fuenteUrl") ? "true" : "false"}
                aria-describedby="h-url e-url"
                type="url"
                placeholder="https://"
              />
              <span id="h-url" className="hint num">
                Si lo completás, tiene que empezar con https://
              </span>
              <ErrorCampo id="e-url" mensaje={mostrar("fuenteUrl")} />
            </div>
          </section>
          <section aria-labelledby="h-pub" style={estiloSeccion}>
            <h2 id="h-pub" style={estiloTituloSeccion}>
              Publicación
            </h2>
            <fieldset style={{ border: "0", margin: "0", padding: "0", display: "flex", flexDirection: "column", gap: "6px" }}>
              <legend className="lbl" style={{ marginBottom: "6px" }}>
                Estado
                <Obligatorio />
              </legend>
              <label style={{ minHeight: "44px", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", cursor: "pointer" }}>
                <input
                  type="radio"
                  name="ne-st"
                  checked={!pub}
                  onChange={() => cambiar({ estado: "borrador" })}
                  style={{ width: "20px", height: "20px", accentColor: "var(--vm-deep-teal)" }}
                />
                Borrador · no se ve en el sitio
              </label>
              <label style={{ minHeight: "44px", display: "flex", alignItems: "center", gap: "10px", fontSize: "15px", cursor: "pointer" }}>
                <input
                  type="radio"
                  name="ne-st"
                  checked={pub}
                  onChange={() => cambiar({ estado: "publicada" })}
                  style={{ width: "20px", height: "20px", accentColor: "var(--vm-deep-teal)" }}
                />
                Publicada · se ve en Notas
              </label>
            </fieldset>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "12px" }} className="vm-sb">
              <span id="l-feat" style={{ fontSize: "15px", fontWeight: "700" }}>
                Destacada en la Home
              </span>
              <button
                type="button"
                role="switch"
                className="tgl"
                aria-checked={v.destacada ? "true" : "false"}
                aria-labelledby="l-feat"
                onClick={() => cambiar({ destacada: !v.destacada })}
              >
                <span></span>
              </button>
            </div>
            {v.destacada && !pub && (
              <p className="hint" style={{ margin: "0" }}>
                {msg("notaDestacadaBorrador")}
              </p>
            )}
            {v.destacada && (
              <div style={estiloCampo}>
                <label className="lbl" htmlFor="ne-ord">
                  Orden en la Home
                  <Obligatorio />
                </label>
                <select
                  id="ne-ord"
                  className="fld"
                  value={v.orden}
                  onChange={texto("orden")}
                  aria-invalid={mostrar("orden") ? "true" : "false"}
                  aria-describedby="h-ord e-ord"
                  style={{ maxWidth: "200px" }}
                >
                  <option value="">Elegí el orden</option>
                  {["1", "2", "3", "4", "5"].map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
                <span id="h-ord" className="hint">
                  {ordenAyuda}
                </span>
                <ErrorCampo id="e-ord" mensaje={mostrar("orden")} />
              </div>
            )}
            <div style={estiloCampo}>
              <label className="lbl" htmlFor="ne-date">
                Fecha de publicación
              </label>
              <input
                id="ne-date"
                className="fld"
                type="date"
                value={v.fecha}
                onChange={texto("fecha")}
                aria-invalid={mostrar("fecha") ? "true" : "false"}
                aria-describedby="h-date e-date"
                style={{ maxWidth: "200px" }}
              />
              <span id="h-date" className="hint">
                Si elegís una fecha futura, se publica sola ese día.
              </span>
              <ErrorCampo id="e-date" mensaje={mostrar("fecha")} />
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
