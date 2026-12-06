import { NextResponse } from "next/server";
import { crearClientePublico } from "@vm/db";

export const dynamic = "force-dynamic";

/** Sonda de salud: confirma que la app corre y que el rol anon llega a la base. */
export async function GET() {
  const db = crearClientePublico();
  let base: "ok" | "sin_configurar" | "error" = "sin_configurar";
  if (db) {
    const { error } = await db.from("seccion").select("id", { head: true, count: "exact" });
    base = error ? "error" : "ok";
  }
  return NextResponse.json(
    { estado: base === "error" ? "degradado" : "ok", base },
    {
      status: base === "error" ? 503 : 200,
      headers: { "Cache-Control": "no-store" },
    },
  );
}
