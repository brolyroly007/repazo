import type { AgenteId, EventoAgente } from "../tipos";
import { mensajeDeError } from "./claude";
import { revisarLimite } from "./limite";

export type Emitir = (e: EventoAgente) => void;

/**
 * Responde con una línea JSON por evento mientras el agente trabaja
 * (avances, herramientas usadas, decisiones) y al final el resultado.
 */
export function respuestaEnVivo(
  request: Request,
  trabajo: (emitir: Emitir, signal: AbortSignal) => Promise<unknown>,
): Response {
  const bloqueo = revisarLimite(request);
  if (bloqueo) {
    return Response.json({ error: bloqueo }, { status: 429 });
  }

  const codificador = new TextEncoder();
  const cancelar = new AbortController();
  request.signal?.addEventListener("abort", () => cancelar.abort());

  const cuerpo = new ReadableStream<Uint8Array>({
    async start(controller) {
      let cerrado = false;
      const emitir: Emitir = (e) => {
        if (cerrado) return;
        try {
          controller.enqueue(codificador.encode(JSON.stringify(e) + "\n"));
        } catch {
          cerrado = true;
        }
      };
      const latido = setInterval(() => emitir({ t: "ping" }), 8000);
      try {
        const data = await trabajo(emitir, cancelar.signal);
        emitir({ t: "resultado", data });
      } catch (err) {
        emitir({ t: "error", msg: mensajeDeError(err) });
      } finally {
        clearInterval(latido);
        cerrado = true;
        try {
          controller.close();
        } catch {
          /* ya cerrado */
        }
      }
    },
    cancel() {
      cancelar.abort();
    },
  });

  return new Response(cuerpo, {
    headers: {
      "Content-Type": "application/x-ndjson; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}

/**
 * Mira un JSON que se va escribiendo y avisa cada valor nuevo y completo de un campo
 * de texto (p. ej. cada "nombre" de tema apenas el agente lo termina de escribir).
 */
export function vigilarCampo(campo: string, alEncontrar: (valor: string) => void) {
  const patron = new RegExp(`"${campo}"\\s*:\\s*"((?:[^"\\\\]|\\\\.)*)"`, "g");
  let vistos = 0;
  return (acumulado: string) => {
    const hallados = [...acumulado.matchAll(patron)];
    for (let i = vistos; i < hallados.length; i++) {
      try {
        alEncontrar(JSON.parse(`"${hallados[i][1]}"`));
      } catch {
        alEncontrar(hallados[i][1]);
      }
    }
    vistos = hallados.length;
  };
}

/**
 * Informa el avance de un JSON que se va escribiendo: cuenta cuántas veces aparece
 * una clave (p. ej. "enunciado") y avisa cada vez que se completa un elemento nuevo.
 */
export function contadorDeAvance(
  emitir: Emitir,
  agente: AgenteId,
  clave: string,
  total: number,
  plantilla: (n: number, total: number) => string,
) {
  let ultimo = 0;
  const patron = new RegExp(`"${clave}"\\s*:`, "g");
  return (acumulado: string) => {
    const n = (acumulado.match(patron) ?? []).length;
    if (n > ultimo) {
      ultimo = n;
      emitir({
        t: "progreso",
        agente,
        msg: plantilla(Math.min(n, total), total),
        valor: total > 0 ? Math.min(n / total, 1) : undefined,
      });
    }
  };
}
