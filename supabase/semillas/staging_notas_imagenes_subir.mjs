// SUBIDA DE LAS IMÁGENES DE EJEMPLO DE LAS NOTAS, SOLO A STAGING. NUNCA EN PRODUCCIÓN.
//
// Sube las 9 ilustraciones de imagenes-notas/*.webp al bucket público `notas` de Supabase Storage
// (ruta ejemplos/<slug>.webp). Después, staging_notas_imagenes.sql las asocia a cada nota con su
// texto alternativo. Sin dependencias: Node 22 (fetch nativo).
//
// Necesita la clave de servicio de staging (Storage no deja subir con la clave pública). Se lee del
// entorno de quien lo corre y nunca se imprime ni se guarda. El script se niega a correr si la URL
// no es la del proyecto de staging (owbxcrdiqkikqzrarugs).
//
//   VM_ENTORNO=staging \
//   NEXT_PUBLIC_SUPABASE_URL=https://owbxcrdiqkikqzrarugs.supabase.co \
//   SUPABASE_SERVICE_ROLE_KEY=<clave de servicio de staging> \
//   node supabase/semillas/staging_notas_imagenes_subir.mjs [--crear-bucket] [--borrar]
//
// --crear-bucket  Si el bucket `notas` no existe, lo crea (público, solo imágenes, hasta 1 MB).
//                 Sin esta opción y sin bucket, corta con un error y no sube nada.
// --borrar        Borra del bucket las 9 imágenes de ejemplo (no toca el bucket ni las notas:
//                 antes, sacá la asociación con las líneas de staging_notas_imagenes.sql).
//
// Es idempotente: volver a subir reemplaza los mismos archivos (x-upsert).

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const STAGING = "owbxcrdiqkikqzrarugs";
const PRODUCCION = "pxiznlmghctygtxrctto";
const BUCKET = "notas";
const CARPETA = "ejemplos";
const SLUGS = [
  "cv-yacimiento",
  "licencia-profesional",
  "alquilar-anelo",
  "pickup-usada",
  "presupuesto-gasista",
  "diagramas",
  "entrevista-locacion",
  "alquiler-cuadrillas",
  "pickup-flota",
];

const DIR = join(dirname(fileURLToPath(import.meta.url)), "imagenes-notas");
const args = new Set(process.argv.slice(2));

function cortar(mensaje) {
  console.error(`Error: ${mensaje}`);
  process.exit(1);
}

if (process.env.VM_ENTORNO !== "staging") cortar("solo para staging. Definí VM_ENTORNO=staging.");
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const clave = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
let host = "";
try {
  host = new URL(url).host;
} catch {
  cortar("NEXT_PUBLIC_SUPABASE_URL no es una URL.");
}
if (host.includes(PRODUCCION)) cortar("la URL es la de producción. Este script es solo para staging.");
if (host !== `${STAGING}.supabase.co`) cortar(`la URL tiene que ser https://${STAGING}.supabase.co (staging).`);
if (!clave) cortar("falta SUPABASE_SERVICE_ROLE_KEY (clave de servicio de staging) en el entorno.");

const base = `https://${host}/storage/v1`;
// Las claves nuevas (sb_secret_…) van solo en `apikey`; las JWT viejas, también como Bearer.
const auth = { apikey: clave, ...(clave.startsWith("eyJ") ? { authorization: `Bearer ${clave}` } : {}) };

async function pedir(metodo, ruta, { cuerpo, cabeceras = {} } = {}) {
  const r = await fetch(`${base}${ruta}`, { method: metodo, headers: { ...auth, ...cabeceras }, body: cuerpo });
  const texto = await r.text();
  return { ok: r.ok, estado: r.status, texto };
}

async function asegurarBucket() {
  const r = await pedir("GET", `/bucket/${BUCKET}`);
  if (r.ok) {
    const b = JSON.parse(r.texto);
    if (!b.public) cortar(`el bucket «${BUCKET}» existe pero no es público: las notas no podrían mostrar la imagen.`);
    return;
  }
  if (!args.has("--crear-bucket")) {
    cortar(`no existe el bucket «${BUCKET}». Volvé a correr con --crear-bucket para crearlo (solo staging).`);
  }
  const c = await pedir("POST", "/bucket", {
    cabeceras: { "content-type": "application/json" },
    cuerpo: JSON.stringify({
      id: BUCKET,
      name: BUCKET,
      public: true,
      file_size_limit: 1024 * 1024,
      allowed_mime_types: ["image/webp", "image/jpeg", "image/png"],
    }),
  });
  if (!c.ok) cortar(`no se pudo crear el bucket (HTTP ${c.estado}).`);
  console.log(`Bucket «${BUCKET}» creado (público, imágenes hasta 1 MB).`);
}

async function subir() {
  await asegurarBucket();
  for (const slug of SLUGS) {
    const archivo = readFileSync(join(DIR, `${slug}.webp`));
    const r = await pedir("POST", `/object/${BUCKET}/${CARPETA}/${slug}.webp`, {
      cabeceras: { "content-type": "image/webp", "x-upsert": "true", "cache-control": "3600" },
      cuerpo: archivo,
    });
    if (!r.ok) cortar(`no se pudo subir ${slug}.webp (HTTP ${r.estado}).`);
    console.log(`Subida: ${base}/object/public/${BUCKET}/${CARPETA}/${slug}.webp`);
  }
  console.log("Listo. Ahora aplicá supabase/semillas/staging_notas_imagenes.sql en staging.");
}

async function borrar() {
  const r = await pedir("DELETE", `/object/${BUCKET}`, {
    cabeceras: { "content-type": "application/json" },
    cuerpo: JSON.stringify({ prefixes: SLUGS.map((s) => `${CARPETA}/${s}.webp`) }),
  });
  if (!r.ok) cortar(`no se pudieron borrar las imágenes (HTTP ${r.estado}).`);
  console.log(`Borradas ${JSON.parse(r.texto).length} imágenes de ${BUCKET}/${CARPETA}.`);
}

await (args.has("--borrar") ? borrar() : subir());
