import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/** Modelo de todos los agentes. Se cambia con la variable REPAZO_MODELO. */
export const MODELO = process.env.REPAZO_MODELO?.trim() || "claude-sonnet-5-5";

/**
 * Respaldo del lado del servidor: si el modelo declina una petición por política
 * (p. ej. una clase de microbiología que roza un clasificador), la API la reintenta
 * sola con el modelo de respaldo que corresponda.
 */
export const BETAS_RESPALDO: Anthropic.Beta.AnthropicBeta[] = ["server-side-fallback-2026-07-01"];

let instancia: Anthropic | null = null;

export function claude(): Anthropic {
  if (!instancia) {
    instancia = new Anthropic({ maxRetries: 2, timeout: 270_000 });
  }
  return instancia;
}

/** Error pensado para mostrarse tal cual al estudiante. */
export class ErrorAgente extends Error {}

export type Esfuerzo = "low" | "medium" | "high";

/** Bloque con el contenido de la clase. Se marca para caché: todos los agentes comparten este prefijo. */
export function bloqueClase(texto: string): Anthropic.Beta.BetaTextBlockParam {
  return {
    type: "text",
    text: `<clase>\n${texto}\n</clase>`,
    cache_control: { type: "ephemeral" },
  };
}

export function bloqueTexto(texto: string): Anthropic.Beta.BetaTextBlockParam {
  return { type: "text", text: texto };
}

/**
 * Pide a Claude una respuesta con forma fija (structured outputs) y la devuelve validada.
 * Usa streaming para no chocar con límites de tiempo y para informar el avance.
 */
export async function pedirJSON<S extends z.ZodType>(op: {
  sistema: string;
  contenido: Anthropic.Beta.BetaContentBlockParam[];
  esquema: S;
  esfuerzo?: Esfuerzo;
  maxTokens?: number;
  alEscribir?: (acumulado: string) => void;
  signal?: AbortSignal;
}): Promise<z.infer<S>> {
  const flujo = claude().beta.messages.stream(
    {
      model: MODELO,
      max_tokens: op.maxTokens ?? 32000,
      betas: BETAS_RESPALDO,
      fallbacks: "default",
      system: op.sistema,
      messages: [{ role: "user", content: op.contenido }],
      output_config: {
        effort: op.esfuerzo ?? "medium",
        format: betaZodOutputFormat(op.esquema),
      },
    },
    { signal: op.signal },
  );

  let acumulado = "";
  flujo.on("text", (delta) => {
    acumulado += delta;
    op.alEscribir?.(acumulado);
  });

  const final = await flujo.finalMessage();
  revisarFin(final.stop_reason);
  if (final.parsed_output == null) {
    throw new ErrorAgente("La respuesta del agente llegó incompleta. Vuelve a intentarlo.");
  }
  return final.parsed_output as z.infer<S>;
}

/** Igual que pedirJSON, pero para respuestas de texto libre (el Lector). */
export async function pedirTexto(op: {
  sistema: string;
  contenido: Anthropic.Beta.BetaContentBlockParam[];
  esfuerzo?: Esfuerzo;
  maxTokens?: number;
  alEscribir?: (acumulado: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const flujo = claude().beta.messages.stream(
    {
      model: MODELO,
      max_tokens: op.maxTokens ?? 32000,
      betas: BETAS_RESPALDO,
      fallbacks: "default",
      system: op.sistema,
      messages: [{ role: "user", content: op.contenido }],
      output_config: { effort: op.esfuerzo ?? "low" },
    },
    { signal: op.signal },
  );

  let acumulado = "";
  flujo.on("text", (delta) => {
    acumulado += delta;
    op.alEscribir?.(acumulado);
  });

  const final = await flujo.finalMessage();
  revisarFin(final.stop_reason);
  return final.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

export function revisarFin(motivo: string | null) {
  if (motivo === "refusal") {
    throw new ErrorAgente(
      "La IA no pudo trabajar con una parte de este material. Prueba quitando esa parte o con otra clase.",
    );
  }
  if (motivo === "max_tokens") {
    throw new ErrorAgente("El material es demasiado largo para hacerlo de una vez. Divide la clase en partes.");
  }
}

/** Traduce cualquier error a un mensaje claro para el estudiante (el detalle queda en el registro). */
export function mensajeDeError(err: unknown): string {
  if (err instanceof ErrorAgente) return err.message;
  if (err instanceof Anthropic.AuthenticationError || err instanceof Anthropic.PermissionDeniedError) {
    console.error("[repazo] credencial de Claude rechazada:", err.message);
    return "El servidor no tiene una llave válida de Claude. Hay que configurarla.";
  }
  if (err instanceof Anthropic.RateLimitError) {
    return "Hay mucha demanda en este momento. Vuelve a intentarlo en un minuto.";
  }
  if (err instanceof Anthropic.BadRequestError) {
    console.error("[repazo] petición rechazada:", err.message);
    return "La IA no aceptó este material. Revisa que el archivo no esté dañado y vuelve a intentarlo.";
  }
  if (err instanceof Anthropic.APIError) {
    console.error("[repazo] error de la API:", err.status, err.message);
    return "El servicio de IA tuvo un problema. Vuelve a intentarlo.";
  }
  if (err instanceof Error && err.name === "AbortError") {
    return "Se canceló el trabajo.";
  }
  console.error("[repazo] error inesperado:", err);
  return "Algo salió mal. Vuelve a intentarlo.";
}
