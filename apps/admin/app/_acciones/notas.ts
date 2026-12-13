"use server";

import { revalidatePath } from "next/cache";
import { crearClienteServicio } from "@vm/db/admin";
import type { Json } from "@vm/db";
import {
  archivoImagenNota,
  camposConError,
  cuerpoAHtml,
  faltantesParaPublicar,
  fechaValida,
  hayPerdidas,
  htmlACuerpo,
  imagenPermitida,
  mensajePublicarFalta,
  msg,
  validarNota,
  type EntradaNota,
  type ErroresNota,
  type ImagenNotaMeta,
} from "@vm/validacion";
import { exigirBackoffice } from "@/lib/acceso";
import { claveLimite, consumirLimite } from "@/lib/limitador";
import { borrarImagenPublica, nombreVisible, pedirSubida, procesarImagen } from "@/lib/notas/imagen";
import { leerNota, listarTemas, type NotaCompleta } from "@/lib/notas/datos";
import { revalidarSitio, urlNotaPublica } from "@/lib/notas/revalidar";
import type {
  ResultadoAccionNota,
  ResultadoGuardarNota,
  ResultadoPedirSubida,
  ResultadoProcesarImagen,
} from "./tipos";

/*
 * Server actions del editor y del listado de notas. Una action se invoca por su cuenta (no la
 * protege el layout): todas empiezan con exigirBackoffice() (sesión + rol superadmin + aal2). La
 * escritura va con la clave de servicio a través de funciones SQL que además exigen el rol del
 * actor, hacen todo en una transacción y dejan la auditoría (sin IP ni user agent).
 */

const URL_LISTADO = "/bo/notas";

const esTexto = (v: unknown): v is string => typeof v === "string";

function idValido(v: unknown): number | null {
  return typeof v === "number" && Number.isSafeInteger(v) && v > 0 ? v : null;
}

function metaValida(v: unknown): ImagenNotaMeta | null {
  if (!v || typeof v !== "object") return null;
  const m = v as Record<string, unknown>;
  const ent = (x: unknown) => typeof x === "number" && Number.isInteger(x) && x > 0 && x < 100_000;
  if (!esTexto(m.nombre) || !ent(m.ancho) || !ent(m.alto) || !ent(m.bytes)) return null;
  return { nombre: nombreVisible(m.nombre), ancho: m.ancho as number, alto: m.alto as number, bytes: m.bytes as number };
}

/** Lo que llega del navegador no se confía: forma estricta, todo texto, nada de campos de más. */
function leerEntrada(v: unknown): EntradaNota | null {
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const textos = ["titulo", "bajada", "seccion", "cuerpo", "imagenUrl", "alt", "credito", "fuente", "fuenteUrl", "orden", "fecha"] as const;
  for (const k of textos) if (!esTexto(o[k]) || (o[k] as string).length > 200_000) return null;
  if (o.estado !== "borrador" && o.estado !== "publicada") return null;
  if (typeof o.destacada !== "boolean") return null;
  return {
    titulo: o.titulo as string,
    bajada: o.bajada as string,
    seccion: o.seccion as string,
    cuerpo: o.cuerpo as string,
    imagenUrl: (o.imagenUrl as string).trim(),
    imagenMeta: metaValida(o.imagenMeta),
    alt: o.alt as string,
    credito: o.credito as string,
    fuente: o.fuente as string,
    fuenteUrl: o.fuenteUrl as string,
    estado: o.estado,
    destacada: o.destacada,
    orden: o.orden as string,
    fecha: o.fecha as string,
  };
}

function aErroresPorCampo(e: ErroresNota): Record<string, string> {
  const salida: Record<string, string> = {};
  for (const c of camposConError(e)) salida[c] = e[c] as string;
  return salida;
}

/** ¿Alguna nota (salvo `excepto`) usa esta imagen? Para no borrar una que sigue en uso. */
async function imagenEnUso(url: string, excepto: number | null): Promise<boolean> {
  let q = crearClienteServicio().from("nota").select("id", { count: "exact", head: true }).eq("imagen_url", url);
  if (excepto !== null) q = q.neq("id", excepto);
  const { count, error } = await q;
  // Ante la duda, no se borra.
  return Boolean(error) || (count ?? 0) > 0;
}

