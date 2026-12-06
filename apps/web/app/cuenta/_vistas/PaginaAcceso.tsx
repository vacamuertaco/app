import { redirect } from "next/navigation";
import { obtenerUsuario } from "@vm/db/next";
import { destinoSeguro } from "@vm/validacion";
import { googleHabilitado } from "@/lib/cuenta/config";
import { RUTA_PRIVACIDAD, RUTA_TERMINOS, conSiguiente } from "../_lib/enlaces";
import { Acceso } from "./Acceso";

/** /cuenta/ingresar y /cuenta/crear: misma pantalla del diseño (Acceso, prop `modo`). */
export async function PaginaAcceso({
  modo,
  parametros,
}: {
  modo: "ingresar" | "crear";
  parametros: Promise<Record<string, string | string[] | undefined>>;
}) {
  const p = await parametros;
  const siguiente = destinoSeguro(p.next);
  const usuario = await obtenerUsuario();
  if (usuario?.activado) redirect(siguiente);
  return (
    <Acceso
      modo={modo}
      siguiente={siguiente}
      google={googleHabilitado()}
      avisoEnlace={p.aviso === "enlace"}
      rutaIngresar={conSiguiente("/cuenta/ingresar", siguiente)}
      rutaCrear={conSiguiente("/cuenta/crear", siguiente)}
      rutaRecuperar="/cuenta/recuperar"
      rutaTerminos={RUTA_TERMINOS}
      rutaPrivacidad={RUTA_PRIVACIDAD}
    />
  );
}
