"use client";

import Link from "next/link";
import { useId, useRef, useState, type CSSProperties, type FormEvent, type ReactNode } from "react";
import { AlertaAviso, AlertaError, ErrorCampo } from "@vm/ui/diseno";
import {
  CONSULTA_POR_SECCION,
  LARGO_MAXIMO_MENSAJE_CONSULTA,
  LARGO_MAXIMO_NOMBRE_ENVIO,
  LARGO_MAXIMO_TELEFONO_CONTACTO,
  CV_MAXIMO_BYTES,
  MIME_CV,
  campoPregunta,
  esquemaConsulta,
  esquemaPostulacion,
  medioDeSeccion,
  msg,
  msgCon,
  textoIntencion,
  validar,
  validarDeclaracionCv,
  validarRespuestas,
  type ErroresPorCampo,
} from "@vm/validacion";
import { enviarAlAnunciante, pedirSubidaCv, type EstadoEnvio } from "./acciones";
import { precargarRecaptcha, tokenRecaptcha, type ConfigRecaptcha } from "./recaptcha-cliente";

/**
 * Formulario de consulta (Inmuebles, Vehículos, Servicios: FichaInmueble, FichaVehiculo,
 * FichaProveedor) y de postulación (Empleos). Es uno solo: la sección es un dato y decide el medio
 * (`medioDeSeccion`), los chips y los textos (`CONSULTA_POR_SECCION`); lo que cambia es qué campos
 * se dibujan (preguntas del anunciante y CV solo existen en la postulación).
 *
 * Sin modales (F-12): el formulario vive dentro de la tarjeta o de la sección de la ficha. Valida en
 * el cliente con los mismos esquemas que el servidor. Los mensajes de estado van en una región
 * aria-live; el éxito mueve el foco al título.
 */
export interface PropsFormularioAviso {
  aviso: { id: number; titulo: string; codigo: string };
  /** Slug de la sección del aviso: empleos, inmuebles, vehiculos o servicios. */
  seccion: string;
  preguntas?: { id: number; texto: string }[];
  pedirCv?: boolean;
  recaptcha: ConfigRecaptcha | null;
  /** Dónde sigue la persona después de enviar («Seguir buscando…»). */
  hrefSeguir: string;
  /** La postulación se envió (también cuando ya existía: el servidor responde igual). */
  alTerminar?: () => void;
  /** Título del formulario, para nombrarlo ante lectores de pantalla. */
  idTitulo?: string;
  /** Ya se había enviado antes (lo recuerda el navegador): se abre mostrando «Ya te postulaste…». */
  yaEnviado?: boolean;
}

const sCampo: CSSProperties = { display: "flex", flexDirection: "column", gap: "6px" };
const sBoton: CSSProperties = {
  height: "52px",
  border: "0",
  borderRadius: "8px",
  background: "var(--vm-yellow)",
  color: "var(--vm-ink)",
  font: "inherit",
  fontSize: "16px",
  fontWeight: "700",
  cursor: "pointer",
};

function Obligatorio() {
  return <span className="sr"> (obligatorio)</span>;
}

function Opcional() {
  return <span style={{ fontWeight: "400", color: "var(--vm-slate)", fontSize: "13px" }}> {msg("formOpcional")}</span>;
}

/** Texto legal: «Términos» y «Política de privacidad» son enlaces (Diseño FichaInmueble). */
function TextoLegal() {
  const partes = msg("consultaPrivacidad").split(/(Términos|Política de privacidad)/);
  return (
    <p style={{ fontSize: "12px", lineHeight: "1.5", color: "var(--vm-slate)" }}>
      {partes.map((t, i) =>
        t === "Términos" ? (
          <a key={i} href="/terminos" style={{ color: "var(--vm-teal)" }}>
            {t}
          </a>
        ) : t === "Política de privacidad" ? (
          <a key={i} href="/privacidad" style={{ color: "var(--vm-teal)" }}>
            {t}
          </a>
        ) : (
          t
        ),
      )}
    </p>
  );
}

function AvisoRecaptcha() {
  return <p style={{ fontSize: "12px", lineHeight: "1.5", color: "var(--vm-slate)" }}>{msg("formRecaptcha")}</p>;
}

function Estado({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-live="polite" className="sr">
      {children}
    </div>
  );
}

