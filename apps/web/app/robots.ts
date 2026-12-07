import type { MetadataRoute } from "next";
import { reglasRobots } from "@/lib/indexacion";

// Se evalúa en cada request: VERCEL_ENV es el del deploy que responde.
export const dynamic = "force-dynamic";

export default function robots(): MetadataRoute.Robots {
  return reglasRobots(process.env.VERCEL_ENV);
}
