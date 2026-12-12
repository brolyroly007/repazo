"use client";

/*
 * Voz del navegador para el modo oral del simulacro: el Examinador lee con speechSynthesis y
 * el estudiante dicta con SpeechRecognition. No pasa por nuestro servidor ni cuesta nada.
 */

interface ResultadoDictado {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}
interface EventoDictado {
  readonly resultIndex: number;
  readonly results: ArrayLike<ResultadoDictado>;
}
interface Reconocedor {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: EventoDictado) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type ConstructorReconocedor = new () => Reconocedor;

function constructorDictado(): ConstructorReconocedor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: ConstructorReconocedor; webkitSpeechRecognition?: ConstructorReconocedor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function lecturaDisponible(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
}

export function dictadoDisponible(): boolean {
  return constructorDictado() !== null;
}

/** La voz en español más cercana: Perú, luego Latinoamérica, luego cualquier español. */
function vozEspanol(): SpeechSynthesisVoice | null {
  const voces = window.speechSynthesis.getVoices();
  const de = (re: RegExp) => voces.find((v) => re.test(v.lang.replace("_", "-")));
  return de(/^es-PE/i) ?? de(/^es-(419|MX|US|CO|CL|AR)/i) ?? de(/^es/i) ?? null;
}

export function hablar(texto: string, alTerminar?: () => void): void {
  if (!lecturaDisponible()) return;
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  const voz = vozEspanol();
  if (voz) u.voice = voz;
  u.lang = voz?.lang ?? "es-PE";
  u.rate = 1;
  if (alTerminar) {
    u.onend = alTerminar;
    u.onerror = alTerminar;
  }
  s.speak(u);
}

/**
 * Como `hablar`, pero avisa en qué letra del texto va la voz (evento `boundary` de cada palabra),
 * para mover la boca del avatar. Algunas voces no mandan ese evento: entonces solo llega el final.
 */
export function hablarSiguiendo(
  texto: string,
  { alLimite, alTerminar }: { alLimite?: (indice: number) => void; alTerminar?: () => void },
): void {
  if (!lecturaDisponible()) {
    alTerminar?.();
    return;
  }
  const s = window.speechSynthesis;
  s.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  const voz = vozEspanol();
  if (voz) u.voice = voz;
  u.lang = voz?.lang ?? "es-PE";
  u.rate = 1;
  if (alLimite) u.onboundary = (e) => alLimite(e.charIndex);
  let hecho = false;
  const fin = () => {
    if (hecho) return;
    hecho = true;
    alTerminar?.();
  };
  u.onend = fin;
  u.onerror = fin;
  try {
    s.speak(u);
  } catch {
    fin(); // si el navegador no puede hablar, se sigue con el subtítulo
  }
}

export function callar(): void {
  if (lecturaDisponible()) window.speechSynthesis.cancel();
}

/** Algunas computadoras cargan las voces después: pedirlas temprano evita la primera lectura en inglés. */
export function prepararVoces(): void {
  if (lecturaDisponible()) window.speechSynthesis.getVoices();
}

/**
 * Empieza a dictar. `alParcial` recibe lo que se va oyendo (aún no seguro); `alFinal`, cada
 * trozo ya seguro. Devuelve una función para terminar.
 */
export function dictar({
  continuo,
  alParcial,
  alFinal,
  alTerminar,
  alError,
}: {
  continuo: boolean;
  alParcial: (texto: string) => void;
  alFinal: (texto: string) => void;
  alTerminar: () => void;
  alError: (motivo: string) => void;
}): () => void {
  const C = constructorDictado();
  if (!C) {
    alError("Este navegador no permite dictar.");
    alTerminar();
    return () => {};
  }
  const r = new C();
  r.lang = "es-PE";
  r.continuous = continuo;
  r.interimResults = true;
  r.maxAlternatives = 1;
  r.onresult = (e) => {
    let parcial = "";
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const res = e.results[i];
      const t = res[0].transcript;
      if (res.isFinal) alFinal(t.trim());
      else parcial += t;
    }
    alParcial(parcial.trim());
  };
  r.onerror = (e) => {
    if (e.error === "no-speech" || e.error === "aborted") return;
    alError(
      e.error === "not-allowed" || e.error === "service-not-allowed"
        ? "Repazo no tiene permiso para usar tu micrófono. Actívalo en el candado de la barra de direcciones."
        : "No se pudo escuchar. Prueba otra vez.",
    );
  };
  r.onend = () => alTerminar();
  try {
    r.start();
  } catch {
    alError("No se pudo encender el micrófono.");
    alTerminar();
  }
  return () => {
    try {
      r.stop();
    } catch {
      /* ya estaba detenido */
    }
  };
}

/* ---------- Entender qué opción dijo ---------- */

const ORDINALES: [RegExp, number][] = [
  [/\b(primer[ao]?|uno|una)\b/, 0],
  [/\b(segund[ao]|dos)\b/, 1],
  [/\b(tercer[ao]?|tres)\b/, 2],
  [/\b(cuart[ao]|cuatro)\b/, 3],
  [/\b(quint[ao]|cinco)\b/, 4],
];

const LETRA: Record<string, number> = { a: 0, ah: 0, b: 1, be: 1, ve: 1, c: 2, ce: 2, se: 2, d: 3, de: 3, e: 4 };

function normalizar(t: string): string {
  return t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9ñ\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Qué opción eligió con la voz («la B», «opción c», «la tercera», «4»…). null si no se entiende. */
export function opcionDicha(texto: string, total: number): number | null {
  const t = normalizar(texto);
  if (!t) return null;
  const valida = (i: number) => (i >= 0 && i < total ? i : null);

  // «opción b», «letra c», «alternativa d» en cualquier parte; «la a», «es la b» solo al final
  // (así «la de precio» o «se desplaza» no cuentan como una letra).
  const conPrefijo =
    t.match(/\b(?:opcion|letra|alternativa)\s+([a-e]|ah|be|ve|ce|se|de)\b/) ??
    t.match(/\bla\s+([a-e]|ah|be|ve|ce|se|de)$/);
  if (conPrefijo) return valida(LETRA[conPrefijo[1]]);

  // Solo la letra («B», «be», «D.»): con más palabras, «se» o «de» serían parte de una frase.
  if (t in LETRA) return valida(LETRA[t]);

  const numero = t.match(/\b([1-5])\b/);
  if (numero) return valida(+numero[1] - 1);

  for (const [re, i] of ORDINALES) if (re.test(t)) return valida(i);
  return null;
}
