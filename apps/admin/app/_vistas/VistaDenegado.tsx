import { msg } from "@vm/validacion";
import { Ayuda, BotonBo, Parrafo, TarjetaBo, estiloFormulario } from "./piezas";

/**
 * Acceso denegado: una persona con sesión válida pero sin rol de BackOffice. No muestra nada del
 * BackOffice (ni rutas ni datos); solo permite salir. Pantalla propia: el diseño no la trae, usa la
 * tarjeta de BOLogin.
 */
export function VistaDenegado({ email, accionSalir }: { email: string | null; accionSalir: string }) {
  return (
    <TarjetaBo id="t-denegado" titulo={msg("boDenegadoTitulo")} sinInsignia>
      <Parrafo>{msg("boDenegadoTexto")}</Parrafo>
      {email && <Ayuda>{msg("boDenegadoSesion").replace("{email}", email)}</Ayuda>}
      <form action={accionSalir} method="post" style={estiloFormulario}>
        <BotonBo>{msg("boSalir")}</BotonBo>
      </form>
    </TarjetaBo>
  );
}
