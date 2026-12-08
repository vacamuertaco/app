// Ilustraciones de ejemplo para las 9 notas de la semilla de staging (staging_notas.sql).
// SOLO PARA STAGING: no son fotos reales; el crédito las marca como «Ilustración de ejemplo».
// Se suben con ../staging_notas_imagenes_subir.mjs y se asocian con ../staging_notas_imagenes.sql.
//
// Dibuja cada una en SVG con la paleta del diseño (packages/ui/src/diseno/tokens.css) y la convierte a
// WebP con el Chromium de Playwright, que el repo ya tiene para las pruebas (sin dependencias nuevas).
// Deja <slug>.svg y <slug>.webp en esta carpeta. Los .webp ya están versionados: correr esto
// solo hace falta si se cambian los dibujos.
//
//   node supabase/semillas/imagenes-notas/generar.mjs

import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const DIR = dirname(fileURLToPath(import.meta.url));
const ANCHO = 1600;
const ALTO = 900;

// Tokens del diseño (packages/ui/src/diseno/tokens.css).
const C = {
  deepTeal: "#042f34",
  teal: "#0b555f",
  slate: "#41565e",
  gris: "#5c7780",
  yellow: "#fdc732",
  mint: "#b3f0d9",
  mist: "#e4eef0",
  blanco: "#ffffff",
  linea: "#b9cdd2",
  ink: "#16232b",
  danger: "#a3261b",
};

/** Cielo, sol y bardas: el mismo paisaje de fondo para todas, con el sol en distinto lugar. */
function paisaje(solX, solY) {
  return `
  <defs>
    <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${C.deepTeal}"/>
      <stop offset="1" stop-color="${C.teal}"/>
    </linearGradient>
  </defs>
  <rect width="${ANCHO}" height="${ALTO}" fill="url(#cielo)"/>
  <circle cx="${solX}" cy="${solY}" r="120" fill="${C.yellow}" opacity=".9"/>
  <circle cx="${solX}" cy="${solY}" r="190" fill="${C.yellow}" opacity=".12"/>
  <path d="M0 560 L180 560 L240 500 L520 500 L580 560 L760 560 L820 520 L1100 520 L1150 470 L1400 470 L1460 540 L1600 540 L1600 900 L0 900 Z" fill="${C.gris}" opacity=".55"/>
  <path d="M0 640 L300 640 L360 590 L700 590 L760 650 L1000 650 L1060 600 L1350 600 L1410 660 L1600 660 L1600 900 L0 900 Z" fill="${C.slate}"/>
  <rect y="760" width="${ANCHO}" height="140" fill="${C.deepTeal}"/>
  <path d="M0 760 L1600 760" stroke="${C.mint}" stroke-width="3" opacity=".35"/>`;
}

const casco = (x, y, s = 1) => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-120 20 C-120 -70 -60 -120 0 -120 C60 -120 120 -70 120 20 Z" fill="${C.yellow}"/>
    <rect x="-150" y="10" width="300" height="34" rx="17" fill="${C.yellow}"/>
    <path d="M-20 -118 L-20 10 M20 -118 L20 10" stroke="${C.deepTeal}" stroke-width="10" opacity=".25"/>
  </g>`;

const pickup = (x, y, s = 1, extra = "") => `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-260 -40 L-260 -120 L-70 -120 L-20 -200 L140 -200 L190 -120 L260 -110 L260 -40 Z" fill="${C.blanco}"/>
    <path d="M-5 -185 L130 -185 L170 -125 L-45 -125 Z" fill="${C.teal}"/>
    <rect x="-260" y="-60" width="520" height="22" fill="${C.linea}"/>
    <rect x="-250" y="-120" width="210" height="16" fill="${C.slate}"/>
    <path d="M-250 -134 L-250 -66 M-40 -120 L-40 -66" stroke="${C.linea}" stroke-width="10"/>
    <circle cx="-150" cy="-30" r="58" fill="${C.ink}"/>
    <circle cx="-150" cy="-30" r="26" fill="${C.linea}"/>
    <circle cx="160" cy="-30" r="58" fill="${C.ink}"/>
    <circle cx="160" cy="-30" r="26" fill="${C.linea}"/>
    <rect x="230" y="-100" width="30" height="18" rx="4" fill="${C.yellow}"/>
    ${extra}
  </g>`;

const casa = (x, y, s = 1, ventanas = 2) => {
  const v = Array.from({ length: ventanas }, (_, i) => {
    const vx = -140 + (i * 280) / Math.max(ventanas - 1, 1) - 30;
    return `<rect x="${vx}" y="-150" width="60" height="60" rx="6" fill="${C.yellow}"/>`;
  }).join("");
  return `
  <g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-220 -200 L0 -360 L220 -200 Z" fill="${C.mint}"/>
    <rect x="-200" y="-210" width="400" height="210" fill="${C.blanco}"/>
    ${v}
    <rect x="-35" y="-110" width="70" height="110" rx="6" fill="${C.teal}"/>
  </g>`;
};

const hoja = (x, y, s = 1, lineas = 5, titulo = true) => {
  const l = Array.from(
    { length: lineas },
    (_, i) => `<rect x="-120" y="${-90 + i * 46}" width="${i % 2 ? 180 : 240}" height="16" rx="8" fill="${C.linea}"/>`,
  ).join("");
  return `
  <g transform="translate(${x} ${y}) scale(${s})">
    <rect x="-170" y="-250" width="340" height="440" rx="18" fill="${C.blanco}"/>
    ${titulo ? `<circle cx="-90" cy="-170" r="42" fill="${C.mint}"/><rect x="-30" y="-190" width="150" height="18" rx="9" fill="${C.teal}"/><rect x="-30" y="-158" width="110" height="14" rx="7" fill="${C.linea}"/>` : ""}
    ${l}
  </g>`;
};

const tilde = (x, y, s = 1) =>
  `<path transform="translate(${x} ${y}) scale(${s})" d="M-28 0 L-8 22 L30 -24" fill="none" stroke="${C.teal}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;

