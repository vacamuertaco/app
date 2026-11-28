import { Contenedor } from "./Contenedor";
import type { EnlaceNav } from "./Cabecera";

export function Pie({ enlaces = [], anio }: { enlaces?: readonly EnlaceNav[]; anio: number }) {
  return (
    <footer className="vm-pie">
      <Contenedor className="vm-pie__fila">
        <small>© {anio} vacamuerta.co</small>
        {enlaces.length > 0 && (
          <nav aria-label="Pie">
            {enlaces.map((e) => (
              <a key={e.href} href={e.href} style={{ marginInlineStart: "1rem" }}>
                {e.etiqueta}
              </a>
            ))}
          </nav>
        )}
      </Contenedor>
    </footer>
  );
}
