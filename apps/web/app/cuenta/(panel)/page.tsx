import type { Metadata } from "next";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";

export const metadata: Metadata = { title: "Panel de control" };

export default async function Panel() {
  const usuario = await obtenerUsuario();
  const db = await crearClienteServidor();
  const { data } =
    usuario && db ? await db.from("anunciante").select("nombre_visible").eq("id", usuario.id).maybeSingle() : { data: null };
  const nombre = data?.nombre_visible?.trim().split(/\s+/)[0];

  return (
    <section aria-labelledby="t-panel" className="vm-estado__columna">
      <p className="vm-estado__codigo">Panel de control</p>
      <h1 id="t-panel" className="vm-titulo">
        {nombre ? `Hola, ${nombre}` : "Hola"}
      </h1>
      <p className="vm-texto-suave">Tu cuenta está activa. Desde acá vas a gestionar tus avisos.</p>
    </section>
  );
}
