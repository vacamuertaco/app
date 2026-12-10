"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { ETIQUETA_AVISOS } from "@/lib/listados/datos";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { DEFINICION_EMPLEOS, msg, validarAviso } from "@vm/validacion";
import { clavesDeListas, leerCatalogoEmpleos } from "@/lib/avisos/catalogo";
import {
  entradaDesdeAviso,
  entradaDesdeFormulario,
  erroresDelPasoDatos,
} from "@/lib/avisos/formulario";
import { controlarRafaga, interpretarErrorAviso, publicarAviso } from "@/lib/avisos/publicacion";
import { emailDeConsultas, idDeRuta, leerAvisoPropio, nombreDeLaCuenta } from "@/lib/avisos/propios";
import type { EstadoPaso } from "./tipos";

/*
 * Asistente de publicación de Empleos (Publicar → Datos → Tipo → Revisar → Publicado).
 *
 * - Todo con la sesión del usuario (RLS). El actor lo deduce la base; el cliente no manda quién es.
 * - El borrador nace al salir del paso 1 y su id va en la ruta: recargar o volver no lo duplica.
 * - Se guarda al avanzar de paso. Valida @vm/validacion (mensajes) y la base vuelve a validar.
 * - Los errores de la base (`aviso_*`) se traducen con interpretarErrorAviso: nunca texto crudo.
 */

const texto = (fd: FormData, campo: string): string => {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
};

async function sesion() {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/cuenta/ingresar?next=/cuenta/publicar");
  if (!usuario.activado) redirect("/cuenta/activar");
  const db = await crearClienteServidor();
  if (!db) throw new Error("Sin conexión a la base");
  return { usuario, db };
}

const ERROR_SERVIDOR: EstadoPaso = { mensaje: msg("errorServidor") };

// ------------------------------------------------------------------------- paso 1: categoría
/** Crea el borrador (o reusa el de la pasada actual) y lleva al formulario de datos. */
export async function empezarEmpleo(fd: FormData): Promise<void> {
  const { usuario, db } = await sesion();
  const catalogo = await leerCatalogoEmpleos(db);
  if (!catalogo) redirect("/cuenta/publicar?error=1");
  const rubro = catalogo.rubros.find((r) => r.slug === texto(fd, "rubro"));
  const existente = idDeRuta(texto(fd, "aviso"));

  if (existente) {
    const actual = await leerAvisoPropio(db, usuario.id, existente);
    if (!actual || actual.aviso.estado === "eliminada") redirect("/cuenta/avisos");
    if (rubro && rubro.id !== actual.aviso.categoria_id) {
      await db.from("aviso").update({ categoria_id: rubro.id }).eq("id", existente);
    }
    redirect(`/cuenta/publicar/${existente}`);
  }

  const rafaga = await controlarRafaga("aviso_guardar_usuario", usuario.id);
  if (!rafaga.ok) redirect("/cuenta/publicar?error=limite");

  const { data, error } = await db
    .from("aviso")
    .insert({
      seccion_id: catalogo.seccionId,
      categoria_id: rubro?.id ?? null,
      nombre_anunciante: await nombreDeLaCuenta(db, usuario.id),
      contacto_email: (await emailDeConsultas(db, usuario.id)) ?? usuario.email,
      recibir_email: true,
    })
    .select("id")
    .single();
  if (error || !data) {
    console.error("avisos: no se pudo crear el borrador", error?.code);
    redirect("/cuenta/publicar?error=1");
  }
  revalidatePath("/cuenta", "layout");
  redirect(`/cuenta/publicar/${data.id}`);
}

// ---------------------------------------------------------------------------- paso 2: datos
/**
 * Guarda los datos del aviso. Un borrador se guarda aunque falten datos (modo borrador) y después
 * se informa lo que falta para avanzar; un aviso ya publicado solo se guarda completo.
 */
