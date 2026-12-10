import { Ayuda, BotonBo, Parrafo, TarjetaBo, estiloFormulario } from "./piezas";

/**
 * Acceso denegado: una persona con sesión válida pero sin rol de BackOffice. No muestra nada del
 * BackOffice (ni rutas ni datos); solo permite salir. Pantalla propia: el diseño no la trae, usa la
 * tarjeta de BOLogin.
 */
export function VistaDenegado({ email, accionSalir }: { email: string | null; accionSalir: string }) {
  return (
    <TarjetaBo id="t-denegado" titulo="No tenés acceso" sinInsignia>
      <Parrafo>Esta cuenta no tiene permiso para entrar acá.</Parrafo>
      {email && <Ayuda>Ingresaste como {email}.</Ayuda>}
      <form action={accionSalir} method="post" style={estiloFormulario}>
        <BotonBo>Salir</BotonBo>
      </form>
    </TarjetaBo>
  );
}
