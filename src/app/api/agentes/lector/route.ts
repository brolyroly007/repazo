import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { respuestaEnVivo } from "@/lib/servidor/flujo";
import { borrarArchivo, leer, urlDeAlmacen } from "@/lib/servidor/entrada";
import { bloqueTexto, ErrorAgente, pedirTexto } from "@/lib/servidor/claude";
import { SISTEMA_LECTOR } from "@/lib/servidor/prompts";
import { textoDeDocx, textoDePptx } from "@/lib/servidor/extraer";

export const maxDuration = 300;

const Entrada = z.object({
  url: z.string(),
  nombre: z.string().max(300),
  tipo: z.enum(["pdf", "imagen", "pptx", "docx", "texto"]),
});

const TIPOS_IMAGEN = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

/** Lector: pasa a texto los PDF, las diapositivas y las fotos de la pizarra. */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const { url, nombre, tipo } = await leer(request, Entrada);
    const direccion = urlDeAlmacen(url);

    try {
      const archivo = await fetch(direccion, { signal });
      if (!archivo.ok) throw new ErrorAgente("No se pudo abrir el archivo subido.");
      const tipoMime = archivo.headers.get("content-type")?.split(";")[0] ?? "";
      const datos = await archivo.arrayBuffer();

      if (tipo === "pptx" || tipo === "docx") {
        emitir({ t: "log", agente: "lector", msg: `Abriendo «${nombre}»` });
        const { texto, partes } = tipo === "pptx" ? await textoDePptx(datos) : await textoDeDocx(datos);
        if (!texto.trim()) throw new ErrorAgente(`«${nombre}» no tiene texto que se pueda leer.`);
        emitir({
          t: "log",
          agente: "lector",
          msg: tipo === "pptx" ? `Leí ${partes} diapositivas de «${nombre}».` : `Leí «${nombre}».`,
        });
        return { texto: `## ${nombre}\n${texto}` };
      }

      if (tipo === "texto") {
        const texto = new TextDecoder().decode(datos);
        emitir({ t: "log", agente: "lector", msg: `Leí «${nombre}».` });
        return { texto: `## ${nombre}\n${texto}` };
      }

      const base64 = Buffer.from(datos).toString("base64");
      let bloque: Anthropic.Beta.BetaContentBlockParam;
      if (tipo === "pdf") {
        if (datos.byteLength > 24 * 1024 * 1024) {
          throw new ErrorAgente("El PDF pesa más de 24 MB. Comprímelo o divídelo en partes.");
        }
        bloque = {
          type: "document",
          source: { type: "base64", media_type: "application/pdf", data: base64 },
          title: nombre,
        };
      } else {
        if (!TIPOS_IMAGEN.has(tipoMime)) {
          throw new ErrorAgente("Esa imagen no se puede leer. Usa JPG, PNG o WEBP.");
        }
        if (datos.byteLength > 10 * 1024 * 1024) {
          throw new ErrorAgente("La foto pesa más de 10 MB. Envíala en menor calidad.");
        }
        bloque = {
          type: "image",
          source: {
            type: "base64",
            media_type: tipoMime as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
            data: base64,
          },
        };
      }

      emitir({
        t: "herramienta",
        agente: "lector",
        herramienta: tipo === "pdf" ? "Lectura de PDF" : "Visión",
        msg: `Leyendo «${nombre}»`,
      });

      let avisado = 0;
      const texto = await pedirTexto({
        sistema: SISTEMA_LECTOR,
        contenido: [
          bloque,
          bloqueTexto(
            `Pasa a texto ordenado este material de clase («${nombre}»). Empieza con un título #.`,
          ),
        ],
        esfuerzo: "low",
        maxTokens: 24000,
        signal,
        alEscribir: (acumulado) => {
          const lineas = acumulado.split("\n").length;
          if (lineas - avisado >= 25) {
            avisado = lineas;
            emitir({ t: "progreso", agente: "lector", msg: `Llevo ${lineas} líneas de «${nombre}»` });
          }
        },
      });
      if (!texto) throw new ErrorAgente(`No encontré contenido para estudiar en «${nombre}».`);
      emitir({ t: "log", agente: "lector", msg: `Terminé de leer «${nombre}».` });
      return { texto };
    } finally {
      await borrarArchivo(direccion);
    }
  });
}
