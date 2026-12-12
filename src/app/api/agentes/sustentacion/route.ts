import { z } from "zod";
import { respuestaEnVivo } from "@/lib/servidor/flujo";
import { leer, TextoClase } from "@/lib/servidor/entrada";
import { bloqueClase, bloqueTexto, ErrorAgente, pedirJSON } from "@/lib/servidor/claude";
import {
  pedidoSustentacionEvaluar,
  pedidoSustentacionPreguntas,
  pedidoSustentacionTurno,
  repreguntasMaximas,
  SISTEMA,
} from "@/lib/servidor/prompts";
import {
  SustentacionEvaluacionSchema,
  SustentacionPreguntasSchema,
  SustentacionTurnoSchema,
} from "@/lib/esquemas";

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
    /** Quién hace cada pregunta (los tres profesores por turnos). Sin esto, pregunta solo el del nivel. */
    turnos: z.array(Nivel).max(8).optional(),
    texto: TextoClase,
    titulo: Corto(200),
    curso: Corto(120),
    temas: z.array(TemaEntrada).min(1).max(12),
    diapositivas: z.array(DiapositivaEntrada).min(2).max(24),
  }),
  z.object({
    accion: z.literal("evaluar"),
    nivel: Nivel,
    panel: z.boolean().optional(),
    texto: TextoClase,
    titulo: Corto(200),
    preguntas: z.array(PreguntaOralEntrada).min(1).max(8),
    respuestas: z.record(Corto(20), Corto(6000)),
  }),
  z.object({
    accion: z.literal("turno"),
    nivel: Nivel,
    quien: Nivel,
    texto: TextoClase,
    titulo: Corto(200),
    pregunta: Corto(1200),
    que_espera: Corto(1200),
    intercambio: z
      .array(z.object({ de: z.enum(["profesor", "estudiante"]), texto: Corto(3000) }))
      .min(2)
      .max(10),
    repreguntas: z.number().int().min(0).max(4),
  }),
]);

/** Frases de la deliberación que delatarían el resultado antes de tiempo. */
const DELATA = /\d|\bnota\b|aprob|desaprob|sobre veinte|jalad|reprob/i;

/**
 * Profesores de la sustentación oral: arman las preguntas según el nivel, reaccionan a cada
 * respuesta en vivo (repreguntan o siguen) y al final deliberan y califican.
 */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const e = await leer(request, Entrada);

    if (e.accion === "turno") {
      const r = await pedirJSON({
        sistema: SISTEMA,
        contenido: [
          bloqueClase(e.texto),
          bloqueTexto(
            pedidoSustentacionTurno({
              nivel: e.nivel,
              quien: e.quien,
              titulo: e.titulo,
              pregunta: e.pregunta,
              que_espera: e.que_espera,
              intercambio: e.intercambio,
              repreguntas: e.repreguntas,
            }),
          ),
        ],
        esquema: SustentacionTurnoSchema,
        esfuerzo: "low",
        maxTokens: 2000,
        signal,
      });
      const dice = r.dice.trim();
      if (!dice) throw new ErrorAgente("El profesor se quedó sin palabras. Vuelve a intentarlo.");
      const puede = e.repreguntas < repreguntasMaximas(e.nivel);
      return { accion: puede ? r.accion : ("siguiente" as const), dice };
    }

    if (e.accion === "preguntas") {
      emitir({ t: "log", agente: "examinador", msg: "Preparando las preguntas de tu sustentación…" });
      const r = await pedirJSON({
        sistema: SISTEMA,
        contenido: [
          bloqueClase(e.texto),
          bloqueTexto(
            pedidoSustentacionPreguntas({
              nivel: e.nivel,
              turnos: e.turnos?.length ? e.turnos : [e.nivel],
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

    emitir({ t: "log", agente: "examinador", msg: "Los profesores están deliberando…" });
    const r = await pedirJSON({
      sistema: SISTEMA,
      contenido: [
        bloqueClase(e.texto),
        bloqueTexto(
          pedidoSustentacionEvaluar({
            nivel: e.nivel,
            panel: e.panel ?? false,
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
    const deliberacion = e.panel
      ? r.deliberacion.filter((f) => f.dice.trim() && !DELATA.test(f.dice)).slice(0, 6)
      : [];
    return { ...r, nota20, preguntas, deliberacion };
  });
}