/** Borra una imagen que generó el BackOffice si ninguna otra nota la usa. Nunca toca `ejemplos/`. */
async function limpiarImagen(url: string | null | undefined, excepto: number | null): Promise<void> {
  if (!url) return;
  const archivo = archivoImagenNota(url, process.env.NEXT_PUBLIC_SUPABASE_URL);
  if (!archivo) return;
  if (await imagenEnUso(url, excepto)) return;
  await borrarImagenPublica(archivo);
}

/** Código de error de una función SQL (el texto crudo nunca llega al navegador). */
function codigoDe(error: { message?: string; code?: string } | null): string {
  const m = /nota_[a-z_]+/.exec(error?.message ?? "");
  return m ? m[0] : (error?.code ?? "");
}

const PROGRAMADA_HASTA = (publicadaEn: string | null) => Boolean(publicadaEn) && Date.parse(publicadaEn as string) > Date.now();

// ---------------------------------------------------------------------------------------------
// Crear y editar
// ---------------------------------------------------------------------------------------------

/**
 * Guarda una nota (`id` null = nueva). Vuelve a validar todo en el servidor: publicar exige
 * lo mismo que en el editor. `aceptaPerdida`: la persona confirmó guardar sin el formato del cuerpo
 * (negrita, cursiva…) que el texto no conserva.
 */
export async function guardarNota(entrada: unknown, id: number | null, aceptaPerdida = false): Promise<ResultadoGuardarNota> {
  const { usuario } = await exigirBackoffice();

  const e = leerEntrada(entrada);
  if (!e || (id !== null && idValido(id) === null)) return { tipo: "servidor" };

  const errores = validarNota(e);
  if (Object.keys(errores).length > 0) return { tipo: "validacion", errores: aErroresPorCampo(errores) };

  try {
    const temas = await listarTemas();
    const tema = e.seccion ? temas.find((t) => t.slug === e.seccion) : undefined;
    if (e.seccion && !tema) return { tipo: "validacion", errores: { seccion: msg("notaTema") } };

    const previa: NotaCompleta | null = id !== null ? await leerNota(id) : null;
    if (id !== null && !previa) return { tipo: "no_existe" };

    // Imagen: solo una que generó este BackOffice (o la que la nota ya tenía, como las de ejemplo).
    let imagenUrl = e.imagenUrl;
    let imagenMeta: ImagenNotaMeta | null = e.imagenMeta;
    if (imagenUrl) {
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const permitida = imagenPermitida(imagenUrl, supabaseUrl);
      const propia = archivoImagenNota(imagenUrl, supabaseUrl);
      if (!permitida || (!propia && permitida !== previa?.imagenUrl)) return { tipo: "servidor" };
      imagenUrl = permitida;
      if (previa?.imagenUrl === permitida) imagenMeta = previa.imagenMeta ?? imagenMeta;
    } else {
      imagenMeta = null;
    }

    // Cuerpo: texto → HTML saneado. Si el que había tiene formato que el texto no conserva y el texto
    // no cambió, se deja el HTML original; si cambió, hace falta que la persona lo confirme.
    let cuerpoHtml = cuerpoAHtml(e.cuerpo);
    if (previa?.cuerpoHtml) {
      const anterior = htmlACuerpo(previa.cuerpoHtml);
      if (hayPerdidas(anterior.perdidas)) {
        if (cuerpoAHtml(anterior.texto) === cuerpoHtml) cuerpoHtml = previa.cuerpoHtml;
        else if (!aceptaPerdida) return { tipo: "confirmar_formato" };
      }
    }

    const destacadaEfectiva = e.destacada && e.estado === "publicada";
    const datos: Record<string, Json | undefined> = {
      titulo: e.titulo.trim(),
      bajada: e.bajada.trim(),
      cuerpo_html: cuerpoHtml,
      seccion_id: tema?.id ?? null,
      imagen_url: imagenUrl || null,
      imagen_alt: e.alt.trim(),
      imagen_credito: e.credito.trim(),
      imagen_meta: imagenMeta ? { ...imagenMeta } : null,
      fuente_nombre: e.fuente.trim(),
      fuente_url: e.fuenteUrl.trim(),
      estado: e.estado,
      // Un borrador no se ve en la Home: no ocupa un lugar (el editor lo avisa).
      destacada: destacadaEfectiva,
      orden_home: destacadaEfectiva ? Number(e.orden) : null,
      fecha: e.fecha && fechaValida(e.fecha) ? e.fecha : null,
    };
    const { data, error } = await crearClienteServicio().rpc("bo_guardar_nota", {
      p_actor: usuario.id,
      p_id: (id ?? null) as number,
      p_datos: datos as Json,
    });
    if (error || !data || typeof data !== "object" || Array.isArray(data)) {
      const codigo = codigoDe(error);
      if (codigo === "nota_no_existe") return { tipo: "no_existe" };
      console.error("guardarNota: la base rechazó la nota", codigo);
      return { tipo: "servidor" };
    }
    const r = data as { id: number; slug: string; estado: "borrador" | "publicada"; imagen_anterior?: string | null };

    // Lo que ya no se usa se borra después de guardar (si falla, solo queda un archivo huérfano).
    if (r.imagen_anterior) await limpiarImagen(r.imagen_anterior, r.id);

    revalidatePath(URL_LISTADO);
    const sitioAvisado = await revalidarSitio();
    const programada = r.estado === "publicada" && PROGRAMADA_HASTA(await fechaPublicada(r.id));
    return {
      tipo: "ok",
      id: Number(r.id),
      slug: r.slug,
      estado: r.estado,
      programada,
      urlSitio: r.estado === "publicada" && !programada ? urlNotaPublica({ slug: r.slug, id: Number(r.id) }) : null,
      sitioAvisado,
    };
  } catch (err) {
    console.error("guardarNota falló", err instanceof Error ? err.name : "error");
    return { tipo: "servidor" };
  }
}

