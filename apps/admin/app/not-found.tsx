import { PantallaBo, Parrafo, TarjetaBo, estiloBotonPrimario } from "./_vistas/piezas";

export const metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <PantallaBo>
      <TarjetaBo id="t-no-encontrada" titulo="No encontramos esa página">
        <Parrafo>Puede que el enlace esté mal escrito o que la página ya no exista.</Parrafo>
        <a href="/bo" style={estiloBotonPrimario}>
          Volver al backoffice
        </a>
      </TarjetaBo>
    </PantallaBo>
  );
}
