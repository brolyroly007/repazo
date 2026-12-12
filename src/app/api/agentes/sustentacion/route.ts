import { z } from "zod";
import { respuestaEnVivo } from "@/lib/servidor/flujo";
import { leer, TextoClase } from "@/lib/servidor/entrada";
import { bloqueClase, bloqueTexto, ErrorAgente, pedirJSON } from "@/lib/servidor/claude";
import {
  pedidoSustentacionEvaluar,
  pedidoSustentacionPreguntas,
  SISTEMA,
} from "@/lib/servidor/prompts";
import { SustentacionEvaluacionSchema, SustentacionPreguntasSchema } from "@/lib/esquemas";

export const maxDuration = 300;

const Nivel = z.enum(["basico", "intermedio", "avanzado"]);
const Corto = (n: number) => z.string().max(n);

const TemaEntrada = z.object({
  id: Corto(20),
  nombre: Corto(200),
  descripcion: Corto(600),
  importancia: z.enum(["alta", "media", "baja"]),
});

const DiapositivaEntrada = z.object({
  titulo: Corto(300),
  puntos: z.array(Corto(400)).max(8),
  tema_id: Corto(20),
});

const PreguntaOralEntrada = z.object({
  id: Corto(20),
  diapositiva: z.number().int().min(0).max(40),
  tema_id: Corto(20),
  pregunta: Corto(1200),
  que_espera: Corto(1200),
});

const Entrada = z.discriminatedUnion("accion", [
  z.object({
    accion: z.literal("preguntas"),
    nivel: Nivel,
    texto: TextoClase,
    titulo: Corto(200),
    curso: Corto(120),
    temas: z.array(TemaEntrada).min(1).max(12),
    diapositivas: z.array(DiapositivaEntrada).min(2).max(24),
  }),
  z.object({
    accion: z.literal("evaluar"),
    nivel: Nivel,
    texto: TextoClase,
    titulo: Corto(200),
    preguntas: z.array(PreguntaOralEntrada).min(1).max(8),
    respuestas: z.record(Corto(20), Corto(6000)),
  }),
]);

/** Examinador en la sustentación oral: arma las preguntas según el nivel y califica lo que se respondió. */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const e = await leer(request, Entrada);

    if (e.accion === "preguntas") {
      emitir({ t: "log", agente: "examinador", msg: "Preparando las preguntas de tu sustentación…" });
      const r = await pedirJSON({
        sistema: SISTEMA,
        contenido: [
          bloqueClase(e.texto),
          bloqueTexto(
            pedidoSustentacionPreguntas({
              nivel: e.nivel,
              titulo: e.titulo,
              curso: e.curso,
              temas: e.temas,
              diapositivas: e.diapositivas,
            }),
          ),
        ],
        esquema: SustentacionPreguntasSchema,
        esfuerzo: "low",
        maxTokens: 6000,
        signal,
      });
      const ids = new Set(e.temas.map((t) => t.id));
      const ultima = e.diapositivas.length - 1;
      const preguntas = r.preguntas
        .filter((p) => p.pregunta.trim())
        .slice(0, 6)
        .map((p, i) => {
          const d = Math.min(Math.max(p.diapositiva, 1), ultima);
          const tema = ids.has(p.tema_id) ? p.tema_id : e.diapositivas[d]?.tema_id || e.temas[0].id;
          return { ...p, id: `o${i + 1}`, diapositiva: d, tema_id: tema };
        });
      if (preguntas.length < 3) throw new ErrorAgente("Las preguntas salieron incompletas. Vuelve a intentarlo.");
      return { saludo: r.saludo.trim(), preguntas };
    }

    emitir({ t: "log", agente: "examinador", msg: "Calificando tu sustentación…" });
    const r = await pedirJSON({
      sistema: SISTEMA,
      contenido: [
        bloqueClase(e.texto),
        bloqueTexto(
          pedidoSustentacionEvaluar({
            nivel: e.nivel,
            titulo: e.titulo,
            preguntas: e.preguntas,
            respuestas: e.respuestas,
          }),
        ),
      ],
      esquema: SustentacionEvaluacionSchema,
      esfuerzo: "medium",
      maxTokens: 6000,
      signal,
    });
    const porId = new Map(r.preguntas.map((p) => [p.id, p]));
    const preguntas = e.preguntas.map((p) => {
      const c = porId.get(p.id);
      const vacia = !(e.respuestas[p.id] ?? "").trim();
      return {
        id: p.id,
        veredicto: vacia ? ("falta" as const) : (c?.veredicto ?? "a_medias"),
        comentario: c?.comentario ?? (vacia ? "No respondiste esta pregunta." : ""),
      };
    });
    const nota20 = Math.round(Math.min(Math.max(r.nota20, 0), 20) * 10) / 10;
    return { ...r, nota20, preguntas };
  });
}
