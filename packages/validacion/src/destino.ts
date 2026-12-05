/**
 * Destino de la redirección después de ingresar (`next`). Solo rutas internas de una lista
 * blanca: evita la redirección abierta (open redirect). Cualquier otra cosa va al destino por
 * defecto.
 */
export const DESTINO_POR_DEFECTO = "/cuenta";

/** Secciones de la cuenta (PRD §7.2) a las que se puede volver después de ingresar. */
const SECCIONES_CUENTA = ["publicar", "avisos", "interesados", "pagos", "empresa", "ayuda", "ajustes", "notificaciones"];
const PERMITIDO = new RegExp(`^/cuenta(?:/(?:${SECCIONES_CUENTA.join("|")})(?:/[a-z0-9-]+)*)?/?$`);

function tieneControl(valor: string): boolean {
  for (let i = 0; i < valor.length; i++) {
    const c = valor.charCodeAt(i);
    if (c < 0x20 || c === 0x7f) return true;
  }
  return false;
}

export function destinoSeguro(valor: unknown, porDefecto: string = DESTINO_POR_DEFECTO): string {
  if (typeof valor !== "string" || valor.length === 0 || valor.length > 300) return porDefecto;
  // Rechazos explícitos antes de interpretar: protocolo relativo, barras invertidas, caracteres de control.
  if (!valor.startsWith("/") || valor.startsWith("//") || valor.includes("\\") || tieneControl(valor)) return porDefecto;
  let url: URL;
  try {
    url = new URL(valor, "https://destino.invalid");
  } catch {
    return porDefecto;
  }
  if (url.origin !== "https://destino.invalid") return porDefecto;
  const ruta = url.pathname;
  if (!PERMITIDO.test(ruta)) return porDefecto;
  return ruta.length > 1 && ruta.endsWith("/") ? ruta.slice(0, -1) : ruta;
}
