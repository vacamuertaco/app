import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { crearClienteServidor } from "@vm/db/next";
import { resolverAcceso } from "@/lib/acceso";
import { iniciarAlta } from "@/lib/mfa";
import { OPCIONES_SESION_BO } from "@/lib/roles";
import { RUTA_DENEGADO, destinoBo } from "@/lib/rutas";
import type { EstadoIngreso } from "../../_acciones/tipos";
import { FormIngreso } from "../../_vistas/FormIngreso";
import { PantallaBo } from "../../_vistas/piezas";

export const metadata: Metadata = { title: "Ingresar" };

/**
 * Ingresar al BackOffice (`/bo/ingresar`, docs/RUTAS.md). Según la sesión muestra: la contraseña
 * (sin sesión), el código de 6 dígitos (contraseña ya confirmada y app de autenticación dada de
 * alta) o el alta de la app de autenticación (la primera vez). Con acceso completo, va al panel.
 */
export default async function Ingresar({ searchParams }: PageProps<"/bo/ingresar">) {
  const p = await searchParams;
  const destino = destinoBo(p.next);
  const acceso = await resolverAcceso();
  if (acceso.tipo === "ok") redirect(destino);
  if (acceso.tipo === "sin_rol") redirect(RUTA_DENEGADO);

  let inicial: EstadoIngreso = { estado: "inicial", ...(acceso.tipo === "error" ? { error: "servidor" as const } : {}) };
  if (acceso.tipo === "mfa") {
    inicial = { estado: "verificacion", email: acceso.usuario.email ?? undefined, destino };
    if (!acceso.tieneFactor) {
      // Cuando una action escribe cookies, Next vuelve a renderizar esta página dentro de esa misma
      // request. El estado que manda entonces es el de la action (que ya trae su QR): acá no se crea
      // otro factor, porque se pisaría el que la persona está escaneando.
      const despuesDeUnaAction = (await headers()).has("next-action");
      const db = despuesDeUnaAction ? null : await crearClienteServidor(OPCIONES_SESION_BO);
      const alta = db ? await iniciarAlta(db, acceso.usuario.email) : null;
      inicial = alta
        ? { estado: "alta", email: acceso.usuario.email ?? undefined, destino, alta }
        : despuesDeUnaAction
          ? { estado: "alta", email: acceso.usuario.email ?? undefined, destino }
          : { estado: "alta", destino, error: "servidor" };
    }
  }
  return (
    <PantallaBo>
      <FormIngreso
        destino={destino}
        rutaRecuperar="/recuperar"
        aviso={p.aviso === "contrasena" ? "contrasena" : undefined}
        inicial={inicial}
      />
    </PantallaBo>
  );
}
