import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { entornoPublico } from "./entorno";
import type { Database } from "./types.generated";

export type { Database, Json } from "./types.generated";
export { entornoPublico, type EntornoPublico } from "./entorno";

export type ClienteDb = SupabaseClient<Database>;

/** Cliente anónimo, sin sesión. Solo ve lo que RLS deja leer al rol anon. */
export function crearClientePublico(): ClienteDb | null {
  const env = entornoPublico();
  if (!env) return null;
  return createClient<Database>(env.url, env.clavePublicable, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
