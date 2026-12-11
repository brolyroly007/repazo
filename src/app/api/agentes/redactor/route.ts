import { z } from "zod";
import { contadorDeAvance, respuestaEnVivo, vigilarCampo } from "@/lib/servidor/flujo";
import { leer, TextoClase } from "@/lib/servidor/entrada";
import { bloqueClase, bloqueTexto, pedirJSON } from "@/lib/servidor/claude";
import { pedidoApuntes, pedidoRepaso, pedidoResumen, SISTEMA } from "@/lib/servidor/prompts";
import { ApuntesSchema, RepasoSchema, ResumenYDiapositivasSchema } from "@/lib/esquemas";
import { AnalisisSchema, DominioSchema, erroresDeIntento, IntentoEntrada } from "@/lib/servidor/esquemasEntrada";

export const maxDuration = 300;

const Entrada = z.discriminatedUnion("encargo", [
  z.object({ encargo: z.literal("resumen"), texto: TextoClase, analisis: AnalisisSchema }),
  z.object({ encargo: z.literal("apuntes"), texto: TextoClase, analisis: AnalisisSchema }),
  z.object({
    encargo: z.literal("repaso"),
    texto: TextoClase,
    analisis: AnalisisSchema,
    flojos: z.array(DominioSchema).min(1).max(12),
    intento: IntentoEntrada,
  }),
]);

/** Redactor: resumen y diapositivas, apuntes por tema, y el contenido de las sesiones de repaso. */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const e = await leer(request, Entrada);

    if (e.encargo === "resumen") {
      const total = e.analisis.encargo_redactor.numero_diapositivas;
      emitir({ t: "log", agente: "redactor", msg: "Escribiendo el resumen de una página…" });
      const diapositivas = contadorDeAvance(emitir, "redactor", "nota", total, (n, t) =>
        `Diapositiva ${n} de ${t}`,
      );
      const material = await pedirJSON({
        sistema: SISTEMA,
        contenido: [bloqueClase(e.texto), bloqueTexto(pedidoResumen(e.analisis))],
        esquema: ResumenYDiapositivasSchema,
        esfuerzo: "medium",
        alEscribir: diapositivas,
        signal,
      });
      emitir({
        t: "herramienta",
        agente: "redactor",
        herramienta: "Archivo .pptx",
        msg: `Armé ${material.diapositivas.length} diapositivas descargables.`,
      });
      return material;
    }

    if (e.encargo === "apuntes") {
      emitir({ t: "log", agente: "redactor", msg: "Ordenando los apuntes por tema…" });
      const secciones = vigilarCampo("titulo", (titulo) =>
        emitir({ t: "progreso", agente: "redactor", msg: `Apuntes: ${titulo}` }),
      );
      const apuntes = await pedirJSON({
        sistema: SISTEMA,
        contenido: [bloqueClase(e.texto), bloqueTexto(pedidoApuntes(e.analisis))],
        esquema: ApuntesSchema,
        esfuerzo: "medium",
        alEscribir: secciones,
        signal,
      });
      emitir({
        t: "herramienta",
        agente: "redactor",
        herramienta: "Archivo .docx",
        msg: `Apuntes listos: ${apuntes.secciones.length} temas, descargables en Word.`,
      });
      return apuntes;
    }

    const nombreTema = (id: string) => e.analisis.temas.find((t) => t.id === id)?.nombre ?? id;
    emitir({
      t: "log",
      agente: "redactor",
      msg: `Preparando el repaso de ${e.flojos.map((f) => nombreTema(f.tema_id)).join(", ")}…`,
    });
    const avance = vigilarCampo("analogia", () =>
      emitir({ t: "progreso", agente: "redactor", msg: "Escribí una explicación nueva con su analogía" }),
    );
    const repaso = await pedirJSON({
      sistema: SISTEMA,
      contenido: [
        bloqueClase(e.texto),
        bloqueTexto(
          pedidoRepaso({
            temas: e.analisis.temas,
            flojos: e.flojos,
            errores: erroresDeIntento({ ...e.intento, nombreTema }),
          }),
        ),
      ],
      esquema: RepasoSchema,
      esfuerzo: "medium",
      alEscribir: avance,
      signal,
    });
    return repaso;
  });
}
