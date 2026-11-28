import { Boton, Contenedor } from "@vm/ui";

export const metadata = { title: "Página no encontrada" };

export default function NoEncontrada() {
  return (
    <Contenedor como="section">
      <h1 style={{ marginBlockStart: "var(--vm-espacio-12)" }}>No encontramos esa página</h1>
      <p>Puede que el enlace esté mal escrito o que la página ya no exista.</p>
      <Boton href="/bo">Volver al backoffice</Boton>
    </Contenedor>
  );
}
