"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Aviso, Boton } from "@vm/ui";
import { reenviarActivacion } from "../acciones";
import type { EstadoEnvio } from "../tipos";
import { useCuentaRegresiva } from "./useCuentaRegresiva";

const INTERVALO_CONSULTA_MS = 5000;

/** «¿No te llegó?» + consulta periódica: la página pasa sola a «Cuenta activa». */
export function EsperaActivacion({ consultar }: { consultar: boolean }) {
  const router = useRouter();
  const [estado, enviar, enviando] = useActionState<EstadoEnvio, FormData>(reenviarActivacion, { estado: "inicial" });
  const resto = useCuentaRegresiva(estado.estado === "enviado" ? estado.espera : 0, estado);

  useEffect(() => {
    if (!consultar) return;
    let activo = true;
    const consultarAhora = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/v1/cuenta/activacion", { cache: "no-store" });
        const d = (await r.json()) as { activada?: boolean };
        if (activo && d.activada) router.replace("/cuenta/activada");
      } catch {
        // Sin conexión: se reintenta en la próxima vuelta.
      }
    };
    const id = window.setInterval(consultarAhora, INTERVALO_CONSULTA_MS);
    return () => {
      activo = false;
      window.clearInterval(id);
    };
  }, [consultar, router]);

  return (
    <form action={enviar} className="vm-acciones">
      <span>¿No te llegó?</span>
      <Boton type="submit" variante="enlace" disabled={enviando || resto > 0}>
        Reenviar el email
      </Boton>
      <span role="status" aria-live="polite">
        {resto > 0 && `Reenviado. Podés pedirlo de nuevo en ${resto} s.`}
      </span>
      {estado.estado === "error" && (
        <Aviso tipo="error" titulo="No pudimos reenviar el email">
          {estado.error ?? "Probá de nuevo en unos segundos."}
        </Aviso>
      )}
    </form>
  );
}