const globo = (x, y, w, h, color, cola = "izq") => `
  <g transform="translate(${x} ${y})">
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="40" fill="${color}"/>
    <path d="${cola === "izq" ? `M${-w / 2 + 50} ${h / 2 - 2} L${-w / 2 + 30} ${h / 2 + 50} L${-w / 2 + 110} ${h / 2 - 2} Z` : `M${w / 2 - 50} ${h / 2 - 2} L${w / 2 - 30} ${h / 2 + 50} L${w / 2 - 110} ${h / 2 - 2} Z`}" fill="${color}"/>
  </g>`;

/** Una ilustración por nota (slug de staging_notas.sql). El texto alternativo está en staging_notas_imagenes.sql. */
export const IMAGENES = [
  {
    slug: "cv-yacimiento",
    svg: () => `${paisaje(1320, 220)}${hoja(700, 520, 1)}${tilde(640, 450, 1)}${tilde(640, 542, 1)}${casco(1000, 720, 0.9)}`,
  },
  {
    slug: "licencia-profesional",
    svg: () => `${paisaje(260, 200)}
      <g transform="translate(720 520)">
        <rect x="-300" y="-180" width="600" height="360" rx="28" fill="${C.blanco}"/>
        <rect x="-300" y="-180" width="600" height="70" rx="28" fill="${C.yellow}"/>
        <rect x="-300" y="-140" width="600" height="30" fill="${C.yellow}"/>
        <circle cx="-170" cy="40" r="80" fill="${C.mint}"/>
        <rect x="-50" y="-20" width="260" height="20" rx="10" fill="${C.teal}"/>
        <rect x="-50" y="30" width="200" height="16" rx="8" fill="${C.linea}"/>
        <rect x="-50" y="74" width="230" height="16" rx="8" fill="${C.linea}"/>
      </g>
      <g transform="translate(1160 620)">
        <circle r="150" fill="none" stroke="${C.blanco}" stroke-width="36"/>
        <circle r="38" fill="${C.blanco}"/>
        <path d="M-150 0 L-38 0 M38 0 L150 0 M0 38 L0 150" stroke="${C.blanco}" stroke-width="30"/>
      </g>`,
  },
  {
    slug: "alquilar-anelo",
    svg: () => `${paisaje(1300, 200)}${casa(720, 760, 1.05, 2)}
      <g transform="translate(1120 560) rotate(-30)">
        <circle r="70" fill="none" stroke="${C.yellow}" stroke-width="30"/>
        <rect x="60" y="-15" width="240" height="30" rx="10" fill="${C.yellow}"/>
        <rect x="230" y="15" width="24" height="50" fill="${C.yellow}"/>
        <rect x="270" y="15" width="24" height="36" fill="${C.yellow}"/>
      </g>`,
  },
  {
    slug: "pickup-usada",
    svg: () => `${paisaje(260, 190)}${pickup(640, 760, 1.1)}${hoja(1220, 470, 0.7, 4, false)}${tilde(1150, 420, 0.9)}${tilde(1150, 482, 0.9)}${tilde(1150, 544, 0.9)}`,
  },
  {
    slug: "presupuesto-gasista",
    svg: () => `${paisaje(260, 220)}${hoja(1080, 520, 0.9, 5, true)}
      <g transform="translate(560 560)">
        <circle r="210" fill="${C.deepTeal}" opacity=".55"/>
        <path d="M0 -170 C70 -90 120 -40 120 40 C120 115 65 170 0 170 C-65 170 -120 115 -120 40 C-120 -20 -80 -60 -50 -100 C-40 -40 -10 -20 0 -20 C10 -70 -10 -120 0 -170 Z" fill="${C.yellow}"/>
        <path d="M0 10 C40 50 55 80 55 110 C55 145 30 170 0 170 C-30 170 -55 145 -55 110 C-55 80 -30 50 0 10 Z" fill="${C.blanco}"/>
      </g>
      <g transform="translate(760 760) rotate(-35)">
        <rect x="-20" y="-200" width="40" height="230" rx="16" fill="${C.mint}"/>
        <path d="M-60 -260 a60 60 0 1 0 120 0 l-30 0 l0 40 l-60 0 l0 -40 Z" fill="${C.mint}"/>
      </g>`,
  },
  {
    slug: "diagramas",
    svg: () => {
      const dias = Array.from({ length: 28 }, (_, i) => {
        const x = -315 + (i % 7) * 90;
        const y = -150 + Math.floor(i / 7) * 80;
        return `<rect x="${x}" y="${y}" width="72" height="62" rx="10" fill="${i < 14 ? C.yellow : C.mint}"/>`;
      }).join("");
      return `${paisaje(1340, 190)}
      <g transform="translate(800 520)">
        <rect x="-360" y="-280" width="720" height="500" rx="24" fill="${C.blanco}"/>
        <rect x="-360" y="-280" width="720" height="100" rx="24" fill="${C.teal}"/>
        <rect x="-360" y="-210" width="720" height="30" fill="${C.teal}"/>
        <rect x="-250" y="-310" width="26" height="80" rx="13" fill="${C.slate}"/>
        <rect x="224" y="-310" width="26" height="80" rx="13" fill="${C.slate}"/>
        ${dias}
      </g>`;
    },
  },
  {
    slug: "entrevista-locacion",
    svg: () => `${paisaje(1340, 210)}${globo(620, 430, 460, 200, C.blanco, "izq")}${globo(1000, 600, 420, 180, C.mint, "der")}
      <rect x="450" y="400" width="300" height="20" rx="10" fill="${C.linea}"/><rect x="450" y="440" width="220" height="20" rx="10" fill="${C.linea}"/>
      <rect x="850" y="580" width="280" height="20" rx="10" fill="${C.teal}" opacity=".5"/><rect x="850" y="620" width="200" height="20" rx="10" fill="${C.teal}" opacity=".5"/>
      ${casco(400, 740, 0.75)}`,
  },
  {
    slug: "alquiler-cuadrillas",
    svg: () => `${paisaje(280, 200)}${casa(800, 760, 1.25, 4)}${pickup(1300, 790, 0.6)}`,
  },
  {
    slug: "pickup-flota",
    svg: () =>
      `${paisaje(1320, 200)}${pickup(
        760,
        770,
        1.25,
        `<rect x="-20" y="-222" width="160" height="22" rx="8" fill="${C.yellow}"/>
         <path d="M-230 -120 L-230 -330" stroke="${C.blanco}" stroke-width="8"/>
         <path d="M-226 -330 L-120 -305 L-226 -280 Z" fill="${C.yellow}"/>
         <rect x="-215" y="-196" width="40" height="80" rx="12" fill="${C.danger}"/>`,
      )}`,
  },
];

