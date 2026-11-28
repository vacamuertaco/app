export interface EntornoPublico {
  url: string;
  clavePublicable: string;
}

/**
 * Variables públicas de Supabase. Devuelve null si faltan, para que la app
 * pueda arrancar en un clon limpio sin credenciales (modo "sin base").
 * Las referencias a process.env.NEXT_PUBLIC_* son literales a propósito: Next
 * solo las inlinea así.
 */
export function entornoPublico(): EntornoPublico | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  // Clave nueva (sb_publishable_…) o la anon legacy; hoy Vercel tiene la anon cargada.
  const clavePublicable =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !clavePublicable) return null;
  return { url, clavePublicable };
}
