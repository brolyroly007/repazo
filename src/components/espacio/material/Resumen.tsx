"use client";

import type { ResumenYDiapositivas } from "@/lib/esquemas";
import { Marcador } from "../../marca";
import { Aparecer } from "../../movimiento";
import { Rotulo, Tarjeta, cx } from "../../ui";

/*
 * Resumen de una página (§9.2): una hoja para leer (Literata) y, al lado o debajo, los conceptos.
 * «Para recordar» se resalta con el marcador una sola vez, cuando se ve. Sin cursiva.
 */

export function Resumen({ m, className }: { m: ResumenYDiapositivas; className?: string }) {
  const r = m.resumen;
  return (
    <div className={cx("grid gap-5 2xl:grid-cols-[minmax(0,736px)_minmax(260px,300px)] 2xl:gap-6", className)}>
      <article aria-label="Resumen de una página" className="min-w-0 rounded-tarjeta bg-hoja p-6 shadow-hoja sm:p-10">
        <Rotulo color="var(--color-mostaza-oscuro)">Resumen de una página</Rotulo>
        <p className="lectura-grande mt-4 text-tinta">{r.idea_central}</p>

        <h3 className="titulo mt-9 text-tarjeta text-tinta">Puntos clave</h3>
        <ol className="mt-4 space-y-3.5">
          {r.puntos_clave.map((p, i) => (
            <li key={i} className="grid grid-cols-[40px_minmax(0,1fr)] items-baseline">
              <span aria-hidden className="cifra text-[15px] text-gris-2">
                {String(i + 1).padStart(2, "0")}.
              </span>
              <span className="lectura text-tinta">{p}</span>
            </li>
          ))}
        </ol>

        {r.para_recordar && (
          <Aparecer evento className="mt-10 border-t border-[rgb(30_26_22/0.12)] pt-8">
            <Rotulo color="var(--color-mostaza-oscuro)">Para recordar</Rotulo>
            <p className="mt-3 text-[20px] leading-[30px] font-semibold text-tinta sm:text-[22px] sm:leading-8">
              <Marcador retraso={450}>{r.para_recordar}</Marcador>
            </p>
          </Aparecer>
        )}
      </article>

      {r.conceptos.length > 0 && (
        <Tarjeta className="min-w-0 self-start p-6 2xl:sticky 2xl:top-[148px]">
          <h3 className="titulo text-tarjeta text-tinta">Conceptos</h3>
          <dl className="mt-4 grid gap-x-8 gap-y-4 md:grid-cols-2 2xl:grid-cols-1">
            {r.conceptos.map((c) => (
              <div key={c.termino} className="min-w-0">
                <dt className="text-[16px] leading-6 font-semibold text-tinta">{c.termino}</dt>
                <dd className="lectura mt-0.5 text-[16px] leading-[1.6] text-tinta-2">{c.definicion}</dd>
              </div>
            ))}
          </dl>
        </Tarjeta>
      )}
    </div>
  );
}
