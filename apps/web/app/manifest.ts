import type { MetadataRoute } from "next";

/** Íconos de app (marca Línea E, ícono principal sobre Deep Teal). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "vacamuerta.co",
    short_name: "vacamuerta.co",
    start_url: "/",
    display: "standalone",
    theme_color: "#042f34",
    background_color: "#042f34",
    icons: [
      { src: "/marca/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/marca/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/marca/icon-512-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
