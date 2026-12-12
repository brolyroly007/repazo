import { z } from "zod";

/*
 * Voz natural de los profesores de la sustentación: convierte una frase en audio con
 * Deepgram Aura-2 (voces en español latinoamericano). La llave vive solo en el servidor;
 * el navegador recibe el MP3 y nada más. Si esto falla, el cliente usa la voz del navegador.
 */

export const maxDuration = 30;

/** Una voz fija por profesor: el cliente no puede pedir otro modelo. */
const VOCES = {
  basico: "aura-2-estrella-es", // Prof. Lucía Paredes · mexicana, cálida y natural
  intermedio: "aura-2-sirio-es", // Prof. Andrés Salazar · mexicano, sereno, barítono
  avanzado: "aura-2-valerio-es", // Prof. Ricardo Torres · mexicano, voz grave y firme
} as const;

const Entrada = z.object({
  texto: z.string().trim().min(1).max(1200),
  quien: z.enum(["basico", "intermedio", "avanzado"]),
});

/*
 * Freno propio (aparte del de los agentes, para no gastarles su cupo): caracteres por IP
 * y por hora. Aura-2 cobra por carácter; una sustentación completa usa unos 3 000–4 000.
 */
const VENTANA_MS = 60 * 60 * 1000;
const CARACTERES_POR_HORA = Number(process.env.REPAZO_VOZ_CARACTERES_POR_HORA || 30_000);
const gasto = new Map<string, { desde: number; caracteres: number }>();

function ipDe(request: Request): string {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) return reenviada.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

function cabe(request: Request, caracteres: number): boolean {
  const ahora = Date.now();
  const ip = ipDe(request);
  let r = gasto.get(ip);
  if (!r || ahora - r.desde > VENTANA_MS) r = { desde: ahora, caracteres: 0 };
  if (r.caracteres + caracteres > CARACTERES_POR_HORA) {
    gasto.set(ip, r);
    return false;
  }
  r.caracteres += caracteres;
  gasto.set(ip, r);
  if (gasto.size > 5000) gasto.clear();
  return true;
}

/** Solo desde las páginas de Repazo: otra web no puede gastar la voz con nuestra llave. */
function mismoOrigen(request: Request): boolean {
  const origen = request.headers.get("origin");
  if (!origen) return true; // los navegadores siempre lo mandan en un POST con fetch
  try {
    return new URL(origen).host === new URL(request.url).host;
  } catch {
    return false;
  }
}

export async function POST(request: Request) {
  if (!mismoOrigen(request)) {
    return Response.json({ error: "No permitido." }, { status: 403 });
  }

  const llave = process.env.DEEPGRAM_API_KEY;
  if (!llave) {
    return Response.json({ error: "La voz natural no está configurada." }, { status: 503 });
  }

  let crudo: unknown;
  try {
    crudo = await request.json();
  } catch {
    return Response.json({ error: "Petición inválida." }, { status: 400 });
  }
  const e = Entrada.safeParse(crudo);
  if (!e.success) {
    return Response.json({ error: "Petición inválida." }, { status: 400 });
  }
  const { texto, quien } = e.data;

  if (!cabe(request, texto.length)) {
    return Response.json({ error: "Llegaste al límite de voz por hora." }, { status: 429 });
  }

  const parametros = new URLSearchParams({ model: VOCES[quien], encoding: "mp3" });
  let respuesta: Response;
  try {
    respuesta = await fetch(`https://api.deepgram.com/v1/speak?${parametros}`, {
      method: "POST",
      headers: { Authorization: `Token ${llave}`, "Content-Type": "application/json" },
      body: JSON.stringify({ text: texto }),
      signal: AbortSignal.any([request.signal, AbortSignal.timeout(20_000)]),
    });
  } catch (err) {
    console.error("[repazo] voz: no se pudo llamar a Deepgram:", err instanceof Error ? err.name : "error");
    return Response.json({ error: "La voz no respondió." }, { status: 502 });
  }

  if (!respuesta.ok || !respuesta.body) {
    const detalle = await respuesta.text().catch(() => "");
    console.error("[repazo] voz: Deepgram respondió", respuesta.status, detalle.slice(0, 300));
    return Response.json({ error: "La voz no respondió." }, { status: 502 });
  }

  return new Response(respuesta.body, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Cache-Control": "no-store",
    },
  });
}