async function fechaPublicada(id: number): Promise<string | null> {
  const { data } = await crearClienteServicio().from("nota").select("publicada_en").eq("id", id).maybeSingle();
  return data?.publicada_en ?? null;
}

// ---------------------------------------------------------------------------------------------
// Listado: publicar, despublicar, eliminar
// ---------------------------------------------------------------------------------------------

export async function publicarNota(id: number): Promise<ResultadoAccionNota> {
  const { usuario } = await exigirBackoffice();
  if (idValido(id) === null) return { tipo: "no_existe" };
  try {
    const nota = await leerNota(id);
    if (!nota) return { tipo: "no_existe" };
    const faltan = faltantesParaPublicar({
      titulo: nota.titulo,
      bajada: nota.bajada,
      cuerpo_html: nota.cuerpoHtml,
      seccion: nota.tema || null,
      imagen_url: nota.imagenUrl,
      imagen_alt: nota.imagenAlt,
      imagen_credito: nota.imagenCredito,
      fuente_nombre: nota.fuente,
      fuente_url: nota.fuenteUrl,
      destacada: nota.destacada,
      orden_home: nota.orden,
    });
    if (faltan.length > 0) return { tipo: "faltan", mensaje: mensajePublicarFalta(nota.titulo, faltan) };
    const { error } = await crearClienteServicio().rpc("bo_publicar_nota", { p_actor: usuario.id, p_id: id });
    if (error) {
      const codigo = codigoDe(error);
      if (codigo === "nota_no_existe") return { tipo: "no_existe" };
      console.error("publicarNota: la base rechazó la nota", codigo);
      return { tipo: "servidor" };
    }
    revalidatePath(URL_LISTADO);
    return { tipo: "ok", id, titulo: nota.titulo, sitioAvisado: await revalidarSitio() };
  } catch (err) {
    console.error("publicarNota falló", err instanceof Error ? err.name : "error");
    return { tipo: "servidor" };
  }
}

