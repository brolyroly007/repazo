"use client";

import type { NivelOral } from "@/lib/tipos";
import { callar, hablarSiguiendo } from "./voz";

/*
 * Voz natural de los profesores (Deepgram Aura-2 a través de /api/voz; la llave no sale del
 * servidor). Se reproduce con Web Audio: un solo AudioContext que se desbloquea con el primer
 * clic y sirve para todas las frases (así también suena en Safari después de esperar a la IA).
 * Si algo falla —sin voz configurada, sin red, audio bloqueado—, habla la voz del navegador.
 *
 * Regla de los avisos: una voz que se corta (con otra frase o con callarNatural) NO llama a su
 * alTerminar. Cada frase llama a alTerminar una sola vez, al acabar o al fallar del todo.
 */

type Opciones = {
  /** Letra del texto por la que va la voz (estimada por tiempo), para mover la boca. */
  alLimite?: (indice: number) => void;
  alTerminar?: () => void;
  /** 0 a 1 (por defecto 1). */
  volumen?: number;
  /** Por defecto 1. Con Web Audio cambia también el tono: usar entre 0,95 y 1,08. */
  velocidad?: number;
  /** «baja»: como si comentaran entre ellos (filtro de banda y menos volumen). */
  efecto?: "baja";
};

const MAX_GUARDADOS = 12;
const ESPERA_RED_MS = 12_000;

let contexto: AudioContext | null = null;
let generacion = 0;
let desactivada = false; // el servidor dijo que no hay voz natural: no volver a intentar
let enCurso: { parar: () => void } | null = null;
const guardados = new Map<string, Promise<ArrayBuffer | null>>();
let disponible: Promise<boolean> | null = null;

function soportaWebAudio(): boolean {
  return typeof window !== "undefined" && typeof window.AudioContext === "function";
}

function ctx(): AudioContext | null {
  if (!soportaWebAudio()) return null;
  if (!contexto || contexto.state === "closed") contexto = new AudioContext();
  return contexto;
}

/**
 * Llamar dentro de un clic (p. ej. «Empezar sustentación»): deja el audio listo para sonar
 * después, aunque pasen segundos esperando a la IA. En Chrome no hace falta; en Safari sí.
 */
export function desbloquearVoz(): void {
  const c = ctx();
  if (c && c.state === "suspended") void c.resume().catch(() => {});
}

/** ¿El servidor tiene voz natural? Se pregunta una sola vez por visita. */
export function vozNaturalDisponible(): Promise<boolean> {
  if (!soportaWebAudio()) return Promise.resolve(false);
  disponible ??= fetch("/api/estado")
    .then((r) => (r.ok ? r.json() : null))
    .then((d: { voz?: boolean } | null) => Boolean(d?.voz))
    .catch(() => false);
  return disponible;
}

const clave = (texto: string, quien: NivelOral) => `${quien}|${texto.trim()}`;

function pedirAudio(texto: string, quien: NivelOral): Promise<ArrayBuffer | null> {
  const k = clave(texto, quien);
  const ya = guardados.get(k);
  if (ya) {
    // lo vuelve a poner al final: es el más reciente
    guardados.delete(k);
    guardados.set(k, ya);
    return ya;
  }
  if (desactivada) return Promise.resolve(null);
  const promesa = fetch("/api/voz", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ texto: texto.trim().slice(0, 1200), quien }),
    signal: AbortSignal.timeout(ESPERA_RED_MS),
  })
    .then(async (r) => {
      if (r.status === 503) desactivada = true;
      if (!r.ok) return null;
      const datos = await r.arrayBuffer();
      return datos.byteLength > 0 ? datos : null;
    })
    .catch(() => null)
    .then((datos) => {
      if (!datos) guardados.delete(k); // un fallo no se guarda: la próxima vez se reintenta
      return datos;
    });
  guardados.set(k, promesa);
  while (guardados.size > MAX_GUARDADOS) {
    const masViejo = guardados.keys().next().value;
    if (masViejo === undefined) break;
    guardados.delete(masViejo);
  }
  return promesa;
}

