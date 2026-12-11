import { z } from "zod";
import { respuestaEnVivo, vigilarCampo } from "@/lib/servidor/flujo";
import { Fecha, leer, PreferenciasSchema, TextoClase, Zona } from "@/lib/servidor/entrada";
import { bloqueClase, bloqueTexto, pedirJSON } from "@/lib/servidor/claude";
import { pedidoAjuste, pedidoAnalisis, pedidoDiagnostico, SISTEMA } from "@/lib/servidor/prompts";
import { AjusteSchema, AnalisisSchema, DiagnosticoSchema } from "@/lib/esquemas";
import { DominioSchema, erroresDeIntento, IntentoEntrada } from "@/lib/servidor/esquemasEntrada";
import { hoyEn } from "@/lib/fechas";

export const maxDuration = 300;

const Entrada = z.discriminatedUnion("fase", [
  z.object({
    fase: z.literal("analisis"),
    texto: TextoClase,
    curso: z.string().max(200),
    preocupacion: z.string().max(1000),
    fechaExamen: Fecha,
    zona: Zona,
    material: z.string().max(500),
  }),
  z.object({
    fase: z.literal("diagnostico"),
    texto: TextoClase,
    analisis: AnalisisSchema,
    intento: IntentoEntrada,
    fechaExamen: Fecha,
    zona: Zona,
    preferencias: PreferenciasSchema,
  }),
  z.object({
    fase: z.literal("ajuste"),
    texto: TextoClase,
    analisis: AnalisisSchema,
    antes: z.array(DominioSchema).max(12),
    despues: z.array(DominioSchema).max(12),
    fechaExamen: Fecha,
    zona: Zona,
  }),
]);

/**
 * Orquestador: lee la clase y reparte el trabajo; después del simulacro decide qué
 * repasar; después de la reevaluación decide si ya está listo o necesita otro refuerzo.
 */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const e = await leer(request, Entrada);
    const hoy = hoyEn(e.zona);

    if (e.fase === "analisis") {
      emitir({ t: "log", agente: "orquestador", msg: "Leyendo la clase completa para repartir el trabajo…" });
      const temas = vigilarCampo("nombre", (nombre) =>
        emitir({ t: "progreso", agente: "orquestador", msg: `Tema detectado: ${nombre}` }),
      );
      const analisis = await pedirJSON({
        sistema: SISTEMA,
        contenido: [
          bloqueClase(e.texto),
          bloqueTexto(
            pedidoAnalisis({
              curso: e.curso,
              preocupacion: e.preocupacion,
              hoy,
              fechaExamen: e.fechaExamen,
              material: e.material,
            }),
          ),
        ],
        esquema: AnalisisSchema,
        esfuerzo: "medium",
        maxTokens: 16000,
        alEscribir: temas,
        signal,
      });
      for (const d of analisis.decisiones) emitir({ t: "decision", agente: "orquestador", decision: d });
      return analisis;
    }

    if (e.fase === "diagnostico") {
      emitir({ t: "log", agente: "orquestador", msg: "Revisando tu resultado tema por tema…" });
      const nombreTema = (id: string) => e.analisis.temas.find((t) => t.id === id)?.nombre ?? id;
      const errores = erroresDeIntento({ ...e.intento, nombreTema });
      const diagnostico = await pedirJSON({
        sistema: SISTEMA,
        contenido: [
          bloqueClase(e.texto),
          bloqueTexto(
            pedidoDiagnostico({
              temas: e.analisis.temas,
              dominio: e.intento.correccion.dominio,
              nota20: e.intento.correccion.nota20,
              errores,
              hoy,
              fechaExamen: e.fechaExamen,
              preferencias: e.preferencias,
            }),
          ),
        ],
        esquema: DiagnosticoSchema,
        esfuerzo: "medium",
        maxTokens: 12000,
        signal,
      });
      for (const d of diagnostico.decisiones) emitir({ t: "decision", agente: "orquestador", decision: d });
      return diagnostico;
    }

    emitir({ t: "log", agente: "orquestador", msg: "Comparando tu reevaluación con el simulacro…" });
    const ajuste = await pedirJSON({
      sistema: SISTEMA,
      contenido: [
        bloqueClase(e.texto),
        bloqueTexto(
          pedidoAjuste({
            temas: e.analisis.temas,
            antes: e.antes,
            despues: e.despues,
            hoy,
            fechaExamen: e.fechaExamen,
          }),
        ),
      ],
      esquema: AjusteSchema,
      esfuerzo: "medium",
      maxTokens: 8000,
      signal,
    });
    for (const d of ajuste.decisiones) emitir({ t: "decision", agente: "orquestador", decision: d });
    return ajuste;
  });
}
