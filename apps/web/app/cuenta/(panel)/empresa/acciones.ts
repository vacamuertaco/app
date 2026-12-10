"use server";

import { redirect } from "next/navigation";
import { revalidatePath, updateTag } from "next/cache";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { crearClienteServicio } from "@vm/db/admin";
import { LOGO_MAXIMO_BYTES, esquemaEmpresa, msg, prepararLogo, validar, type DatosEmpresa } from "@vm/validacion";
import { ETIQUETA_AVISOS } from "@/lib/listados/datos";
import { claveLimite, consumirLimite, type AccionLimitada } from "@/lib/cuenta/limitador";
import { BUCKET_LOGOS, leerPerfilEmpresa, nombreInicial, rutaDesdeUrl, rutaLogo } from "@/lib/cuenta/empresa";
import type { EstadoAccion, EstadoEmpresa } from "./tipos";

/*
 * «Mi empresa» (PRD §7.9). Con la sesión del usuario (RLS: solo su fila). La base vuelve a validar
 * todo con CHECK y no deja tocar la verificación. Storage solo lo escribe el servidor (clave de
 * servicio): el bucket no tiene políticas de escritura para los usuarios.
 * Nada de lo que se loguea lleva datos personales.
 */

const RUTA = "/cuenta/empresa";

const texto = (fd: FormData, campo: string): string => {
  const v = fd.get(campo);
  return typeof v === "string" ? v : "";
};

async function sesion() {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect(`/cuenta/ingresar?next=${RUTA}`);
  if (!usuario.activado) redirect("/cuenta/activar");
  const db = await crearClienteServidor();
  if (!db) throw new Error("Sin conexión a la base");
  return { usuario, db };
}

async function permitido(accion: AccionLimitada, usuarioId: string): Promise<string | null> {
  try {
    const r = await consumirLimite(accion, claveLimite("empresa", usuarioId));
    return r.permitido ? null : msg("demasiadosIntentos");
  } catch {
    console.error("empresa: limitador no disponible");
    return msg("errorServidor");
  }
}

/** Tras un cambio visible en los avisos (nombre o logo): listados, Home y fichas se refrescan. */
function refrescar() {
  updateTag(ETIQUETA_AVISOS);
  revalidatePath(RUTA);
}

// ------------------------------------------------------------------------- datos
const CAMPOS = [
  "tipo",
  "nombre",
  "descripcion",
  "anios",
  "personal",
  "sitioWeb",
  "emailConsultas",
  "whatsapp",
  "localidad",
  "direccion",
  "razonSocial",
  "cuit",
  "condicionIva",
  "emailFacturas",
  "domicilioFiscal",
] as const;

export async function guardarEmpresa(_previo: EstadoEmpresa, fd: FormData): Promise<EstadoEmpresa> {
  const { usuario, db } = await sesion();
  const vez = Date.now();
  const entrada = Object.fromEntries(CAMPOS.map((c) => [c, texto(fd, c)]));
  const r = validar(esquemaEmpresa, entrada);
  if (!r.ok) return { errores: r.errores, mensaje: msg("empresaRevisar"), vez };

  const limite = await permitido("empresa_guardar_usuario", usuario.id);
  if (limite) return { mensaje: limite, vez };

  const { empresa, anunciante } = r.datos;
  if (empresa.localidad_id !== null) {
    const { data } = await db.from("localidad").select("id").eq("id", empresa.localidad_id).eq("activo", true).maybeSingle();
    if (!data) return { errores: { localidad: msg("avisoOpcionInvalida") }, mensaje: msg("empresaRevisar"), vez };
  }

  const a = await db.from("anunciante").update(anunciante).eq("id", usuario.id);
  if (a.error) {
    console.error("empresa: no se pudo guardar el anunciante", a.error.code);
    return { mensaje: msg("errorServidor"), vez };
  }
  const e = await guardarPerfil(db, usuario.id, empresa);
  if (!e) return { mensaje: msg("errorServidor"), vez };

  refrescar();
  return { ok: true, mensaje: msg("empresaGuardada"), vez };
}

type DatosPerfil = DatosEmpresa["empresa"] & { logo_url: string | null };