/** Pide el audio por adelantado (p. ej. la siguiente pregunta) para que suene sin esperar. */
export function precargarNatural(texto: string, quien: NivelOral): void {
  if (!texto.trim() || !soportaWebAudio()) return;
  void pedirAudio(texto, quien);
}

/** Corta lo que esté sonando (sin avisar su final) y deja callada también la voz del navegador. */
export function callarNatural(): void {
  generacion++;
  enCurso?.parar();
  enCurso = null;
  callar();
}

/**
 * El profesor dice `texto` con su voz. Mientras el audio llega, `alLimite` recibe
 * `texto.length` (boca cerrada); al sonar, la letra estimada cada ~60 ms.
 */
export function hablarNatural(texto: string, quien: NivelOral, op: Opciones = {}): void {
  callarNatural();
  const mia = generacion;
  const vigente = () => mia === generacion;
  let terminado = false;
  const terminar = () => {
    if (terminado || !vigente()) return;
    terminado = true;
    enCurso = null;
    op.alTerminar?.();
  };
  const respaldo = () => {
    if (!vigente()) return;
    hablarSiguiendo(texto, {
      alLimite: (i) => {
        if (vigente()) op.alLimite?.(i);
      },
      alTerminar: terminar,
    });
  };

  op.alLimite?.(texto.length);
  const c = ctx();
  if (!c || !texto.trim()) {
    respaldo();
    return;
  }

  void (async () => {
    const datos = await pedirAudio(texto, quien);
    if (!vigente()) return;
    if (!datos) return respaldo();

    let buffer: AudioBuffer;
    try {
      // decodeAudioData se queda con el ArrayBuffer: se le pasa una copia para poder repetir
      buffer = await c.decodeAudioData(datos.slice(0));
    } catch {
      return respaldo();
    }
    if (!vigente()) return;

    const suena = () => (c.state as AudioContextState) === "running"; // cambia solo, tras await
    if (!suena()) {
      await Promise.race([c.resume().catch(() => {}), new Promise((r) => setTimeout(r, 400))]);
      if (!vigente()) return;
      if (!suena()) return respaldo(); // el navegador no deja sonar sin un clic
    }

    const fuente = c.createBufferSource();
    fuente.buffer = buffer;
    const velocidad = Math.min(Math.max(op.velocidad ?? 1, 0.8), 1.25);
    fuente.playbackRate.value = velocidad;

    const ganancia = c.createGain();
    let ultimo: AudioNode = fuente;
    if (op.efecto === "baja") {
      const graves = c.createBiquadFilter();
      graves.type = "highpass";
      graves.frequency.value = 170;
      const agudos = c.createBiquadFilter();
      agudos.type = "lowpass";
      agudos.frequency.value = 2500;
      ultimo.connect(graves);
      graves.connect(agudos);
      ultimo = agudos;
    }
    ganancia.gain.value = Math.min(Math.max(op.volumen ?? 1, 0), 1) * (op.efecto === "baja" ? 0.44 : 1);
    ultimo.connect(ganancia);
    ganancia.connect(c.destination);

    const duracion = buffer.duration / velocidad;
    const inicio = c.currentTime;
    const reloj = setInterval(() => {
      if (!vigente()) return;
      const avance = Math.min((c.currentTime - inicio) / duracion, 1);
      op.alLimite?.(Math.floor(avance * texto.length));
    }, 60);
    // por si el navegador no avisa el final (pestaña en segundo plano, etc.)
    const vigia = setTimeout(() => {
      limpiar();
      terminar();
    }, (duracion + 2) * 1000);

    const limpiar = () => {
      clearInterval(reloj);
      clearTimeout(vigia);
      fuente.onended = null;
      try {
        fuente.stop();
      } catch {
        /* ya había terminado */
      }
      fuente.disconnect();
      ganancia.disconnect();
    };

    enCurso = { parar: limpiar };
    fuente.onended = () => {
      limpiar();
      op.alLimite?.(texto.length);
      terminar();
    };
    try {
      fuente.start();
    } catch {
      limpiar();
      respaldo();
    }
  })();
}
