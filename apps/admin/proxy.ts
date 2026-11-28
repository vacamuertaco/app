import type { NextRequest } from "next/server";
import { refrescarSesion } from "@vm/db/next";

// Next 16: `proxy` reemplaza a `middleware`. Refresca la sesión de Supabase en cada request.
export async function proxy(request: NextRequest) {
  return refrescarSesion(request);
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
