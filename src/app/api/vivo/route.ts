import { z } from "zod";
import { leer, TextoClase } from "@/lib/servidor/entrada";
import { ErrorAgente } from "@/lib/servidor/claude";
import { instruccionDocenteEnVivo } from "@/lib/servidor/prompts";

/*
 * Sustentación EN VIVO, voz a voz, con la docente (Prof. Lucía Paredes) por Gemini Live.
 * El servidor pide a Google un token efímero de UN solo uso, con toda la configuración fijada
 * (modelo, voz, instrucción, transcripciones, silencio de 1,5 s); el navegador se conecta directo
 * con ese token. La llave GEMINI_API_KEY nunca sale del servidor.
 */

export const maxDuration = 30;

const MODELO_LIVE = process.env.REPAZO_LIVE_MODELO?.trim() || "gemini-3.8-live";
const VOZ = "Sulafat"; // voz de mujer (la de la Prof. Lucía Paredes)
const MINUTOS = 20; // lo que puede durar la llamada
const API = "https://generativelanguage.googleapis.com/v1alpha/auth_tokens";
const WS =
  "wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1alpha.GenerativeService.BidiGenerateContentConstrained";

const Corto = (n: number) => z.string().max(n);
const Entrada = z.object({
  nivel: z.enum(["basico", "intermedio", "avanzado"]),
  titulo: Corto(200),
  curso: Corto(120),
  texto: TextoClase,
  diapositivas: z.array(Corto(300)).min(1).max(40),
  preguntas: z
    .array(
      z.object({
        id: Corto(20),
        pregunta: Corto(1200),
        que_espera: Corto(1200),
        diapositiva: z.number().int().min(0).max(40),
      }),
    )
    .min(1)
    .max(8),
});

/* Freno por IP: cada sesión en vivo cuesta. */
const VENTANA_MS = 60 * 60 * 1000;
const POR_HORA = Number(process.env.REPAZO_VIVO_POR_HORA || 6);
const sesiones = new Map<string, { desde: number; n: number }>();

function ipDe(request: Request): string {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) return reenviada.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

function cabe(request: Request): boolean {
  const ahora = Date.now();
  const ip = ipDe(request);
  let r = sesiones.get(ip);
  if (!r || ahora - r.desde > VENTANA_MS) r = { desde: ahora, n: 0 };
  if (r.n >= POR_HORA) {
    sesiones.set(ip, r);
    return false;
  }
  r.n++;
  sesiones.set(ip, r);
  if (sesiones.size > 5000) sesiones.clear();
  return true;
}

function mismoOrigen(request: Request): boolean {
  const origen = request.headers.get("origin");
  if (!origen) return true;
  try {
    return new URL(origen).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!mismoOrigen(request)) return Response.json({ error: "No permitido." }, { status: 403 });
  const llave = process.env.GEMINI_API_KEY?.trim();
  if (!llave) return Response.json({ error: "La sustentación en vivo no está configurada." }, { status: 503 });

  let e: z.infer<typeof Entrada>;
  try {
    e = await leer(request, Entrada);
  } catch (err) {
    const msg = err instanceof ErrorAgente ? err.message : "Faltan datos para empezar.";
    return Response.json({ error: msg }, { status: 400 });
  }
  if (!cabe(request)) {
    return Response.json({ error: "Ya hiciste varias sustentaciones en vivo esta hora. Prueba más tarde." }, { status: 429 });
  }

  const instruccion = instruccionDocenteEnVivo({
    nivel: e.nivel,
    titulo: e.titulo,
    curso: e.curso,
    texto: e.texto,
    diapositivas: e.diapositivas,
    preguntas: e.preguntas,
  });
  const setup = {
    model: `models/${MODELO_LIVE}`,
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOZ } } },
    },
    systemInstruction: { parts: [{ text: instruccion }] },
    inputAudioTranscription: {},
    outputAudioTranscription: {},
    realtimeInputConfig: { automaticActivityDetection: { silenceDurationMs: 1500 } },
  };
  const ahora = Date.now();
  let respuesta: Response;
  try {
    respuesta = await fetch(API, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": llave },
      body: JSON.stringify({
        uses: 1,
        expireTime: new Date(ahora + (MINUTOS + 5) * 60_000).toISOString(),
        newSessionExpireTime: new Date(ahora + 2 * 60_000).toISOString(),
        bidiGenerateContentSetup: setup,
      }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch (err) {
    console.error("[repazo] vivo: no se pudo pedir el token:", err instanceof Error ? err.name : "error");
    return Response.json({ error: "No se pudo abrir la llamada en vivo." }, { status: 502 });
  }
  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => "");
    console.error("[repazo] vivo: Google respondió", respuesta.status, detalle.slice(0, 300));
    return Response.json({ error: "No se pudo abrir la llamada en vivo." }, { status: 502 });
  }
  const token = (await respuesta.json().catch(() => null)) as { name?: string } | null;
  if (!token?.name) return Response.json({ error: "No se pudo abrir la llamada en vivo." }, { status: 502 });

  return Response.json(
    {
      url: `${WS}?access_token=${encodeURIComponent(token.name)}`,
      setup,
      arranque: "(El estudiante ya está en la llamada y tiene sus diapositivas en pantalla. Salúdalo y haz la pregunta 1.)",
      minutos: MINUTOS,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
