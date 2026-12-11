"use client";

import type { EventoAgente } from "../tipos";

export class ErrorDeAgente extends Error {}

/**
 * Llama a un agente del servidor y va recibiendo sus avisos en vivo (una línea JSON
 * por evento) hasta que llega el resultado.
 */
export async function llamarAgente<T>(
  ruta: string,
  cuerpo: unknown,
  alEvento: (e: EventoAgente) => void,
  signal?: AbortSignal,
): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(ruta, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(cuerpo),
      signal,
    });
  } catch {
    throw new ErrorDeAgente("No hay conexión con Repazo. Revisa tu internet y vuelve a intentarlo.");
  }

  if (!respuesta.ok || !respuesta.body) {
    let mensaje = "El servidor no respondió. Vuelve a intentarlo.";
    try {
      const datos = await respuesta.json();
      if (datos?.error) mensaje = datos.error;
    } catch {
      /* sin cuerpo */
    }
    throw new ErrorDeAgente(mensaje);
  }

  const lector = respuesta.body.getReader();
  const decodificador = new TextDecoder();
  let resto = "";
  let resultado: { ok: true; data: T } | null = null;

  const procesar = (linea: string) => {
    if (!linea.trim()) return;
    let e: EventoAgente;
    try {
      e = JSON.parse(linea);
    } catch {
      return;
    }
    if (e.t === "ping") return;
    if (e.t === "resultado") {
      resultado = { ok: true, data: e.data as T };
      return;
    }
    if (e.t === "error") throw new ErrorDeAgente(e.msg);
    alEvento(e);
  };

  for (;;) {
    const { value, done } = await lector.read();
    if (done) break;
    resto += decodificador.decode(value, { stream: true });
    const lineas = resto.split("\n");
    resto = lineas.pop() ?? "";
    for (const l of lineas) procesar(l);
  }
  procesar(resto);

  if (!resultado) {
    throw new ErrorDeAgente("Se cortó la conexión antes de terminar. Vuelve a intentarlo.");
  }
  return (resultado as { ok: true; data: T }).data;
}