function svgCompleto(cuerpo) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${ANCHO}" height="${ALTO}" viewBox="0 0 ${ANCHO} ${ALTO}">${cuerpo}</svg>`;
}

async function main() {
  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  for (const img of IMAGENES) {
    const svg = svgCompleto(img.svg());
    writeFileSync(join(DIR, `${img.slug}.svg`), svg + "\n");
    // SVG -> canvas -> WebP (calidad 0.82), todo en el navegador.
    const base64 = await pagina.evaluate(
      async ({ svg, ancho, alto }) => {
        const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
        const imagen = new Image();
        imagen.src = url;
        await imagen.decode();
        const lienzo = document.createElement("canvas");
        lienzo.width = ancho;
        lienzo.height = alto;
        lienzo.getContext("2d").drawImage(imagen, 0, 0, ancho, alto);
        URL.revokeObjectURL(url);
        return lienzo.toDataURL("image/webp", 0.82).split(",")[1];
      },
      { svg, ancho: ANCHO, alto: ALTO },
    );
    const bytes = Buffer.from(base64, "base64");
    if (bytes.subarray(8, 12).toString() !== "WEBP") throw new Error(`${img.slug}: el navegador no generó WebP`);
    writeFileSync(join(DIR, `${img.slug}.webp`), bytes);
    console.log(`${img.slug}.webp  ${(bytes.length / 1024).toFixed(0)} KB`);
  }
  await navegador.close();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
