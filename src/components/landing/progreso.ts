"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/*
 * Animaciones atadas al desplazamiento de la landing.
 *
 * Un solo oyente de `scroll` (pasivo) para toda la página: en cada cuadro calcula el avance
 * de cada bloque registrado y lo escribe como variable CSS `--p` (0 → 1) en el propio
 * elemento. El CSS hace el resto (transform/opacity), así React no se vuelve a pintar.
 *
 * Modos:
 *  - "pasa": 0 cuando el borde de arriba asoma por abajo, 1 cuando el de abajo sale por arriba.
 *  - "fija": para bloques altos con algo `sticky` dentro: 0 cuando su borde de arriba toca el
 *    de la pantalla, 1 cuando su borde de abajo toca el de abajo.
 *  - "entra": 0 cuando asoma por abajo, 1 cuando su borde de arriba llega a la mitad.
 *  - "lee": 0 cuando su borde de arriba cruza el 60 % de la pantalla, 1 cuando lo cruza el de abajo.
 */

export type ModoProgreso = "pasa" | "fija" | "entra" | "lee";

type Registro = { el: HTMLElement; modo: ModoProgreso; aviso?: (p: number) => void };

const registros = new Set<Registro>();
let pedido = 0;

function limitar(n: number): number {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

export function calcular(el: HTMLElement, modo: ModoProgreso): number {
  const r = el.getBoundingClientRect();
  const alto = window.innerHeight;
  if (modo === "fija") {
    const recorrido = r.height - alto;
    return recorrido <= 0 ? (r.top <= 0 ? 1 : 0) : limitar(-r.top / recorrido);
  }
  if (modo === "entra") return limitar((alto - r.top) / (alto * 0.5));
  if (modo === "lee") return limitar((alto * 0.6 - r.top) / r.height);
  return limitar((alto - r.top) / (r.height + alto));
}

function cuadro() {
  pedido = 0;
  for (const reg of registros) {
    const p = calcular(reg.el, reg.modo);
    reg.el.style.setProperty("--p", p.toFixed(4));
    reg.aviso?.(p);
  }
}

function pedir() {
  if (!pedido) pedido = requestAnimationFrame(cuadro);
}

function registrar(reg: Registro): () => void {
  registros.add(reg);
  if (registros.size === 1) {
    window.addEventListener("scroll", pedir, { passive: true });
    window.addEventListener("resize", pedir);
  }
  pedir();
  return () => {
    registros.delete(reg);
    if (registros.size === 0) {
      window.removeEventListener("scroll", pedir);
      window.removeEventListener("resize", pedir);
    }
  };
}

/** Escribe `--p` en el elemento mientras se baja por la página. */
export function useProgreso<T extends HTMLElement>(ref: RefObject<T | null>, modo: ModoProgreso = "pasa"): void {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return registrar({ el, modo });
  }, [ref, modo]);
}

/**
 * Como useProgreso, y además devuelve una «etapa» (entero) que solo cambia al cruzar
 * alguno de los cortes: React se vuelve a pintar unas pocas veces, no en cada cuadro.
 */
export function useEtapa<T extends HTMLElement>(
  ref: RefObject<T | null>,
  cortes: readonly number[],
  modo: ModoProgreso = "fija",
): number {
  const [etapa, setEtapa] = useState(0);
  const cortesRef = useRef(cortes);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return registrar({
      el,
      modo,
      aviso: (p) => {
        let e = 0;
        for (const c of cortesRef.current) if (p >= c) e++;
        setEtapa((antes) => (antes === e ? antes : e));
      },
    });
  }, [ref, modo]);
  return etapa;
}

/** Avance (0 → 1) de varios bloques a la vez, redondeado para no pintar en cada cuadro. */
export function useAvances(refs: RefObject<HTMLElement | null>[], modo: ModoProgreso = "pasa"): number[] {
  const [avances, setAvances] = useState<number[]>(() => refs.map(() => 0));
  useEffect(() => {
    const quitar = refs.map((ref, i) => {
      const el = ref.current;
      if (!el) return () => {};
      return registrar({
        el,
        modo,
        aviso: (p) => {
          const r = Math.round(p * 50) / 50;
          setAvances((antes) => {
            if (antes[i] === r) return antes;
            const nuevo = antes.slice();
            nuevo[i] = r;
            return nuevo;
          });
        },
      });
    });
    return () => quitar.forEach((q) => q());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [modo]);
  return avances;
}
