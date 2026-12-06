import type { Metadata } from "next";
import { Boton, CabeceraSimple } from "@vm/ui";
import { MAILTO_SOPORTE } from "./cuenta/_componentes/enlaces";

export const metadata: Metadata = { title: "Página no encontrada", robots: { index: false } };

export default function NoEncontrada() {
  return (
    <div className="vm-pagina">
      <CabeceraSimple />
      <main id="contenido" className="vm-estado">
        <section className="vm-estado__columna" aria-labelledby="t-404">
          <p className="vm-estado__codigo">Error 404</p>
          <h1 id="t-404" className="vm-titulo">
            No encontramos esta página
          </h1>
          <p>Puede que el aviso se haya eliminado o que el enlace esté mal escrito. Probá buscando desde el inicio.</p>
          <div className="vm-acciones">
            <Boton href="/" grande>
              Ir al inicio
            </Boton>
            <a className="vm-enlace" href={`${MAILTO_SOPORTE}?subject=${encodeURIComponent("Enlace roto")}`}>
              Avisar de un enlace roto
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
