import { z } from "zod";
import { AnalisisSchema, ExamenSchema, PreguntaSchema } from "../esquemas";
import type { Examen } from "../esquemas";
import type { Correccion, RespuestaPregunta } from "../tipos";

/* Lo que el navegador manda de vuelta a los agentes (se valida antes de usarlo). */

export const DominioSchema = z.object({
  tema_id: z.string().max(20),
  porcentaje: z.number().min(0).max(100),
  nivel: z.enum(["domina", "en_progreso", "flojo"]),
  diagnostico: z.string().max(2000),
});

export const RespuestasSchema = z.record(
  z.string().max(20),
  z.object({
    opcion: z.number().int().min(0).max(9).optional(),
    texto: z.string().max(6000).optional(),
  }),
);

export const CorreccionSchema = z.object({
  puntaje: z.number(),
  maximo: z.number(),
  nota20: z.number(),
  preguntas: z
    .array(
      z.object({
        id: z.string().max(20),
        tema_id: z.string().max(20),
        puntaje: z.number(),
        maximo: z.number(),
        veredicto: z.enum(["correcta", "parcial", "incorrecta", "sin_responder"]),
        comentario: z.string().max(3000),
      }),
    )
    .max(40),
  dominio: z.array(DominioSchema).max(12),
  resumen: z.string().max(3000),
});

export const IntentoEntrada = z.object({
  examen: ExamenSchema,
  respuestas: RespuestasSchema,
  correccion: CorreccionSchema,
});

export { AnalisisSchema, ExamenSchema, PreguntaSchema };

/** Lista legible de los errores de un intento, para que los agentes ataquen esas confusiones. */
export function erroresDeIntento(op: {
  examen: Examen;
  respuestas: Record<string, RespuestaPregunta>;
  correccion: Correccion;
  nombreTema: (id: string) => string;
}): string {
  const lineas: string[] = [];
  for (const c of op.correccion.preguntas) {
    if (c.veredicto === "correcta") continue;
    const p = op.examen.preguntas.find((x) => x.id === c.id);
    if (!p) continue;
    const r = op.respuestas[c.id];
    if (p.tipo === "opcion_multiple") {
      const elegida = r?.opcion != null ? p.opciones[r.opcion] : null;
      lineas.push(
        `- (${op.nombreTema(p.tema_id)}) «${p.enunciado}»: ${
          elegida ? `eligió «${elegida}»` : "no respondió"
        }; la correcta era «${p.opciones[p.correcta] ?? ""}». ${c.comentario}`,
      );
    } else {
      lineas.push(
        `- (${op.nombreTema(p.tema_id)}) «${p.enunciado}»: ${c.veredicto.replace("_", " ")} (${c.puntaje}/${c.maximo}). ${c.comentario}`,
      );
    }
  }
  return lineas.join("\n");
}
