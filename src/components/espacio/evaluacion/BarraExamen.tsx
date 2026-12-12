"use client";

import type { ReactNode } from "react";
import { Boton, cx } from "../../ui";

/*
 * Barra del modo examen (SPEC §9.3): pizarra-oscuro, pegada bajo la cabecera.
 * El reloj NO lleva aria-live (sería un anuncio por segundo): una región aparte avisa
 * solo a los 5 minutos y en el último minuto.
 */

export function reloj(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

export function BarraExamen({
  tipo,
  hechas,
  total,
  restanteMs,
  respondidas,
  onIrA,
  onEntregar,
  confirmacion,
}: {
  tipo: "simulacro" | "reevaluacion";
  hechas: number;
  total: number;
  restanteMs: number;
  /** Una entrada por pregunta, en orden: si ya tiene respuesta. */
  respondidas: boolean[];
  onIrA: (indice: number) => void;
  onEntregar: () => void;
  /** «Te faltan N preguntas. ¿Entregar igual?», cuando se pide desde la barra. */
  confirmacion?: ReactNode;
}) {
  const ultimoMinuto = restanteMs < 60_000;
  const aviso = restanteMs <= 60_000 ? "Queda 1 minuto." : restanteMs <= 5 * 60_000 ? "Quedan 5 minutos." : "";

  return (
    <div
      className={cx(
        "sobre-oscuro sticky top-14 z-30 -mx-3 bg-pizarra-oscuro px-5 pt-3 pb-2 text-hoja md:top-16",
        "shadow-[0_1px_0_rgb(255_255_255/0.06)_inset,0_14px_30px_-14px_rgb(20_30_42/0.55)] sm:mx-0 sm:rounded-tarjeta sm:px-6",
      )}
    >
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
        <div className="min-w-0">
          <p className="text-[12px] leading-4 font-bold tracking-[0.08em] text-[#a9b8c6] uppercase">
            {tipo === "simulacro" ? "Simulacro" : "Reevaluación"}
          </p>
          <p className="mt-0.5 text-[15px] leading-5 font-semibold">
            {hechas} de {total} <span className="max-sm:block">respondidas</span>
          </p>
        </div>

        <p
          className={cx(
            "cifra text-[40px] transition-colors duration-500",
            ultimoMinuto ? "text-coral-claro" : "text-hoja",
          )}
        >
          <span className="sr-only">Tiempo que queda: </span>
          {reloj(restanteMs)}
        </p>

        <div className="justify-self-end">
          <Boton variante="claro" tamano="md" onClick={onEntregar}>
            Entregar
          </Boton>
        </div>
      </div>

      <div role="group" aria-label="Ir a una pregunta" className="mt-2 grid grid-flow-col auto-cols-fr gap-1">
        {respondidas.map((r, i) => (
          <button
            key={i}
            type="button"
            aria-label={`Ir a la pregunta ${i + 1}${r ? ", ya respondida" : ""}`}
            title={`Pregunta ${i + 1}${r ? " · respondida" : ""}`}
            onClick={() => onIrA(i)}
            className="group grid h-6 items-center"
          >
            <span
              aria-hidden
              className={cx(
                "block h-1.5 rounded-full transition-colors duration-300",
                r ? "bg-pizarra-suave" : "bg-hoja/15 group-hover:bg-hoja/35",
              )}
            />
          </button>
        ))}
      </div>

      <p className="sr-only" aria-live="polite">
        {aviso}
      </p>

      {confirmacion}
    </div>
  );
}
