"use client";

import { useEffect, useState } from "react";

/** Cuenta regresiva en segundos. `marca` reinicia la cuenta aunque los segundos se repitan. */
export function useCuentaRegresiva(segundos: number | undefined, marca: unknown): number {
  const [resto, setResto] = useState(0);
  useEffect(() => {
    const fin = Date.now() + (segundos ?? 0) * 1000;
    let id = 0;
    const tic = () => {
      const r = Math.max(0, Math.ceil((fin - Date.now()) / 1000));
      setResto(r);
      if (r === 0) window.clearInterval(id);
    };
    const primero = window.setTimeout(tic, 0);
    id = window.setInterval(tic, 1000);
    return () => {
      window.clearTimeout(primero);
      window.clearInterval(id);
    };
  }, [segundos, marca]);
  return resto;
}
