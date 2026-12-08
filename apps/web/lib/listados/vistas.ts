/**
 * Contador de vistas de la ficha: reglas puras (sin red ni base), para probarlas aparte.
 *
 * - Deduplicación: una cookie de la visita guarda qué avisos vio este navegador y a qué hora
 *   (en horas desde 1970). Una vista por aviso cada 24 h; como mucho 100 avisos recordados.
 * - Bots: se descarta todo agente vacío o que se declare robot, rastreador, vista previa de
 *   enlaces o herramienta de línea de comandos. Es un filtro básico; el límite por IP hace el resto.
 */

export const COOKIE_VISTAS = "vm_vistas";
export const RUTA_COOKIE_VISTAS = "/api/v1/avisos";
export const HORAS_DEDUPLICACION = 24;
export const MAX_RECORDADOS = 100;

const BOTS =
  /bot|crawl|spider|slurp|scrap|fetch|preview|headless|lighthouse|pagespeed|pingdom|monitor|uptime|facebookexternalhit|embedly|whatsapp|telegram|skype|discord|curl|wget|python|httpclient|okhttp|go-http|java\/|node-fetch|axios|undici|postman|insomnia|phantom|selenium|puppeteer|playwright/i;

export function esBot(agente: string | null | undefined): boolean {
  const a = (agente ?? "").trim();
  return a.length < 10 || BOTS.test(a);
}

export type Recordados = Map<number, number>;

/** Lee la cookie (`id.hora` separados por `_`) y descarta lo vencido o mal formado. */
export function leerRecordados(valor: string | null | undefined, horaActual: number): Recordados {
  const r: Recordados = new Map();
  for (const parte of (valor ?? "").split("_").slice(0, MAX_RECORDADOS)) {
    const m = /^(\d{1,18})\.(\d{1,9})$/.exec(parte);
    if (!m) continue;
    const id = Number(m[1]);
    const hora = Number(m[2]);
    if (!Number.isSafeInteger(id) || hora > horaActual || horaActual - hora >= HORAS_DEDUPLICACION) continue;
    r.set(id, Math.max(hora, r.get(id) ?? 0));
  }
  return r;
}

export function yaVisto(r: Recordados, id: number): boolean {
  return r.has(id);
}

/** Agrega el aviso y devuelve el nuevo valor de la cookie (los más recientes primero). */
export function recordar(r: Recordados, id: number, horaActual: number): string {
  const lista = [[id, horaActual] as const, ...[...r].filter(([i]) => i !== id).sort((a, b) => b[1] - a[1])];
  return lista
    .slice(0, MAX_RECORDADOS)
    .map(([i, h]) => `${i}.${h}`)
    .join("_");
}

export function horaDe(ms: number): number {
  return Math.floor(ms / 3_600_000);
}

/** El pedido viene de una página de este sitio (protege de POST desde otros orígenes). */
export function mismoOrigen(origen: string | null, host: string | null): boolean {
  if (!origen || !host) return false;
  try {
    return new URL(origen).host === host;
  } catch {
    return false;
  }
}
