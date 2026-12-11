import { z } from "zod";
import { del } from "@vercel/blob";
import { ErrorAgente } from "./claude";

/** Tope del contenido de una clase (~100 mil palabras); más que eso se pide dividir. */
export const LIMITE_TEXTO = 400_000;

export const TextoClase = z
  .string()
  .min(40, "La clase tiene muy poco contenido para estudiar.")
  .max(LIMITE_TEXTO, "La clase es demasiado larga. Divídela en partes.");

export const PreferenciasSchema = z.object({
  franja: z.enum(["manana", "tarde", "noche"]),
  minutosSesion: z.number().int().min(10).max(90),
});

export const Fecha = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const FechaHora = z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);

export const Zona = z
  .string()
  .max(64)
  .refine((z) => {
    try {
      new Intl.DateTimeFormat("es", { timeZone: z });
      return true;
    } catch {
      return false;
    }
  }, "Zona horaria no válida");

export async function leer<S extends z.ZodType>(request: Request, esquema: S): Promise<z.infer<S>> {
  let crudo: unknown;
  try {
    crudo = await request.json();
  } catch {
    throw new ErrorAgente("La petición llegó vacía o dañada.");
  }
  const r = esquema.safeParse(crudo);
  if (!r.success) {
    const primero = r.error.issues[0];
    console.error("[repazo] entrada inválida:", JSON.stringify(r.error.issues.slice(0, 3)));
    throw new ErrorAgente(
      primero?.message && !primero.message.startsWith("Invalid")
        ? primero.message
        : "Faltan datos para este paso. Vuelve a intentarlo.",
    );
  }
  return r.data;
}

/** Solo aceptamos archivos subidos a nuestro propio almacén temporal. */
export function urlDeAlmacen(url: string): string {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    throw new ErrorAgente("La dirección del archivo no es válida.");
  }
  if (u.protocol !== "https:" || !u.hostname.endsWith(".blob.vercel-storage.com")) {
    throw new ErrorAgente("El archivo debe subirse desde Repazo.");
  }
  return u.toString();
}

/** Borra el archivo temporal apenas se procesó (además caduca solo en un día). */
export async function borrarArchivo(url: string) {
  try {
    await del(url);
  } catch (err) {
    console.error("[repazo] no se pudo borrar el archivo temporal:", err);
  }
}