export function FormularioAviso({ aviso, seccion, preguntas = [], pedirCv = false, recaptcha, hrefSeguir, alTerminar, idTitulo, yaEnviado = false }: PropsFormularioAviso) {
  const medio = medioDeSeccion(seccion);
  const postula = medio === "postulacion";
  const config = CONSULTA_POR_SECCION[seccion] ?? null;
  const base = useId();
  const id = (c: string) => `${base}-${c}`;
  const formulario = useRef<HTMLFormElement>(null);
  const tituloExito = useRef<HTMLHeadingElement>(null);
  const archivo = useRef<HTMLInputElement>(null);

  const [estado, setEstado] = useState<EstadoEnvio>({ estado: "inicial" });
  const [errores, setErrores] = useState<ErroresPorCampo>({});
  const [enviando, setEnviando] = useState<null | "subiendo" | "enviando">(null);
  const [mensaje, setMensaje] = useState("");
  const [intencion, setIntencion] = useState<number | null>(null);
  const [nombreCv, setNombreCv] = useState<string | null>(null);
  // Permiso de subida del CV que sigue vigente: si el envío falla por otra cosa, no se vuelve a subir.
  const [cvToken, setCvToken] = useState<string | null>(null);
  const [enviado, setEnviado] = useState(yaEnviado);

  const invalido = (c: string) => (errores[c] ? true : undefined);
  const describe = (c: string, extra?: string) => [extra, errores[c] ? id(`e-${c}`) : undefined].filter(Boolean).join(" ") || undefined;

  function enfocarPrimerError() {
    window.requestAnimationFrame(() => {
      const el = formulario.current?.querySelector<HTMLElement>('[aria-invalid="true"]');
      el?.focus();
      el?.scrollIntoView?.({ block: "center", behavior: "smooth" });
    });
  }

  function elegirIntencion(i: number) {
    if (!config) return;
    const it = config.intenciones[i]!;
    setIntencion(i);
    setMensaje(textoIntencion(it, aviso));
  }

  async function alEnviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const fd = new FormData(e.currentTarget);
    const campo = (k: string) => (typeof fd.get(k) === "string" ? (fd.get(k) as string) : "");
    const entrada = { nombre: campo("nombre"), email: campo("email"), telefono: campo("telefono"), mensaje: postula ? campo("mensaje") : mensaje };

    // 1. Mismas reglas que el servidor.
    const v = validar(postula ? esquemaPostulacion : esquemaConsulta, entrada);
    const errs: ErroresPorCampo = v.ok ? {} : { ...v.errores };
    const respuestasCrudas: Record<string, string> = {};
    if (postula) {
      for (const p of preguntas) respuestasCrudas[campoPregunta(p.id)] = campo(campoPregunta(p.id));
      const r = validarRespuestas(
        preguntas.map((p) => p.id),
        respuestasCrudas,
      );
      if (!r.ok) Object.assign(errs, r.errores);
    }
    const elegido = archivo.current?.files?.[0] ?? null;
    if (postula && pedirCv && !cvToken) {
      if (!elegido) errs.cv = msg("ctoCvObligatorio");
      else {
        const d = validarDeclaracionCv(elegido.name, elegido.size);
        if (!d.ok) errs.cv = msg(d.error === "tipo" ? "ctoCvTipo" : "ctoCvPeso");
      }
    }
    if (Object.keys(errs).length > 0) {
      setErrores(errs);
      setEstado({ estado: "inicial" });
      enfocarPrimerError();
      return;
    }
    setErrores({});
    setEstado({ estado: "inicial" });

    try {
      // 2. CV: pedir permiso de subida al servidor y subir el archivo directo al Storage privado.
      let token = cvToken;
      if (postula && pedirCv && !token && elegido) {
        setEnviando("subiendo");
        const rc = await tokenRecaptcha(recaptcha, "cv_subida");
        const permiso = await pedirSubidaCv({ avisoId: aviso.id, nombre: elegido.name, bytes: elegido.size, email: entrada.email, recaptcha: rc });
        if (permiso.tipo === "error") {
          if (permiso.error === "tipo" || permiso.error === "peso" || permiso.error === "error") setErrores({ cv: permiso.mensaje });
          else setEstado({ estado: "error", error: permiso.mensaje });
          setEnviando(null);
          if (permiso.error === "tipo" || permiso.error === "peso" || permiso.error === "error") enfocarPrimerError();
          return;
        }
        // Algunos navegadores dejan vacío el tipo de un .doc/.docx: el bucket pide el tipo exacto.
        const tipoCv = validarDeclaracionCv(elegido.name, elegido.size);
        const cuerpo = new FormData();
        cuerpo.append("cacheControl", "3600");
        cuerpo.append("", tipoCv.ok ? new File([elegido], elegido.name, { type: MIME_CV[tipoCv.tipo] }) : elegido);
        const subida = await fetch(permiso.urlSubida, { method: "PUT", body: cuerpo, headers: { "x-upsert": "false" } }).catch(() => null);
        if (!subida?.ok) {
          setErrores({ cv: msg("ctoCvSubida") });
          setEnviando(null);
          enfocarPrimerError();
          return;
        }
        token = permiso.token;
        setCvToken(token);
      }

      // 3. Envío.
      setEnviando("enviando");
      const envio = new FormData();
      envio.set("avisoId", String(aviso.id));
      envio.set("nombre", entrada.nombre);
      envio.set("email", entrada.email);
      envio.set("telefono", entrada.telefono);
      envio.set("mensaje", entrada.mensaje);
      for (const [k, val] of Object.entries(respuestasCrudas)) envio.set(k, val);
      if (token) envio.set("cvToken", token);
      envio.set("recaptcha", (await tokenRecaptcha(recaptcha, "enviar_contacto")) ?? "");
      const r = await enviarAlAnunciante(estado, envio);
      setEstado(r);
      if (r.cvConservado === false) setCvToken(null);
      if (r.errores && Object.keys(r.errores).length > 0) {
        setErrores(r.errores);
        enfocarPrimerError();
      }
      if (r.estado === "enviado") {
        setEnviado(true);
        alTerminar?.();
        window.requestAnimationFrame(() => tituloExito.current?.focus());
      }
    } catch {
      setEstado({ estado: "error", error: msg("errorServidor") });
    } finally {
      setEnviando(null);
    }
  }

  // ---- Éxito (y «ya enviaste»): una tarjeta en el lugar del formulario.
  if (enviado) {
    // «Ya te postulaste…» solo lo dice el propio navegador al volver a abrir la ficha (lo recuerda él,
    // no el servidor): lo que responde el servidor a un envío repetido es la pantalla de éxito de siempre.
    const yaExistia = yaEnviado && estado.estado !== "enviado";
    const titulo = postula ? msg("postularEnviadaTitulo") : msg(config?.enviada ?? "consultaEnviadaConsulta");
    return (
      <div role="status" style={{ display: "flex", flexDirection: "column", gap: "12px", alignItems: "flex-start" }}>
        {yaExistia ? (
          <AlertaAviso titulo={postula ? msg("postularYaPostulado") : msg("consultaYaEnviada")} />
        ) : (
          <>
            <span
              aria-hidden="true"
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "var(--vm-mint)",
                color: "var(--vm-deep-teal)",
                fontSize: "26px",
                fontWeight: "800",
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              ✓
            </span>
            <h3
              ref={tituloExito}
              tabIndex={-1}
              style={{ fontFamily: "var(--vm-font-display)", fontWeight: "700", fontSize: "22px", color: "var(--vm-deep-teal)", outline: "none" }}
            >
              {titulo}
            </h3>
            <p style={{ fontSize: "15px", lineHeight: "1.6", color: "var(--vm-slate)" }}>
              {postula ? msg(estado.confirmacion === false ? "postularEnviadaTextoSinEmail" : "postularEnviadaTexto") : msg("consultaEnviadaTexto")}
            </p>
          </>
        )}
        <Link
          href={hrefSeguir}
          className="btn-g"
          style={{
            height: "48px",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 22px",
            borderRadius: "8px",
            border: "1.5px solid var(--vm-deep-teal)",
            background: "var(--vm-on-dark)",
            color: "var(--vm-deep-teal)",
            fontSize: "15px",
            fontWeight: "700",
            textDecoration: "none",
          }}
        >
          {postula ? msg("postularSeguirBuscando") : msgCon("consultaSeguirBuscando", { categoria: config?.categoria ?? "" })}
        </Link>
      </div>
    );
  }

  const hayErrores = Object.keys(errores).length > 0;
  return (
    <form
      ref={formulario}
      onSubmit={alEnviar}
      onFocus={() => precargarRecaptcha(recaptcha)}
      noValidate
      aria-labelledby={idTitulo}
      aria-busy={enviando !== null}
      data-medio={medio}
      style={{ display: "flex", flexDirection: "column", gap: "14px" }}
    >
      <Estado>
        {enviando === "subiendo" ? msg("formCvSubiendo") : enviando === "enviando" ? msg("formEnviando") : hayErrores ? msg("formRevisar") : ""}
      </Estado>
      {estado.estado === "error" && (
        <AlertaError titulo={postula ? msg("formErrorPostulacion") : msg("formErrorConsulta")} texto={estado.error ?? msg("formReintentar")} />
      )}

      {!postula && config && (
        <div>
          <p id={id("intencion")} style={{ fontSize: "14px", fontWeight: "700" }}>
            {msg("consultaIntencion")}
          </p>
          <div role="group" aria-labelledby={id("intencion")} style={{ marginTop: "10px", display: "flex", flexWrap: "wrap", gap: "8px" }}>
            {config.intenciones.map((it, i) => {
              const sel = intencion === i;
              return (
                <button
                  key={it.etiqueta}
                  type="button"
                  aria-pressed={sel}
                  onClick={() => elegirIntencion(i)}
                  style={{
                    minHeight: "44px",
                    padding: "0 16px",
                    borderRadius: "999px",
                    font: "inherit",
                    fontSize: "14px",
                    fontWeight: "600",
                    cursor: "pointer",
                    border: `1px solid ${sel ? "var(--vm-deep-teal)" : "var(--vm-line-accent)"}`,
                    background: sel ? "var(--vm-deep-teal)" : "var(--vm-on-dark)",
                    color: sel ? "var(--vm-on-dark)" : "var(--vm-ink)",
                  }}
                >
                  {it.etiqueta}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {!postula && (
        <label style={{ ...sCampo, fontSize: "13px", fontWeight: 600 }}>
          {msg("consultaMensaje")}
          <textarea
            className="fld"
            name="mensaje"
            rows={4}
            maxLength={LARGO_MAXIMO_MENSAJE_CONSULTA}
            value={mensaje}
            onChange={(e) => {
              setMensaje(e.target.value);
              setIntencion(null);
            }}
            aria-invalid={invalido("mensaje")}
            aria-describedby={describe("mensaje")}
            style={{ resize: "vertical", padding: "12px", fontSize: "15px", lineHeight: "1.45", minHeight: "104px" }}
          />
          <ErrorCampo id={id("e-mensaje")} mensaje={errores.mensaje} />
        </label>
      )}

      <label style={{ ...sCampo, fontSize: "13px", fontWeight: 600 }}>
        <span>
          {postula ? msg("formNombreApellido") : msg("formNombre")}
          <Obligatorio />
        </span>
        <input
          className="fld"
          type="text"
          name="nombre"
          autoComplete="name"
          required
          maxLength={LARGO_MAXIMO_NOMBRE_ENVIO}
          placeholder={postula ? undefined : msg("formNombrePlaceholder")}
          aria-invalid={invalido("nombre")}
          aria-describedby={describe("nombre")}
          style={{ minHeight: "46px", fontSize: "15px" }}
        />
        <ErrorCampo id={id("e-nombre")} mensaje={errores.nombre} />
      </label>

      <div className="g-form2" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "10px" }}>
        <label style={{ ...sCampo, fontSize: "13px", fontWeight: 600, minWidth: 0 }}>
          <span>
            {msg("formEmail")}
            <Obligatorio />
          </span>
          <input
            className="fld"
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            maxLength={254}
            placeholder={msg("formEmailPlaceholder")}
            aria-invalid={invalido("email")}
            aria-describedby={describe("email")}
            style={{ minHeight: "46px", fontSize: "15px", minWidth: 0 }}
          />
          <ErrorCampo id={id("e-email")} mensaje={errores.email} />
        </label>
        <label style={{ ...sCampo, fontSize: "13px", fontWeight: 600, minWidth: 0 }}>
          <span>
            {msg("formTelefono")}
            {postula ? <Obligatorio /> : <Opcional />}
          </span>
          <input
            className="fld"
            type="tel"
            name="telefono"
            autoComplete="tel"
            inputMode="tel"
            required={postula}
            maxLength={LARGO_MAXIMO_TELEFONO_CONTACTO}
            placeholder={msg("formTelefonoPlaceholder")}
            aria-invalid={invalido("telefono")}
            aria-describedby={describe("telefono")}
            style={{ minHeight: "46px", fontSize: "15px", minWidth: 0 }}
          />
          <ErrorCampo id={id("e-telefono")} mensaje={errores.telefono} />
        </label>
      </div>

      {postula && (
        <label style={{ ...sCampo, fontSize: "13px", fontWeight: 600 }}>
          <span>
            {msg("formMensajeOpcional")}
            <Opcional />
          </span>
          <textarea
            className="fld"
            name="mensaje"
            rows={4}
            maxLength={LARGO_MAXIMO_MENSAJE_CONSULTA}
            aria-invalid={invalido("mensaje")}
            aria-describedby={describe("mensaje")}
            style={{ resize: "vertical", padding: "12px", fontSize: "15px", lineHeight: "1.45", minHeight: "104px" }}
          />
          <ErrorCampo id={id("e-mensaje")} mensaje={errores.mensaje} />
        </label>
      )}

      {postula && pedirCv && (
        <div style={sCampo}>
          <label htmlFor={id("cv")} style={{ fontSize: "13px", fontWeight: 600 }}>
            {msg("formCv")}
            <Obligatorio />
          </label>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "10px" }}>
            <label
              htmlFor={id("cv")}
              className="btn-l"
              style={{
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                padding: "0 16px",
                borderRadius: "8px",
                border: "1px solid var(--vm-line-strong)",
                background: "var(--vm-on-dark)",
                color: "var(--vm-deep-teal)",
                fontSize: "14px",
                fontWeight: "600",
                cursor: "pointer",
              }}
            >
              {msg("formCvElegir")}
            </label>
            {nombreCv && (
              <span style={{ fontSize: "14px", color: "var(--vm-ink)", overflowWrap: "anywhere" }}>{nombreCv}</span>
            )}
            {nombreCv && (
              <button
                type="button"
                className="linkbtn"
                onClick={() => {
                  if (archivo.current) archivo.current.value = "";
                  setNombreCv(null);
                  setCvToken(null);
                }}
                style={{ minHeight: "44px", border: 0, background: "none", font: "inherit", fontSize: "14px", fontWeight: 600, color: "var(--vm-teal)", textDecoration: "underline", cursor: "pointer" }}
              >
                {msg("formCvQuitar")}
              </button>
            )}
          </div>
          <input
            ref={archivo}
            id={id("cv")}
            className="sr"
            type="file"
            name="cv"
            accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            data-max-bytes={CV_MAXIMO_BYTES}
            aria-invalid={invalido("cv")}
            aria-describedby={describe("cv", id("cv-ayuda"))}
            onChange={(e) => {
              setNombreCv(e.target.files?.[0]?.name ?? null);
              setCvToken(null);
            }}
          />
          <span id={id("cv-ayuda")} style={{ fontSize: "13px", color: "var(--vm-slate)" }}>
            {msg("formCvAyuda")}
          </span>
          <ErrorCampo id={id("e-cv")} mensaje={errores.cv} />
        </div>
      )}

      {postula && preguntas.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          <p style={{ fontSize: "14px", fontWeight: "700" }}>{msg("postularPreguntasTitulo")}</p>
          {preguntas.map((p) => {
            const c = campoPregunta(p.id);
            return (
              <fieldset key={p.id} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }} aria-describedby={describe(c)}>
                <legend style={{ padding: 0, fontSize: "15px", fontWeight: 600, color: "var(--vm-ink)", marginBottom: "8px" }}>
                  {p.texto}
                  <Obligatorio />
                </legend>
                <div style={{ display: "flex", gap: "8px" }}>
                  {(["si", "no"] as const).map((v) => (
                    <label key={v} style={{ position: "relative", display: "inline-flex" }}>
                      <input
                        type="radio"
                        name={c}
                        value={v}
                        aria-invalid={invalido(c)}
                        className="vm-pill-input"
                        style={{ position: "absolute", opacity: 0, inset: 0, width: "100%", height: "100%", margin: 0, cursor: "pointer" }}
                      />
                      <span
                        className="vm-pill"
                        style={{
                          minHeight: "44px",
                          minWidth: "72px",
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "0 16px",
                          borderRadius: "999px",
                          fontSize: "15px",
                          fontWeight: 600,
                          border: `${errores[c] ? "2px solid var(--vm-danger)" : "1px solid var(--vm-line-accent)"}`,
                          background: "var(--vm-on-dark)",
                          color: "var(--vm-ink)",
                        }}
                      >
                        {v === "si" ? msg("postularSi") : msg("postularNo")}
                      </span>
                    </label>
                  ))}
                </div>
                <ErrorCampo id={id(`e-${c}`)} mensaje={errores[c]} />
              </fieldset>
            );
          })}
          {errores._ && <ErrorCampo id={id("e-_")} mensaje={errores._} />}
        </div>
      )}

      <button type="submit" className="btn-y" disabled={enviando !== null} aria-busy={enviando !== null} style={{ ...sBoton, opacity: enviando ? 0.7 : 1 }}>
        {enviando === "subiendo"
          ? msg("formCvSubiendo")
          : enviando === "enviando"
            ? msg("formEnviando")
            : postula
              ? msg("postularEnviar")
              : msg(config?.enviar ?? "consultaEnviarConsulta")}
      </button>
      <TextoLegal />
      <AvisoRecaptcha />
    </form>
  );
}
