"use client";

import { startTransition } from "react";
import { useRouter } from "next/navigation";
import { Acciones500 } from "./_vistas/Acciones500";
import { PantallaError } from "./_vistas/PantallaError";

/** Error 500 (Error.dc.html, tipo 500). */
export default function ErrorDelServidor({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();
  return (
    <PantallaError
      tipo="500"
      acciones500={
        <Acciones500
          reintentar={() =>
            startTransition(() => {
              router.refresh();
              reset();
            })
          }
        />
      }
    />
  );
}