export async function guardarDatos(_: EstadoPaso, fd: FormData): Promise<EstadoPaso> {
  const { usuario, db } = await sesion();
  const id = idDeRuta(texto(fd, "aviso"));
  const actual = id ? await leerAvisoPropio(db, usuario.id, id) : null;
  if (!id || !actual || actual.aviso.estado === "eliminada") return ERROR_SERVIDOR;

  const catalogo = await leerCatalogoEmpleos(db);
  if (!catalogo) return ERROR_SERVIDOR;

  const rafaga = await controlarRafaga("aviso_guardar_usuario", usuario.id);
  if (!rafaga.ok) return { mensaje: rafaga.mensaje };

  const entrada = {
    ...entradaDesdeFormulario(fd),
    nombreAnunciante: actual.aviso.nombre_anunciante ?? (await nombreDeLaCuenta(db, usuario.id)) ?? "",
  };
  const borrador = actual.aviso.estado === "borrador";
  const opciones = {
    listas: clavesDeListas(catalogo),
    categorias: catalogo.rubros.map((r) => r.id),
    tipos: catalogo.tipos.map((t) => t.codigo),
    // Mientras no haya pago (Fase 6) todo se publica como Simple: WhatsApp no está disponible.
    tipoPermiteWhatsapp: false,
  };
  const completo = validarAviso(DEFINICION_EMPLEOS, { ...entrada, tipoElegido: "simple", terminos: true }, {
    ...opciones,
    modo: "publicar",
  });
  const formato = validarAviso(DEFINICION_EMPLEOS, entrada, { ...opciones, modo: "borrador" });
  if (!formato.ok) return { errores: formato.errores };
  // Un aviso visible no puede quedar incompleto: se corrige antes de guardar.
  if (!borrador && !completo.ok) return { errores: erroresDelPasoDatos(completo.errores) };

  const { fila, preguntas } = formato.datos;
  // Preguntas. La base no admite preguntas con redirección a la web, así que se borran antes de
  // guardar el aviso; para no perderlas si algo falla, primero se leen las actuales y, si el
  // aviso no se guarda (o las nuevas no se cargan), se vuelven a insertar.
  const previas = await db.from("aviso_pregunta").select("texto, orden").eq("aviso_id", id).order("orden");
  if (previas.error) return ERROR_SERVIDOR;
  const restaurar = async (): Promise<void> => {
    if (!previas.data?.length) return;
    const r = await db
      .from("aviso_pregunta")
      .insert(previas.data.map((p) => ({ aviso_id: id, orden: p.orden, texto: p.texto })));
    // Sin datos personales en el log: solo el código.
    if (r.error) console.error("avisos.restaurar_preguntas", r.error.code);
  };

  const borrado = await db.from("aviso_pregunta").delete().eq("aviso_id", id);
  if (borrado.error) return ERROR_SERVIDOR;
  const { error } = await db.from("aviso").update(fila).eq("id", id).eq("anunciante_id", usuario.id);
  if (error) {
    await restaurar();
    const e = interpretarErrorAviso(error);
    return e.campo ? { errores: { [e.campo]: e.mensaje } } : { mensaje: e.mensaje };
  }
  if (preguntas.length > 0) {
    const r = await db
      .from("aviso_pregunta")
      .insert(preguntas.map((texto, i) => ({ aviso_id: id, orden: i + 1, texto })));
    if (r.error) {
      // El aviso ya se guardó sin redirección (si no, no habría preguntas nuevas): las anteriores
      // se pueden volver a cargar.
      await restaurar();
      return ERROR_SERVIDOR;
    }
  }
  revalidatePath("/cuenta", "layout");
  // Listado, ficha y relacionados públicos: el cambio se ve al instante.
  updateTag(ETIQUETA_AVISOS);

  if (!borrador) redirect(`/cuenta/avisos?hecho=editado&aviso=${id}`);
  if (!completo.ok) {
    const faltan = erroresDelPasoDatos(completo.errores);
    if (Object.keys(faltan).length > 0) return { errores: faltan, guardado: true };
  }
  redirect(`/cuenta/publicar/${id}/tipo`);
}

// ----------------------------------------------------------------------------- paso 3: tipo
/** Guarda el tipo elegido. Sin pago (Fase 6) el aviso se publica como Simple igual. */
export async function guardarTipo(fd: FormData): Promise<void> {
  const { usuario, db } = await sesion();
  const id = idDeRuta(texto(fd, "aviso"));
  const actual = id ? await leerAvisoPropio(db, usuario.id, id) : null;
  if (!id || !actual || actual.aviso.estado !== "borrador") redirect("/cuenta/avisos");
  const catalogo = await leerCatalogoEmpleos(db);
  const tipo = catalogo?.tipos.find((t) => t.codigo === texto(fd, "tipo"));
  if (!tipo) redirect(`/cuenta/publicar/${id}/tipo`);

  const rafaga = await controlarRafaga("aviso_guardar_usuario", usuario.id);
  if (!rafaga.ok) redirect(`/cuenta/publicar/${id}/tipo?error=limite`);

  const { error } = await db.from("aviso").update({ tipo_elegido_id: tipo.id }).eq("id", id);
  if (error) {
    console.error("avisos: no se pudo guardar el tipo", error.code);
    redirect(`/cuenta/publicar/${id}/tipo?error=1`);
  }
  redirect(`/cuenta/publicar/${id}/revisar`);
}

// ------------------------------------------------------------------------- paso 4: publicar
export async function publicar(_: EstadoPaso, fd: FormData): Promise<EstadoPaso> {
  const { usuario, db } = await sesion();
  const id = idDeRuta(texto(fd, "aviso"));
  const actual = id ? await leerAvisoPropio(db, usuario.id, id) : null;
  if (!id || !actual) return ERROR_SERVIDOR;
  if (actual.aviso.estado !== "borrador") redirect(`/cuenta/publicar/${id}/publicado`);

  const catalogo = await leerCatalogoEmpleos(db);
  if (!catalogo) return ERROR_SERVIDOR;
  const tipo = catalogo.tipos.find((t) => t.id === actual.aviso.tipo_elegido_id) ?? catalogo.tipos[0];
  const r = validarAviso(
    DEFINICION_EMPLEOS,
    entradaDesdeAviso(actual.aviso, actual.preguntas, {
      tipoElegido: tipo?.codigo ?? "",
      terminos: fd.get("terminos") === "on",
    }),
    {
      modo: "publicar",
      listas: clavesDeListas(catalogo),
      categorias: catalogo.rubros.map((x) => x.id),
      tipos: catalogo.tipos.map((x) => x.codigo),
      tipoPermiteWhatsapp: false,
    },
  );
  if (!r.ok) {
    if (r.errores.terminos && Object.keys(r.errores).length === 1) {
      return { errores: { terminos: msg("avisoConfirmacion") } };
    }
    return { mensaje: msg("avisoFaltanDatos"), errores: r.errores };
  }

  const p = await publicarAviso(db, usuario.id, id);
  if (!p.ok) return { mensaje: p.mensaje };
  revalidatePath("/cuenta", "layout");
  // Listado, ficha y relacionados públicos: el cambio se ve al instante.
  updateTag(ETIQUETA_AVISOS);
  redirect(`/cuenta/publicar/${id}/publicado`);
}
