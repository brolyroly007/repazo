"use client";

import { useEffect, useRef, useState } from "react";
import { useMovimientoReducido, useVisto } from "@/components/movimiento";
import { Icono, cx } from "@/components/ui";
import { Antetitulo, CONTENEDOR, SERIFA } from "./piezas";

/*
 * Banda mostaza: «Preguntas como las de tu examen». A la derecha, una caja donde la pregunta
 * se escribe sola UNA vez, cuando la caja se ve. Con movimiento reducido aparece entera.
 */

const PREGUNTA = "Si sube el ingreso y el bien es normal, ¿qué pasa con el precio de equilibrio?";

export function BandaSimulacro() {
  const caja = useRef<HTMLDivElement>(null);
  const visto = useVisto(caja, { umbral: 0.6 });
  const reducido = useMovimientoReducido();
  const [letras, setLetras] = useState(0);

  useEffect(() => {
    if (!visto || reducido) return;
    const id = window.setInterval(() => {
      setLetras((n) => {
        if (n >= PREGUNTA.length) {
          window.clearInterval(id);
          return n;
        }
        return n + 1;
      });
    }, 38);
    return () => window.clearInterval(id);
  }, [visto, reducido]);

  const mostradas = reducido ? PREGUNTA.length : letras;
  const terminado = mostradas >= PREGUNTA.length;

  return (
    <section aria-label="Simulacro" className="overflow-x-clip bg-mostaza py-20 md:py-28">
      <div className={cx(CONTENEDOR, "grid items-center gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]")}>
        <div>
          <Antetitulo className="text-tinta">El Examinador</Antetitulo>
          <h2 className={cx(SERIFA, "mt-3 text-[52px] leading-[0.98] sm:text-[72px] xl:text-[88px]")}>
            Preguntas como las del examen
          </h2>
        </div>

        <div ref={caja} className="rounded-[18px] bg-white p-6 shadow-alta lg:-mr-[20vw] lg:rounded-r-none lg:p-7">
          <p aria-label={PREGUNTA} className="min-h-[96px] text-[20px] leading-[1.4] text-tinta sm:text-[24px]">
            <span aria-hidden>
              {PREGUNTA.slice(0, mostradas)}
              {!terminado && <span className="l-cursor ml-0.5 inline-block h-[0.95em] w-[2px] translate-y-[3px] bg-tinta" />}
            </span>
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-2 rounded-[8px] bg-papel-2 px-2.5 py-1.5 text-[12.5px] text-tinta-2">
              <span className="grid h-5 w-7 place-items-center rounded-[5px] bg-pizarra-suave text-[10.5px] font-semibold text-pizarra-oscuro">
                T6
              </span>
              Cambios en el equilibrio
            </span>
            <span
              className={cx(
                "inline-flex items-center gap-1.5 rounded-[8px] bg-papel-2 px-2.5 py-1.5 text-[12.5px] text-tinta-2 transition-opacity duration-500",
                terminado ? "opacity-100" : "opacity-0",
              )}
            >
              <Icono nombre="reloj" tamano={13} /> Pregunta 6 de 10
            </span>
          </div>
          <div className="mt-6 flex items-center gap-3 border-t border-[rgb(30_26_22/0.07)] pt-4 text-gris">
            <Icono nombre="chispa" tamano={16} />
            <span className="text-[12.5px]">Hecha con lo que dijo tu profesor en clase</span>
          </div>
        </div>
      </div>
    </section>
  );
}
