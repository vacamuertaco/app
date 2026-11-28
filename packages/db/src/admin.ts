import "server-only";
import { createClient } from "@supabase/supabase-js";
import { entornoPublico } from "./entorno";
import type { ClienteDb } from "./index";
import type { Database } from "./types.generated";

/**
 * Cliente con service role: SALTEA RLS. Solo servidor (`server-only` rompe el
 * build si se importa desde un componente de cliente) y solo para lógica de
 * negocio en /api/v1 y /bo. La clave nunca lleva prefijo NEXT_PUBLIC_.
 */
export function crearClienteServicio(): ClienteDb {
  const env = entornoPublico();
  const clave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!env || !clave) {
    throw new Error("Falta NEXT_PUBLIC_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en el entorno del servidor.");
  }
  return createClient<Database>(env.url, clave, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
