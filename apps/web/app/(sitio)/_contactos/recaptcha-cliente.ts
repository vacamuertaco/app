"use client";

/**
 * reCAPTCHA v3 en el navegador. Con las claves de prueba de Google (local y Preview) no se carga
 * ningún script: se manda el token fijo que el servidor acepta solo fuera de producción
 * (lib/contactos/recaptcha.ts). Con claves reales se carga api.js al primer uso y se pide un token
 * por cada acción.
 */
export interface ConfigRecaptcha {
  clave: string;
  prueba: boolean;
}

export const TOKEN_PRUEBA_CLIENTE = "clave-de-prueba";

interface Grecaptcha {
  ready(cb: () => void): void;
  execute(clave: string, opciones: { action: string }): Promise<string>;
}
declare global {
  interface Window {
    grecaptcha?: Grecaptcha;
  }
}

let cargando: Promise<void> | null = null;

function cargarScript(clave: string): Promise<void> {
  if (cargando) return cargando;
  cargando = new Promise<void>((resolver, rechazar) => {
    const s = document.createElement("script");
    s.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(clave)}`;
    s.async = true;
    s.onload = () => resolver();
    s.onerror = () => {
      cargando = null;
      rechazar(new Error("recaptcha"));
    };
    document.head.appendChild(s);
  });
  return cargando;
}

/** Precarga el script (al enfocar el formulario) para que el envío no espere. */
export function precargarRecaptcha(config: ConfigRecaptcha | null) {
  if (!config || config.prueba) return;
  void cargarScript(config.clave).catch(() => undefined);
}

/** Token para la acción pedida, o null si no se pudo obtener. */
export async function tokenRecaptcha(config: ConfigRecaptcha | null, accion: "enviar_contacto" | "cv_subida" | "denunciar" | "contacto_sitio"): Promise<string | null> {
  if (!config) return null;
  if (config.prueba) return TOKEN_PRUEBA_CLIENTE;
  try {
    await cargarScript(config.clave);
    const g = window.grecaptcha;
    if (!g) return null;
    await new Promise<void>((r) => g.ready(r));
    return await g.execute(config.clave, { action: accion });
  } catch {
    return null;
  }
}
