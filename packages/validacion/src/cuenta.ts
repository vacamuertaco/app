import { z } from "zod";
import { msg } from "./mensajes";

/**
 * Reglas de la cuenta del anunciante. Las mismas en el cliente y en el servidor (el servidor es la
 * fuente de verdad). Fuentes: PRD §7.1, §7.11 y §12, y los diseños de docs/design/cuenta.
 */

/** PRD §12. */
export const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const LARGO_MAXIMO_EMAIL = 254;
/** Supabase Auth usa bcrypt, que solo considera 72 bytes. */
export const LARGO_MAXIMO_CONTRASENA = 72;

export function normalizarEmail(valor: string): string {
  return valor.trim().toLowerCase();
}

/** Reglas visibles de la contraseña (diseño RecuperarContrasena y PRD §12: 8 o más, letra y número). */
export function reglasContrasena(contrasena: string) {
  return {
    largo: contrasena.length >= 8,
    numero: /\d/.test(contrasena),
    letra: /\p{L}/u.test(contrasena),
  };
}

export function contrasenaCumpleReglas(contrasena: string): boolean {
  const r = reglasContrasena(contrasena);
  return r.largo && r.numero && r.letra;
}

/** Deja solo los dígitos: acepta "30-12345678-9" o "30123456789". */
export function normalizarCuit(valor: string): string {
  return valor.replace(/\D/g, "");
}

/** 11 dígitos con dígito verificador válido (módulo 11). Igual al CHECK de la base. */
export function cuitValido(cuit: string): boolean {
  if (!/^\d{11}$/.test(cuit)) return false;
  const pesos = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2];
  const suma = pesos.reduce((acc, p, i) => acc + p * Number(cuit[i]), 0);
  const verificador = (11 - (suma % 11)) % 11;
  return verificador === Number(cuit[10]);
}

const texto = z.preprocess((v) => (typeof v === "string" ? v : ""), z.string());

const email = (obligatorio: string, formato: string) =>
  texto
    .transform(normalizarEmail)
    .pipe(z.string().min(1, obligatorio).max(LARGO_MAXIMO_EMAIL, formato).regex(REGEX_EMAIL, formato));

const contrasenaNueva = texto.pipe(
  z
    .string()
    .min(1, msg("contrasenaObligatoria"))
    .max(LARGO_MAXIMO_CONTRASENA, msg("contrasenaLarga"))
    .refine(contrasenaCumpleReglas, msg("contrasenaReglas")),
);

const casilla = z.preprocess((v) => v === true || v === "on" || v === "true", z.boolean());

/** Ingresar. Al ingresar no se exponen las reglas de la contraseña: solo es obligatoria. */
export const esquemaIngreso = z.object({
  email: email(msg("emailObligatorio"), msg("emailFormato")),
  contrasena: texto.pipe(
    z.string().min(1, msg("contrasenaObligatoria")).max(LARGO_MAXIMO_CONTRASENA, msg("credencialesInvalidas")),
  ),
});

/** Ingresar al BackOffice (diseño BOLogin): mismos textos de validación que el prototipo. */
export const esquemaIngresoBo = z.object({
  email: email(msg("boEmailInvalido"), msg("boEmailInvalido")),
  contrasena: texto.pipe(
    z.string().min(1, msg("boContrasenaObligatoria")).max(LARGO_MAXIMO_CONTRASENA, msg("boCredenciales")),
  ),
});

/** Código de verificación en dos pasos (BOLogin, paso 2): 6 números, como el prototipo (`/^\d{6}$/`). */
export const esquemaCodigoBo = z.object({
  codigo: texto.pipe(z.string().regex(/^\d{6}$/, msg("boCodigoInvalido"))),
});

