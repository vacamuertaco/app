import { Archivo, IBM_Plex_Mono, Public_Sans } from "next/font/google";

// next/font descarga las fuentes en el build y las sirve desde el mismo dominio (sin pedidos a
// Google en runtime; la CSP queda en font-src 'self').
export const archivo = Archivo({
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});
export const publicSans = Public_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-public-sans",
  display: "swap",
});
export const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["500"],
  variable: "--font-plex-mono",
  display: "swap",
});

export const clasesFuentes = `${archivo.variable} ${publicSans.variable} ${plexMono.variable}`;
