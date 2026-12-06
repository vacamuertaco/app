import { Boton } from "@vm/ui";
import { ingresarConGoogle } from "../acciones";

/** Acceso con Google (T36). Solo se muestra con AUTH_GOOGLE=true. */
export function BotonGoogle({ etiqueta, siguiente }: { etiqueta: string; siguiente: string }) {
  return (
    <>
      <form action={ingresarConGoogle}>
        <input type="hidden" name="next" value={siguiente} />
        <Boton type="submit" variante="contorno" grande bloque>
          {etiqueta}
        </Boton>
      </form>
      <p className="vm-separador">o con tu email</p>
    </>
  );
}
