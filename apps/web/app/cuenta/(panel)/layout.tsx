import type { Metadata } from "next";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { EstructuraCuenta } from "@vm/ui";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";

export const metadata: Metadata = { robots: { index: false, follow: false } };

/**
 * Área privada. proxy.ts ya redirige sin sesión; esto es la segunda barrera (y la que vale si el
 * proxy no corrió, por ejemplo en un prefetch).
 */
export default async function LayoutPanel({ children }: { children: ReactNode }) {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/cuenta/ingresar?next=/cuenta");
  if (!usuario.activado) redirect("/cuenta/activar");

  const db = await crearClienteServidor();
  const { data } = (await db?.from("anunciante").select("nombre_visible").eq("id", usuario.id).maybeSingle()) ?? {
    data: null,
  };
  const nombre = data?.nombre_visible ?? usuario.email ?? "Tu cuenta";

  return (
    <EstructuraCuenta
      nombre={nombre}
      menu={[
        { href: "/cuenta", etiqueta: "Panel de control", actual: true },
        { href: "/", etiqueta: "Ver el sitio" },
      ]}
      pieMenu={
        <form action="/auth/salir" method="post">
          <button type="submit">Cerrar sesión</button>
        </form>
      }
    >
      {children}
    </EstructuraCuenta>
  );
}
