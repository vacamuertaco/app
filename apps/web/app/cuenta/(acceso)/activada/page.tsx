import type { Metadata } from "next";
import { Boton } from "@vm/ui";
import { crearClienteServidor, obtenerUsuario } from "@vm/db/next";
import { MAILTO_SOPORTE } from "../../_componentes/enlaces";

export const metadata: Metadata = { title: "Cuenta activa" };

function primerNombre(nombre: string): string {
  return nombre.trim().split(/\s+/)[0] ?? nombre;
}

export default async function CuentaActivada() {
  const usuario = await obtenerUsuario();
  let nombre: string | null = null;
  if (usuario?.activado) {
    const db = await crearClienteServidor();
    const { data } = (await db?.from("anunciante").select("nombre_visible").eq("id", usuario.id).maybeSingle()) ?? {
      data: null,
    };
    nombre = data?.nombre_visible ? primerNombre(data.nombre_visible) : null;
  }
  // Si se activó desde otro dispositivo, este navegador no tiene sesión: se ofrece ingresar.
  const conSesion = Boolean(usuario?.activado);
  return (
    <div className="vm-estado">
      <section className="vm-estado__columna" role="status" aria-labelledby="t-activada">
        <p className="vm-estado__codigo">Cuenta creada</p>
        <h1 id="t-activada" className="vm-titulo">
          {nombre ? `¡Listo, ${nombre}! Tu cuenta está activa` : "¡Listo! Tu cuenta está activa"}
        </h1>
        <p>
          Ya podés publicar en todas las categorías. Las consultas de los interesados te llegan por email y las ves en tu
          panel.
        </p>
        <div className="vm-acciones">
          {conSesion ? (
            <Boton href="/cuenta" grande>
              Ir a mi panel
            </Boton>
          ) : (
            <Boton href="/cuenta/ingresar" grande>
              Ingresar
            </Boton>
          )}
        </div>
        <p>
          ¿Necesitás ayuda?{" "}
          <a className="vm-enlace" href={MAILTO_SOPORTE}>
            Escribinos
          </a>
        </p>
      </section>
    </div>
  );
}
