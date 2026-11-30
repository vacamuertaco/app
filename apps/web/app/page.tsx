import { Contenedor } from "@vm/ui";
import { crearClienteServidor } from "@vm/db/next";

export default async function Home() {
  // Las secciones son DATOS: agregar una no requiere tocar código.
  const db = await crearClienteServidor();
  const { data: secciones } = db
    ? await db.from("seccion").select("slug, nombre").order("orden")
    : { data: null };

  return (
    <Contenedor como="section" className="vm-home">
      <h1 style={{ marginBlock: "var(--vm-espacio-8) var(--vm-espacio-2)" }}>
        Vaca Muerta, en un solo lugar
      </h1>
      <p style={{ color: "var(--vm-color-texto-suave)", maxWidth: "40rem" }}>
        Empleos, inmuebles, vehículos y servicios de la región.
      </p>

      {secciones && secciones.length > 0 ? (
        <ul
          aria-label="Secciones"
          style={{
            listStyle: "none",
            padding: 0,
            display: "grid",
            gap: "var(--vm-espacio-4)",
            gridTemplateColumns: "repeat(auto-fit, minmax(14rem, 1fr))",
          }}
        >
          {secciones.map((s) => (
            <li
              key={s.slug}
              style={{
                padding: "var(--vm-espacio-6)",
                border: "1px solid var(--vm-color-borde)",
                borderRadius: "var(--vm-radio)",
                background: "var(--vm-color-superficie)",
              }}
            >
              <strong>{s.nombre}</strong>
            </li>
          ))}
        </ul>
      ) : (
        <p role="status" style={{ color: "var(--vm-color-texto-suave)" }}>
          Las secciones no están disponibles en este momento.
        </p>
      )}
    </Contenedor>
  );
}