/** Actualiza la fila de `empresa` o la crea (sin upsert: el cliente no puede escribir anunciante_id al actualizar). */
async function guardarPerfil(
  db: Awaited<ReturnType<typeof sesion>>["db"],
  usuarioId: string,
  datos: Partial<DatosPerfil> & { nombre: string },
): Promise<boolean> {
  const u = await db.from("empresa").update(datos).eq("anunciante_id", usuarioId).select("anunciante_id");
  if (u.error) {
    console.error("empresa: no se pudo actualizar el perfil", u.error.code);
    return false;
  }
  if (u.data.length > 0) return true;
  const i = await db.from("empresa").insert({ anunciante_id: usuarioId, ...datos });
  if (i.error) {
    console.error("empresa: no se pudo crear el perfil", i.error.code);
    return false;
  }
  return true;
}

// ------------------------------------------------------------------------- logo
export async function subirLogo(_previo: EstadoAccion, fd: FormData): Promise<EstadoAccion> {
  const { usuario, db } = await sesion();
  const vez = Date.now();
  const archivo = fd.get("logo");
  if (!(archivo instanceof File) || archivo.size === 0) return { mensaje: msg("logoTipo"), vez };
  if (archivo.size > LOGO_MAXIMO_BYTES) return { mensaje: msg("logoPeso"), vez };

  const logo = prepararLogo(new Uint8Array(await archivo.arrayBuffer()));
  if (!logo.ok) return { mensaje: msg(logo.error), vez };

  const limite = await permitido("empresa_logo_usuario", usuario.id);
  if (limite) return { mensaje: limite, vez };

  const perfil = await leerPerfilEmpresa(db, usuario.id);
  if (!perfil) return { mensaje: msg("errorServidor"), vez };

  const ruta = rutaLogo(usuario.id, logo.tipo);
  const almacen = crearClienteServicio().storage.from(BUCKET_LOGOS);
  const subida = await almacen.upload(ruta, logo.datos, {
    contentType: logo.mime,
    cacheControl: "31536000",
    upsert: false,
  });
  if (subida.error) {
    console.error("empresa: no se pudo subir el logo");
    return { mensaje: msg("errorServidor"), vez };
  }
  const url = almacen.getPublicUrl(ruta).data.publicUrl;

  const ok = await guardarPerfil(db, usuario.id, {
    nombre: perfil.empresa?.nombre ?? nombreInicial(perfil.anunciante),
    logo_url: url,
  });
  if (!ok) {
    await almacen.remove([ruta]);
    return { mensaje: msg("errorServidor"), vez };
  }
  const anterior = rutaDesdeUrl(perfil.empresa?.logo_url ?? null, usuario.id);
  if (anterior) await almacen.remove([anterior]);

  refrescar();
  return { ok: true, mensaje: msg(perfil.empresa?.logo_url ? "logoCambiado" : "logoGuardado"), vez };
}

export async function quitarLogo(_previo: EstadoAccion): Promise<EstadoAccion> {
  const { usuario, db } = await sesion();
  const vez = Date.now();
  const perfil = await leerPerfilEmpresa(db, usuario.id);
  if (!perfil) return { mensaje: msg("errorServidor"), vez };
  if (!perfil.empresa?.logo_url) return { ok: true, mensaje: msg("logoQuitado"), vez };

  const u = await db.from("empresa").update({ logo_url: null }).eq("anunciante_id", usuario.id);
  if (u.error) {
    console.error("empresa: no se pudo quitar el logo", u.error.code);
    return { mensaje: msg("errorServidor"), vez };
  }
  const anterior = rutaDesdeUrl(perfil.empresa.logo_url, usuario.id);
  if (anterior) await crearClienteServicio().storage.from(BUCKET_LOGOS).remove([anterior]);

  refrescar();
  return { ok: true, mensaje: msg("logoQuitado"), vez };
}

// ------------------------------------------------------------------------- verificación
const ERRORES_VERIFICACION: Record<string, Parameters<typeof msg>[0]> = {
  verificacion_faltan_datos: "verificacionFaltanDatos",
  verificacion_sin_perfil: "verificacionSinPerfil",
  verificacion_solo_empresas: "verificacionFaltanDatos",
};

export async function solicitarVerificacion(_previo: EstadoAccion): Promise<EstadoAccion> {
  const { db } = await sesion();
  const vez = Date.now();
  const { error } = await db.rpc("solicitar_verificacion_empresa");
  if (error) {
    const clave = Object.keys(ERRORES_VERIFICACION).find((k) => error.message.includes(k));
    if (clave) return { mensaje: msg(ERRORES_VERIFICACION[clave]!), vez };
    console.error("empresa: no se pudo pedir la verificación", error.code);
    return { mensaje: msg("errorServidor"), vez };
  }
  revalidatePath(RUTA);
  return { ok: true, mensaje: msg("verificacionEnviada"), vez };
}
