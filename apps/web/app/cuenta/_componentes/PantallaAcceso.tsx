import { redirect } from "next/navigation";
import { Pasos, Tarjeta } from "@vm/ui";
import { obtenerUsuario } from "@vm/db/next";
import { destinoSeguro } from "@vm/validacion";
import { googleHabilitado } from "@/lib/cuenta/config";
import { BotonGoogle } from "./BotonGoogle";
import { RUTA_PRIVACIDAD, RUTA_TERMINOS, conSiguiente } from "./enlaces";
import { FormularioAcceso } from "./FormularioAcceso";
import { PanelMarca } from "./PanelMarca";
import { Aviso } from "@vm/ui";

/** Ingresar y Crear cuenta comparten pantalla (diseño Acceso, prop `modo`). */
export async function PantallaAcceso({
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

  const crear = modo === "crear";
  const google = googleHabilitado();
  return (
    <div className="vm-acceso">
      <PanelMarca />
      <section className="vm-acceso__formulario" aria-labelledby="t-acceso">
        <Tarjeta>
          <nav className="vm-pestanas" aria-label="Acceso">
            <a href={conSiguiente("/cuenta/ingresar", siguiente)} aria-current={crear ? undefined : "page"}>
              Ingresar
            </a>
            <a href={conSiguiente("/cuenta/crear", siguiente)} aria-current={crear ? "page" : undefined}>
              Crear cuenta
            </a>
          </nav>
          {p.aviso === "enlace" && (
            <Aviso tipo="advertencia" titulo="Este link venció o no es válido">
              Ingresá con tu email y contraseña.
            </Aviso>
          )}
          {crear && (
            <>
              <p>
                Para publicar necesitás una <strong>cuenta validada</strong>. Es gratis y lleva unos minutos: creás la
                cuenta y la activás desde el link que te mandamos por email.
              </p>
              <Pasos pasos={["Tus datos", "Activar email"]} actual={0} />
            </>
          )}
          <h1 id="t-acceso" className="vm-titulo vm-titulo--chico">
            {crear ? "Creá tu cuenta" : "Ingresá a tu cuenta"}
          </h1>
          {google && <BotonGoogle etiqueta={crear ? "Registrarme con Google" : "Continuar con Google"} siguiente={siguiente} />}
          <FormularioAcceso
            modo={modo}
            siguiente={siguiente}
            rutaRecuperar="/cuenta/recuperar"
            rutaTerminos={RUTA_TERMINOS}
            rutaPrivacidad={RUTA_PRIVACIDAD}
          />
          <p>
            {crear ? "¿Ya tenés cuenta? " : "¿No tenés cuenta? "}
            <a className="vm-enlace" href={conSiguiente(crear ? "/cuenta/ingresar" : "/cuenta/crear", siguiente)}>
              {crear ? "Ingresá" : "Creá una gratis"}
            </a>
          </p>
        </Tarjeta>
      </section>
    </div>
  );
}
