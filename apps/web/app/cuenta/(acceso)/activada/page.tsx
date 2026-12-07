import type { Metadata } from "next";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { MAILTO_SOPORTE } from "../../_lib/enlaces";
import { Activacion } from "../../_vistas/Activacion";
import { datosSesion } from "../../_lib/sesion";

export const metadata: Metadata = { title: "Cuenta activa" };

export default async function CuentaActivada() {
  const usuario = await obtenerUsuario();
  let sesion = null;
  if (usuario?.activado) {
    const db = await crearClienteServidor();
    const { data } = (await db?.from("anunciante").select("nombre_visible").eq("id", usuario.id).maybeSingle()) ?? {
      data: null,
    };
    sesion = datosSesion(data?.nombre_visible ?? usuario.email ?? "");
  }
  // Si se activó desde otro dispositivo, este navegador no tiene sesión: se ofrece ingresar.
  return <Activacion paso="listo" email={null} sesion={sesion} urlGmail={null} mailtoAyuda={MAILTO_SOPORTE} />;
}
