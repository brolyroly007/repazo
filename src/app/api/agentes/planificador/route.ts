import { z } from "zod";
import type Anthropic from "@anthropic-ai/sdk";
import { betaZodTool } from "@anthropic-ai/sdk/helpers/beta/zod";
import { respuestaEnVivo } from "@/lib/servidor/flujo";
import { Fecha, FechaHora, leer, PreferenciasSchema, Zona } from "@/lib/servidor/entrada";
import { BETAS_RESPALDO, claude, ErrorAgente, MODELO, revisarFin } from "@/lib/servidor/claude";
import { pedidoPlanificador, SISTEMA } from "@/lib/servidor/prompts";
import { crearEvento, horasOcupadas } from "@/lib/servidor/calendario";
import { AnalisisSchema, DiagnosticoSchema } from "@/lib/esquemas";
import { ahoraEn, fechaHoraCorta, horaLegible, sumarDias, sumarMinutos } from "@/lib/fechas";
import type { Agenda, EventoAgenda } from "@/lib/tipos";

export const maxDuration = 300;

const Entrada = z.object({
  claseId: z.string().max(60),
  analisis: AnalisisSchema,
  diagnostico: DiagnosticoSchema,
  fechaExamen: Fecha,
  zona: Zona,
  preferencias: PreferenciasSchema,
  tokenGoogle: z.string().max(4096).optional(),
  soloRefuerzo: z.boolean().optional(),
});

const INICIO_FRANJA = { manana: "09:00", tarde: "15:00", noche: "19:30" } as const;

