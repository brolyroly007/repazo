import { z } from "zod";
import { contadorDeAvance, respuestaEnVivo } from "@/lib/servidor/flujo";
import { leer, TextoClase } from "@/lib/servidor/entrada";
import { bloqueClase, bloqueTexto, ErrorAgente, pedirJSON } from "@/lib/servidor/claude";
import { pedidoPreguntasNuevas, pedidoSimulacro, SISTEMA } from "@/lib/servidor/prompts";
import { ExamenSchema, PracticaSchema, type Pregunta, type Tema } from "@/lib/esquemas";
import { AnalisisSchema, erroresDeIntento, IntentoEntrada, PreguntaSchema } from "@/lib/servidor/esquemasEntrada";

export const maxDuration = 300;

const Entrada = z.discriminatedUnion("encargo", [
  z.object({ encargo: z.literal("simulacro"), texto: TextoClase, analisis: AnalisisSchema }),
  z.object({
    encargo: z.enum(["practica", "reevaluacion"]),
    texto: TextoClase,
    analisis: AnalisisSchema,
    temaIds: z.array(z.string().max(20)).min(1).max(12),
    cantidad: z.number().int().min(2).max(12),
    vistas: z.array(PreguntaSchema).max(60),
    intento: IntentoEntrada,
  }),
]);

/** Deja solo preguntas bien formadas y con ids únicos. */
function limpiar(preguntas: Pregunta[], temas: Tema[], prefijo: string): Pregunta[] {
  const ids = new Set(temas.map((t) => t.id));
  const buenas = preguntas.filter((p) => {
    if (!p.enunciado.trim()) return false;
    if (p.tipo === "opcion_multiple") {
      return p.opciones.length >= 2 && p.correcta >= 0 && p.correcta < p.opciones.length;
    }
    return true;
  });
  return buenas.map((p, i) => ({
    ...p,
    id: `${prefijo}${i + 1}`,
    tema_id: ids.has(p.tema_id) ? p.tema_id : temas[0].id,
    opciones: p.tipo === "opcion_multiple" ? p.opciones : [],
    correcta: p.tipo === "opcion_multiple" ? p.correcta : -1,
    criterios: p.tipo === "desarrollo" ? p.criterios : [],
    puntos: p.tipo === "opcion_multiple" ? 1 : Math.min(Math.max(p.puntos, 2), 4),
  }));
}

function minutosPara(preguntas: Pregunta[]): number {
  const m = preguntas.reduce((s, p) => s + (p.tipo === "opcion_multiple" ? 1.5 : 4), 0);
  return Math.max(5, Math.round(m));
}

/** Examinador: el simulacro con tiempo, las preguntas de práctica y la reevaluación. */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const e = await leer(request, Entrada);
    const temas = e.analisis.temas;

    if (e.encargo === "simulacro") {
      const total = e.analisis.encargo_examinador.preguntas.reduce(
        (s, p) => s + p.opcion_multiple + p.desarrollo,
        0,
      );
      emitir({ t: "log", agente: "examinador", msg: `Armando un simulacro de ${total} preguntas…` });
      const avance = contadorDeAvance(emitir, "examinador", "enunciado", total, (n, t) =>
        `Pregunta ${n} de ${t}`,
      );
      const examen = await pedirJSON({
        sistema: SISTEMA,
        contenido: [bloqueClase(e.texto), bloqueTexto(pedidoSimulacro(e.analisis))],
        esquema: ExamenSchema,
        esfuerzo: "medium",
        alEscribir: avance,
        signal,
      });
      const preguntas = limpiar(examen.preguntas, temas, "p");
      if (preguntas.length < 3) throw new ErrorAgente("El simulacro salió incompleto. Vuelve a intentarlo.");
      const minutos = e.analisis.encargo_examinador.minutos || minutosPara(preguntas);
      emitir({
        t: "log",
        agente: "examinador",
        msg: `Simulacro listo: ${preguntas.length} preguntas, ${minutos} minutos.`,
      });
      return { ...examen, minutos, preguntas };
    }

    const nombreTema = (id: string) => temas.find((t) => t.id === id)?.nombre ?? id;
    const esPractica = e.encargo === "practica";
    emitir({
      t: "log",
      agente: "examinador",
      msg: esPractica
        ? `Creando ${e.cantidad} preguntas nuevas de práctica…`
        : `Creando una reevaluación de ${e.cantidad} preguntas que no hayas visto…`,
    });
    const avance = contadorDeAvance(emitir, "examinador", "enunciado", e.cantidad, (n, t) =>
      `Pregunta nueva ${n} de ${t}`,
    );
    const prefijo = esPractica ? "x" : "r";
    const resultado = await pedirJSON({
      sistema: SISTEMA,
      contenido: [
        bloqueClase(e.texto),
        bloqueTexto(
          pedidoPreguntasNuevas({
            temas,
            temaIds: e.temaIds,
            cantidad: e.cantidad,
            conDesarrollo: !esPractica && e.cantidad >= 5,
            vistas: e.vistas,
            errores: erroresDeIntento({ ...e.intento, nombreTema }),
            proposito: e.encargo,
            prefijo,
          }),
        ),
      ],
      esquema: PracticaSchema,
      esfuerzo: "medium",
      alEscribir: avance,
      signal,
    });
    const preguntas = limpiar(resultado.preguntas, temas, prefijo);
    if (!preguntas.length) throw new ErrorAgente("No salieron preguntas nuevas. Vuelve a intentarlo.");

    if (esPractica) return { preguntas };
    const nombres = e.temaIds.map(nombreTema).join(", ");
    return {
      titulo: `Reevaluación: ${nombres}`,
      minutos: minutosPara(preguntas),
      instrucciones: "Preguntas nuevas solo de los temas que repasaste. Responde sin mirar tus apuntes.",
      preguntas,
    };
  });
}
