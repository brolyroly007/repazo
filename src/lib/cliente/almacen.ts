"use client";

import { createStore, del, entries, get, set } from "idb-keyval";
import { useSyncExternalStore } from "react";
import type { ActividadAgente, Clase } from "../tipos";

/*
 * Las clases se guardan en el navegador del estudiante (IndexedDB): no hace falta
 * crear cuenta y nada queda en nuestro servidor.
 */

const bd = typeof window !== "undefined" ? createStore("repazo", "clases") : undefined;
const memoria = new Map<string, Clase>();
const oyentes = new Map<string, Set<() => void>>();
const oyentesLista = new Set<() => void>();
const pendientes = new Map<string, ReturnType<typeof setTimeout>>();
let versionLista = 0;

function avisar(id: string) {
  oyentes.get(id)?.forEach((f) => f());
  versionLista++;
  oyentesLista.forEach((f) => f());
}

function guardarLuego(id: string) {
  const previo = pendientes.get(id);
  if (previo) clearTimeout(previo);
  pendientes.set(
    id,
    setTimeout(() => {
      pendientes.delete(id);
      const c = memoria.get(id);
      if (c && bd) void set(id, c, bd);
    }, 250),
  );
}

export async function cargarClase(id: string): Promise<Clase | undefined> {
  if (memoria.has(id)) return memoria.get(id);
  if (!bd) return undefined;
  const c = await get<Clase>(id, bd);
  if (c) {
    memoria.set(id, c);
    avisar(id);
  }
  return c;
}

export function leerClase(id: string): Clase | undefined {
  return memoria.get(id);
}

export async function crearClase(c: Clase) {
  memoria.set(c.id, c);
  if (bd) await set(c.id, c, bd);
  avisar(c.id);
}

/** Aplica un cambio inmutable a la clase, lo muestra al instante y lo guarda. */
export function cambiarClase(id: string, cambio: (c: Clase) => Clase) {
  const actual = memoria.get(id);
  if (!actual) return;
  const nueva = { ...cambio(actual), actualizadaEn: new Date().toISOString() };
  memoria.set(id, nueva);
  avisar(id);
  guardarLuego(id);
}

export function anotar(id: string, a: Omit<ActividadAgente, "id" | "en">) {
  cambiarClase(id, (c) => ({
    ...c,
    actividad: [
      ...c.actividad.slice(-199),
      { ...a, id: crypto.randomUUID(), en: new Date().toISOString() },
    ],
  }));
}

export async function borrarClase(id: string) {
  memoria.delete(id);
  if (bd) await del(id, bd);
  avisar(id);
}

let todasCargadas = false;

export async function listarClases(): Promise<Clase[]> {
  if (bd && !todasCargadas) {
    const todas = await entries<string, Clase>(bd);
    for (const [id, c] of todas) if (!memoria.has(id)) memoria.set(id, c);
    todasCargadas = true;
  }
  return [...memoria.values()].sort((a, b) => b.creadaEn.localeCompare(a.creadaEn));
}

export function useClase(id: string): Clase | undefined {
  return useSyncExternalStore(
    (f) => {
      if (!oyentes.has(id)) oyentes.set(id, new Set());
      oyentes.get(id)!.add(f);
      return () => oyentes.get(id)?.delete(f);
    },
    () => memoria.get(id),
    () => undefined,
  );
}

/** Número que cambia cada vez que cambia alguna clase (para refrescar la lista). */
export function useVersionClases(): number {
  return useSyncExternalStore(
    (f) => {
      oyentesLista.add(f);
      return () => oyentesLista.delete(f);
    },
    () => versionLista,
    () => 0,
  );
}
