import { ErrorAgente } from "./claude";

interface ParrafoDeepgram {
  start: number;
  sentences: { text: string }[];
}

function mmss(segundos: number): string {
  const total = Math.max(0, Math.floor(segundos));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const dos = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${dos(m)}:${dos(s)}` : `${m}:${dos(s)}`;
}

/**
 * Transcribe un audio o video que ya está en internet (Deepgram lo descarga solo,
 * así el archivo grande no pasa por nuestro servidor). Devuelve párrafos con su minuto.
 */
export async function transcribirURL(
  url: string,
  signal?: AbortSignal,
): Promise<{ texto: string; duracion: number }> {
  const llave = process.env.DEEPGRAM_API_KEY;
  if (!llave) {
    throw new ErrorAgente("Falta configurar la transcripción en el servidor (DEEPGRAM_API_KEY).");
  }

  const parametros = new URLSearchParams({
    model: process.env.DEEPGRAM_MODELO || "nova-3",
    language: process.env.DEEPGRAM_IDIOMA || "es",
    smart_format: "true",
    punctuate: "true",
    paragraphs: "true",
  });

  const respuesta = await fetch(`https://api.deepgram.com/v1/listen?${parametros}`, {
    method: "POST",
    headers: { Authorization: `Token ${llave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
    signal,
  });

  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => "");
    console.error("[repazo] Deepgram respondió", respuesta.status, detalle.slice(0, 500));
    if (respuesta.status === 401 || respuesta.status === 403) {
      throw new ErrorAgente("La llave de transcripción no es válida. Hay que revisarla.");
    }
    if (respuesta.status === 402) {
      throw new ErrorAgente("Se acabó el saldo de la transcripción.");
    }
    throw new ErrorAgente(
      "No se pudo transcribir el archivo. Revisa que tenga audio y que no esté dañado.",
    );
  }

  const datos = await respuesta.json();
  const alternativa = datos?.results?.channels?.[0]?.alternatives?.[0];
  const duracion: number = Number(datos?.metadata?.duration ?? 0);
  const parrafos: ParrafoDeepgram[] | undefined = alternativa?.paragraphs?.paragraphs;

  let texto = "";
  if (parrafos?.length) {
    texto = parrafos
      .map((p) => `[${mmss(p.start)}] ${p.sentences.map((s) => s.text).join(" ")}`)
      .join("\n\n");
  } else {
    texto = String(alternativa?.transcript ?? "");
  }

  if (!texto.trim()) {
    throw new ErrorAgente("No se escuchó voz en la grabación. Revisa que tenga sonido.");
  }
  return { texto, duracion };
}

export { mmss };