export async function despublicarNota(id: number): Promise<ResultadoAccionNota> {
  const { usuario } = await exigirBackoffice();
  if (idValido(id) === null) return { tipo: "no_existe" };
  try {
    const nota = await leerNota(id);
    if (!nota) return { tipo: "no_existe" };
    const { error } = await crearClienteServicio().rpc("bo_despublicar_nota", { p_actor: usuario.id, p_id: id });
    if (error) {
      if (codigoDe(error) === "nota_no_existe") return { tipo: "no_existe" };
      console.error("despublicarNota: la base rechazó el cambio", codigoDe(error));
      return { tipo: "servidor" };
    }
    revalidatePath(URL_LISTADO);
    return { tipo: "ok", id, titulo: nota.titulo, sitioAvisado: await revalidarSitio() };
  } catch (err) {
    console.error("despublicarNota falló", err instanceof Error ? err.name : "error");
    return { tipo: "servidor" };
  }
}

export async function eliminarNota(id: number): Promise<ResultadoAccionNota> {
  const { usuario } = await exigirBackoffice();
  if (idValido(id) === null) return { tipo: "no_existe" };
  try {
    const { data, error } = await crearClienteServicio().rpc("bo_eliminar_nota", { p_actor: usuario.id, p_id: id });
    if (error || !data || typeof data !== "object" || Array.isArray(data)) {
      if (codigoDe(error) === "nota_no_existe") return { tipo: "no_existe" };
      console.error("eliminarNota: la base rechazó el cambio", codigoDe(error));
      return { tipo: "servidor" };
    }
    const r = data as { titulo: string; imagen_url: string | null };
    await limpiarImagen(r.imagen_url, null);
    revalidatePath(URL_LISTADO);
    return { tipo: "ok", id, titulo: r.titulo, sitioAvisado: await revalidarSitio() };
  } catch (err) {
    console.error("eliminarNota falló", err instanceof Error ? err.name : "error");
    return { tipo: "servidor" };
  }
}

// ---------------------------------------------------------------------------------------------
// Imagen principal (subida directa a un bucket privado con URL firmada)
// ---------------------------------------------------------------------------------------------

/** Paso 1: el navegador pide dónde subir el original (no manda el archivo por acá). */
export async function pedirSubidaImagen(tipo: unknown): Promise<ResultadoPedirSubida> {
  const { usuario } = await exigirBackoffice();
  if (tipo !== "image/jpeg" && tipo !== "image/png") return { tipo: "error", error: "tipo" };
  const limite = await consumirLimite("bo_imagen_usuario", claveLimite(usuario.id));
  if (!limite.permitido) return { tipo: "error", error: "limite" };
  try {
    const subida = await pedirSubida(usuario.id, tipo);
    return subida ? { tipo: "ok", ...subida } : { tipo: "error", error: "error" };
  } catch {
    return { tipo: "error", error: "error" };
  }
}

/** Paso 2: el servidor verifica el original, lo convierte a WebP y lo guarda en el bucket público. */
export async function procesarImagenSubida(ruta: unknown, nombre: unknown): Promise<ResultadoProcesarImagen> {
  const { usuario } = await exigirBackoffice();
  if (!esTexto(ruta) || !esTexto(nombre)) return { tipo: "error", error: "error" };
  const limite = await consumirLimite("bo_imagen_usuario", claveLimite(usuario.id));
  if (!limite.permitido) return { tipo: "error", error: "limite" };
  const r = await procesarImagen(usuario.id, ruta, nombre);
  return r.ok ? { tipo: "ok", url: r.url, meta: r.meta } : { tipo: "error", error: r.error };
}

/**
 * «Quitar» una imagen recién subida que todavía no se guardó en ninguna nota: se borra del Storage.
 * Si alguna nota la usa, o no la generó el BackOffice, no se toca (la imagen de una nota guardada
 * se borra al guardar el cambio).
 */
export async function descartarImagen(url: unknown): Promise<void> {
  await exigirBackoffice();
  if (!esTexto(url)) return;
  await limpiarImagen(url, null);
}