/** Planificador: mira la agenda del estudiante y reserva el repaso y la reevaluación. */
export async function POST(request: Request) {
  const origen = new URL(request.url).origin;
  return respuestaEnVivo(request, async (emitir, signal) => {
    const e = await leer(request, Entrada);
    const ahora = ahoraEn(e.zona);
    const limite = `${e.fechaExamen}T00:00`;
    const minimo = sumarMinutos(ahora, 60);
    let token = e.tokenGoogle;
    const eventos: EventoAgenda[] = [];
    const nombreTema = (id: string) => e.analisis.temas.find((t) => t.id === id)?.nombre ?? id;
    const enlaceClase = `${origen}/clase/${encodeURIComponent(e.claseId)}`;

    const validarHora = (inicio: string, duracion: number): string | null => {
      const fin = sumarMinutos(inicio, duracion);
      if (inicio < minimo) return `Esa hora ya pasó o está muy cerca. Elige después de ${minimo}.`;
      if (fin > limite && e.fechaExamen > ahora.slice(0, 10)) {
        return `Debe terminar antes del día del examen (${e.fechaExamen}).`;
      }
      const choca = eventos.find((x) => inicio < x.fin && fin > x.inicio);
      if (choca) return `Se cruza con «${choca.titulo}» (${choca.inicio}). Elige otra hora.`;
      return null;
    };

    const reservar = async (ev: Omit<EventoAgenda, "id" | "calendario" | "enlace">) => {
      let enlace: string | undefined;
      let calendario: EventoAgenda["calendario"] = "repazo";
      if (token) {
        try {
          const creado = await crearEvento(
            token,
            {
              titulo: ev.tipo === "sesion" ? `Repazo · ${ev.titulo}` : `Repazo · Reevaluación`,
              descripcion: [
                ev.tipo === "sesion" ? "Sesión de repaso preparada por Repazo." : "Mini examen para medir cuánto mejoraste.",
                `Temas: ${ev.tema_ids.map(nombreTema).join(", ")}`,
                ev.objetivo ? `Objetivo: ${ev.objetivo}` : "",
                `Ábrelo aquí: ${enlaceClase}`,
              ]
                .filter(Boolean)
                .join("\n"),
              inicio: ev.inicio,
              fin: ev.fin,
              zona: e.zona,
              color: ev.tipo === "sesion" ? "2" : "6",
            },
            signal,
          );
          enlace = creado.enlace;
          calendario = "google";
        } catch (err) {
          if (err instanceof ErrorAgente) {
            token = undefined; // se sigue sin Google; el plan igual queda en Repazo
            emitir({ t: "log", agente: "planificador", msg: err.message });
          } else {
            throw err;
          }
        }
      }
      const evento: EventoAgenda = { ...ev, id: `ev${eventos.length + 1}`, calendario, enlace };
      eventos.push(evento);
      emitir({
        t: "herramienta",
        agente: "planificador",
        herramienta: calendario === "google" ? "Google Calendar" : "Agenda de Repazo",
        msg: `${ev.tipo === "sesion" ? ev.titulo : "Reevaluación"} → ${fechaHoraCorta(ev.inicio)}`,
      });
      return evento;
    };

    const verAgenda = betaZodTool({
      name: "ver_agenda",
      description:
        "Devuelve los bloques ocupados del calendario del estudiante entre dos fechas (horas locales AAAA-MM-DDTHH:mm), más lo que ya agendaste en esta sesión.",
      inputSchema: z.object({ desde: FechaHora, hasta: FechaHora }),
      run: async ({ desde, hasta }) => {
        const propios = eventos.map((x) => ({ inicio: x.inicio, fin: x.fin, que: x.titulo }));
        if (!token) {
          emitir({ t: "log", agente: "planificador", msg: "Sin calendario conectado: uso tu franja preferida." });
          return JSON.stringify({ calendario_conectado: false, ocupado: propios });
        }
        emitir({
          t: "herramienta",
          agente: "planificador",
          herramienta: "Google Calendar",
          msg: "Revisando tus horas ocupadas hasta el examen",
        });
        try {
          const ocupado = await horasOcupadas(token, desde, hasta, e.zona, signal);
          return JSON.stringify({ calendario_conectado: true, ocupado: [...ocupado, ...propios] });
        } catch (err) {
          if (!(err instanceof ErrorAgente)) throw err;
          token = undefined;
          emitir({ t: "log", agente: "planificador", msg: err.message });
          return JSON.stringify({ calendario_conectado: false, ocupado: propios });
        }
      },
    });

    const agendarSesion = betaZodTool({
      name: "agendar_sesion",
      description:
        "Reserva una sesión de repaso en el calendario del estudiante. Llama una vez por sesión.",
      inputSchema: z.object({
        titulo: z.string().max(120),
        tema_ids: z.array(z.string().max(20)).min(1).max(8),
        inicio: FechaHora,
        duracion_min: z.number().int().min(10).max(90),
        objetivo: z.string().max(400),
      }),
      run: async (s) => {
        const problema = validarHora(s.inicio, s.duracion_min);
        if (problema) throw new Error(problema);
        const ev = await reservar({
          tipo: "sesion",
          titulo: s.titulo,
          tema_ids: s.tema_ids,
          inicio: s.inicio,
          fin: sumarMinutos(s.inicio, s.duracion_min),
          objetivo: s.objetivo,
        });
        return JSON.stringify({ ok: true, id: ev.id, calendario: ev.calendario });
      },
    });

    const agendarReevaluacion = betaZodTool({
      name: "agendar_reevaluacion",
      description:
        "Reserva la reevaluación (mini examen de 15 minutos) después de la última sesión y antes del examen. Llama una sola vez.",
      inputSchema: z.object({
        inicio: FechaHora,
        tema_ids: z.array(z.string().max(20)).min(1).max(8),
      }),
      run: async (r) => {
        if (eventos.some((x) => x.tipo === "reevaluacion")) throw new Error("La reevaluación ya está agendada.");
        const problema = validarHora(r.inicio, 15);
        if (problema) throw new Error(problema);
        const ev = await reservar({
          tipo: "reevaluacion",
          titulo: "Reevaluación",
          tema_ids: r.tema_ids,
          inicio: r.inicio,
          fin: sumarMinutos(r.inicio, 15),
        });
        return JSON.stringify({ ok: true, id: ev.id, calendario: ev.calendario });
      },
    });

    const sesiones = e.soloRefuerzo ? e.diagnostico.sesiones.slice(0, 1) : e.diagnostico.sesiones;
    emitir({
      t: "log",
      agente: "planificador",
      msg: token
        ? "Conectado a tu Google Calendar. Buscando huecos libres…"
        : "Buscando los mejores horarios en tu franja preferida…",
    });

    const corredor = claude().beta.messages.toolRunner({
      model: MODELO,
      max_tokens: 16000,
      max_iterations: 12,
      betas: BETAS_RESPALDO,
      fallbacks: "default",
      system: SISTEMA,
      output_config: { effort: "low" },
      tools: [verAgenda, agendarSesion, agendarReevaluacion],
      messages: [
        {
          role: "user",
          content: pedidoPlanificador({
            ahoraLocal: ahora,
            zona: e.zona,
            fechaExamen: e.fechaExamen,
            preferencias: e.preferencias,
            sesiones,
            fechaReevaluacion: e.diagnostico.reevaluacion.fecha,
            conGoogle: Boolean(token),
            temas: e.analisis.temas,
          }),
        },
      ],
    });

    let final: Anthropic.Beta.BetaMessage | null = null;
    for await (const mensaje of corredor) {
      final = mensaje;
      if (signal.aborted) break;
    }
    if (final) revisarFin(final.stop_reason);

    // Red de seguridad: si algo quedó sin agendar, se agenda en la franja preferida.
    const hechas = eventos.filter((x) => x.tipo === "sesion").length;
    for (const s of sesiones.slice(hechas)) {
      const hueco = buscarHueco(s.duracion_min);
      if (hueco) {
        await reservar({
          tipo: "sesion",
          titulo: s.titulo,
          tema_ids: s.tema_ids,
          inicio: hueco,
          fin: sumarMinutos(hueco, s.duracion_min),
          objetivo: s.objetivo,
        });
      }
    }
    if (!eventos.some((x) => x.tipo === "reevaluacion")) {
      const hueco = buscarHueco(15);
      if (hueco) {
        await reservar({
          tipo: "reevaluacion",
          titulo: "Reevaluación",
          tema_ids: [...new Set(sesiones.flatMap((s) => s.tema_ids))],
          inicio: hueco,
          fin: sumarMinutos(hueco, 15),
        });
      }
    }

    function buscarHueco(duracion: number): string | null {
      const ultimo = eventos.map((x) => x.fin).sort().at(-1) ?? ahora;
      let dia = ultimo.slice(0, 10);
      for (let i = 0; i < 30; i++) {
        const candidato = `${dia}T${INICIO_FRANJA[e.preferencias.franja]}`;
        if (!validarHora(candidato, duracion) && !eventos.some((x) => x.inicio.slice(0, 10) === dia)) {
          return candidato;
        }
        dia = sumarDias(dia, 1);
        if (dia >= e.fechaExamen) break;
      }
      const urgente = sumarMinutos(ahora, 90);
      return validarHora(urgente, duracion) ? null : urgente;
    }

    if (!eventos.length) {
      throw new ErrorAgente("No encontré horarios libres antes del examen. Cambia la fecha o tu franja.");
    }

    eventos.sort((a, b) => a.inicio.localeCompare(b.inicio));
    const resumenIA =
      final?.content
        .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
        .map((b) => b.text)
        .join(" ")
        .trim() ?? "";
    const sesionesHechas = eventos.filter((x) => x.tipo === "sesion");
    const reev = eventos.find((x) => x.tipo === "reevaluacion");
    const resumen =
      resumenIA ||
      `Agendé ${sesionesHechas.length} ${sesionesHechas.length === 1 ? "sesión" : "sesiones"} de repaso${
        reev ? ` y tu reevaluación el ${fechaHoraCorta(reev.inicio)}` : ""
      }.`;

    const agenda: Agenda = {
      eventos,
      resumen,
      zona: e.zona,
      conGoogle: eventos.some((x) => x.calendario === "google"),
    };
    emitir({
      t: "log",
      agente: "planificador",
      msg: `Listo: ${sesionesHechas.length} ${sesionesHechas.length === 1 ? "sesión" : "sesiones"}${
        reev ? ` y la reevaluación (${horaLegible(reev.inicio)})` : ""
      }.`,
    });
    return agenda;
  });
}
