import { z } from "zod";
import { respuestaEnVivo } from "@/lib/servidor/flujo";
import { borrarArchivo, leer, urlDeAlmacen } from "@/lib/servidor/entrada";
import { transcribirURL } from "@/lib/servidor/deepgram";
import { duracionLegible } from "@/lib/fechas";

export const maxDuration = 300;

const Entrada = z.object({
  url: z.string(),
  nombre: z.string().max(300),
});

/** Transcriptor: convierte la grabación de la clase en texto con marcas de minuto. */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const { url, nombre } = await leer(request, Entrada);
    const direccion = urlDeAlmacen(url);
    emitir({
      t: "herramienta",
      agente: "transcriptor",
      herramienta: "Deepgram · nova-3",
      msg: `Escuchando «${nombre}»`,
    });
    try {
      const { texto, duracion } = await transcribirURL(direccion, signal);
      const palabras = texto.split(/\s+/).length;
      emitir({
        t: "log",
        agente: "transcriptor",
        msg: `Transcribí ${duracionLegible(duracion)} de clase (${palabras.toLocaleString("es-PE")} palabras).`,
      });
      return { texto, duracion };
    } finally {
      await borrarArchivo(direccion);
    }
  });
}