/** Cambiar la contraseña con la sesión abierta (BackOffice): pide la actual y una nueva distinta. */
export const esquemaCambiarContrasena = z
  .object({
    actual: texto.pipe(
      z.string().min(1, msg("boContrasenaActualObligatoria")).max(LARGO_MAXIMO_CONTRASENA, msg("boContrasenaActualIncorrecta")),
    ),
    contrasena: contrasenaNueva,
    repetir: texto,
  })
  .superRefine((d, ctx) => {
    if (d.contrasena === d.actual) {
      ctx.addIssue({ code: "custom", path: ["contrasena"], message: msg("contrasenaIgualAnterior") });
    }
    if (d.repetir !== d.contrasena) {
      ctx.addIssue({ code: "custom", path: ["repetir"], message: msg("contrasenasNoCoinciden") });
    }
  });

/** Crear cuenta (diseño Acceso, modo crear). */
export const esquemaRegistro = z
  .object({
    tipo: z.preprocess((v) => (v === "empresa" ? "empresa" : "particular"), z.enum(["particular", "empresa"])),
    nombre: texto.transform((v) => v.trim().replace(/\s+/g, " ")).pipe(
      z.string().min(2, msg("nombreObligatorio")).max(120, msg("nombreObligatorio")),
    ),
    razonSocial: texto.transform((v) => v.trim().replace(/\s+/g, " ")),
    cuit: texto.transform(normalizarCuit),
    email: email(msg("emailObligatorio"), msg("emailFormato")),
    contrasena: contrasenaNueva,
    aceptaTerminos: casilla,
  })
  .superRefine((d, ctx) => {
    if (d.tipo === "empresa") {
      if (d.razonSocial.length < 2 || d.razonSocial.length > 160) {
        ctx.addIssue({ code: "custom", path: ["razonSocial"], message: msg("razonSocialObligatoria") });
      }
      if (d.cuit !== "") {
        if (d.cuit.length !== 11) {
          ctx.addIssue({ code: "custom", path: ["cuit"], message: msg("cuitLargo") });
        } else if (!cuitValido(d.cuit)) {
          ctx.addIssue({ code: "custom", path: ["cuit"], message: msg("cuitInvalido") });
        }
      }
    }
    if (!d.aceptaTerminos) {
      ctx.addIssue({ code: "custom", path: ["aceptaTerminos"], message: msg("terminosObligatorio") });
    }
  })
  .transform((d) => ({
    tipo: d.tipo,
    nombre: d.nombre,
    // Un particular no guarda razón social ni CUIT.
    razonSocial: d.tipo === "empresa" ? d.razonSocial : null,
    cuit: d.tipo === "empresa" && d.cuit !== "" ? d.cuit : null,
    email: d.email,
    contrasena: d.contrasena,
  }));

/** Pedir el link para recuperar la contraseña (diseño RecuperarContrasena). */
export const esquemaRecuperar = z.object({
  email: email(msg("emailCuentaObligatorio"), msg("emailCuentaFormato")),
});

/** Reenviar el email de activación. */
export const esquemaReenvio = z.object({
  email: email(msg("emailObligatorio"), msg("emailFormato")),
});

/** Contraseña nueva con confirmación (diseño RecuperarContrasena). */
export const esquemaNuevaContrasena = z
  .object({ contrasena: contrasenaNueva, repetir: texto })
  .superRefine((d, ctx) => {
    if (d.repetir !== d.contrasena) {
      ctx.addIssue({ code: "custom", path: ["repetir"], message: msg("contrasenasNoCoinciden") });
    }
  });

export type DatosRegistro = z.output<typeof esquemaRegistro>;
export type ErroresPorCampo = Partial<Record<string, string>>;

export type ResultadoValidacion<T> = { ok: true; datos: T } | { ok: false; errores: ErroresPorCampo };

/** Valida y devuelve el primer error de cada campo (para mostrarlo debajo del campo). */
export function validar<S extends z.ZodType>(esquema: S, entrada: unknown): ResultadoValidacion<z.output<S>> {
  const r = esquema.safeParse(entrada);
  if (r.success) return { ok: true, datos: r.data };
  const errores: ErroresPorCampo = {};
  for (const issue of r.error.issues) {
    const campo = String(issue.path[0] ?? "_");
    if (!errores[campo]) errores[campo] = issue.message;
  }
  return { ok: false, errores };
}
