import { z } from "zod";
import { respuestaEnVivo } from "@/lib/servidor/flujo";
import { leer, TextoClase } from "@/lib/servidor/entrada";
import { bloqueClase, bloqueTexto, pedirJSON } from "@/lib/servidor/claude";
import { pedidoCorreccion, SISTEMA } from "@/lib/servidor/prompts";
import { CorreccionIASchema } from "@/lib/esquemas";
import { AnalisisSchema, ExamenSchema, RespuestasSchema } from "@/lib/servidor/esquemasEntrada";
import type { Correccion, CorreccionPregunta, DominioTema } from "@/lib/tipos";

export const maxDuration = 300;

const Entrada = z.object({
  texto: TextoClase,
  analisis: AnalisisSchema,
  examen: ExamenSchema,
  respuestas: RespuestasSchema,
});

const LETRAS = ["A", "B", "C", "D", "E", "F"];

function nivelDe(porcentaje: number): DominioTema["nivel"] {
  if (porcentaje >= 80) return "domina";
  if (porcentaje >= 60) return "en_progreso";
  return "flojo";
}

/** Corrector: califica, explica cada error y calcula cuánto domina cada tema. */
export async function POST(request: Request) {
  return respuestaEnVivo(request, async (emitir, signal) => {
    const { texto, analisis, examen, respuestas } = await leer(request, Entrada);
    const nombreTema = (id: string) => analisis.temas.find((t) => t.id === id)?.nombre ?? id;

    // 1. La opción múltiple se califica sola, sin IA: es exacta e inmediata.
    const base: CorreccionPregunta[] = examen.preguntas.map((p) => {
      const r = respuestas[p.id];
      if (p.tipo === "opcion_multiple") {
        const respondio = r?.opcion != null;
        const acierto = respondio && r.opcion === p.correcta;
        return {
          id: p.id,
          tema_id: p.tema_id,
          puntaje: acierto ? p.puntos : 0,
          maximo: p.puntos,
          veredicto: !respondio ? "sin_responder" : acierto ? "correcta" : "incorrecta",
          comentario: "",
        };
      }
      const respondio = Boolean(r?.texto?.trim());
      return {
        id: p.id,
        tema_id: p.tema_id,
        puntaje: 0,
        maximo: p.puntos,
        veredicto: respondio ? "parcial" : "sin_responder",
        comentario: "",
      };
    });

    const aciertos = base.filter((c) => c.veredicto === "correcta").length;
    const multiples = examen.preguntas.filter((p) => p.tipo === "opcion_multiple").length;
    emitir({
      t: "log",
      agente: "corrector",
      msg: `Opción múltiple: ${aciertos} de ${multiples} correctas. Revisando tus respuestas de desarrollo…`,
    });

    // 2. La IA califica el desarrollo y explica cada error.
    const detalle = examen.preguntas
      .map((p) => {
        const r = respuestas[p.id];
        const c = base.find((x) => x.id === p.id)!;
        const cabecera = `[${p.id}] Tema: ${nombreTema(p.tema_id)} (${p.tema_id}) · ${
          p.tipo === "opcion_multiple" ? "Opción múltiple" : "Desarrollo"
        } · ${p.puntos} punto${p.puntos === 1 ? "" : "s"}`;
        if (p.tipo === "opcion_multiple") {
          const opciones = p.opciones.map((o, i) => `${LETRAS[i]}) ${o}`).join("\n");
          const respondio =
            r?.opcion != null ? `${LETRAS[r.opcion]}) ${p.opciones[r.opcion] ?? ""}` : "(sin responder)";
          return `${cabecera} · Calificada: ${c.veredicto.toUpperCase()} (${c.puntaje}/${c.maximo})
Enunciado: ${p.enunciado}
Opciones:
${opciones}
Correcta: ${LETRAS[p.correcta]}) ${p.opciones[p.correcta]}
Respondió: ${respondio}`;
        }
        return `${cabecera}
Enunciado: ${p.enunciado}
Respuesta modelo: ${p.respuesta_modelo}
Criterios: ${p.criterios.map((x) => `\n- ${x}`).join("")}
Respondió: ${r?.texto?.trim() ? `«${r.texto.trim()}»` : "(sin responder)"}`;
      })
      .join("\n\n");

    const ia = await pedirJSON({
      sistema: SISTEMA,
      contenido: [bloqueClase(texto), bloqueTexto(pedidoCorreccion({ examen, respuestas: detalle }))],
      esquema: CorreccionIASchema,
      esfuerzo: "medium",
      maxTokens: 16000,
      signal,
    });

    // 3. Se combina: el puntaje de opción múltiple manda; el de desarrollo lo pone la IA.
    const preguntas: CorreccionPregunta[] = base.map((c) => {
      const p = examen.preguntas.find((x) => x.id === c.id)!;
      const deIA = ia.preguntas.find((x) => x.id === c.id);
      if (p.tipo === "opcion_multiple") {
        return { ...c, comentario: c.veredicto === "correcta" ? "" : (deIA?.comentario ?? "") };
      }
      if (c.veredicto === "sin_responder") {
        return { ...c, comentario: deIA?.comentario || "No respondiste esta pregunta." };
      }
      const puntaje = Math.min(Math.max(Math.round((deIA?.puntaje ?? 0) * 2) / 2, 0), c.maximo);
      const veredicto: CorreccionPregunta["veredicto"] =
        puntaje >= c.maximo ? "correcta" : puntaje <= 0 ? "incorrecta" : "parcial";
      return { ...c, puntaje, veredicto, comentario: deIA?.comentario ?? "" };
    });

    const puntaje = preguntas.reduce((s, c) => s + c.puntaje, 0);
    const maximo = preguntas.reduce((s, c) => s + c.maximo, 0);

    const dominio: DominioTema[] = analisis.temas
      .map((t) => {
        const deTema = preguntas.filter((c) => c.tema_id === t.id);
        if (!deTema.length) return null;
        const obtenido = deTema.reduce((s, c) => s + c.puntaje, 0);
        const posible = deTema.reduce((s, c) => s + c.maximo, 0);
        const porcentaje = Math.round((100 * obtenido) / Math.max(posible, 1));
        return {
          tema_id: t.id,
          porcentaje,
          nivel: nivelDe(porcentaje),
          diagnostico: ia.temas.find((x) => x.tema_id === t.id)?.diagnostico ?? "",
        };
      })
      .filter((d): d is DominioTema => d !== null);

    const correccion: Correccion = {
      puntaje,
      maximo,
      nota20: Math.round((20 * puntaje) / Math.max(maximo, 1)),
      preguntas,
      dominio,
      resumen: ia.resumen,
    };

    const flojos = dominio.filter((d) => d.nivel !== "domina").map((d) => nombreTema(d.tema_id));
    emitir({
      t: "log",
      agente: "corrector",
      msg: `Nota: ${correccion.nota20}/20. ${
        flojos.length ? `Por reforzar: ${flojos.join(", ")}.` : "Dominas todos los temas."
      }`,
    });
    return correccion;
  });
}
