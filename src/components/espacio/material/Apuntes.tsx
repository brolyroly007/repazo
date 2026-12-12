"use client";

import { useId, useState } from "react";
import type { Apuntes as ApuntesDatos } from "@/lib/esquemas";
import { Rotulo, cx } from "../../ui";

/*
 * Apuntes por tema (§9.2): un acordeón numerado sobre UNA sola hoja. Cada tema trae el minuto
 * de la grabación donde se explicó, el ejemplo (mostaza) y las confusiones típicas (coral).
 */

/** Signo +/− propio: dos barras; al abrir, la vertical se aplasta. */
function Signo({ abierto }: { abierto: boolean }) {
  return (
    <span aria-hidden className="relative grid size-5 place-items-center sm:size-6">
      <span className="absolute h-[1.5px] w-4 rounded-full bg-tinta" />
      <span
        className="absolute h-4 w-[1.5px] rounded-full bg-tinta transition-[scale] duration-[250ms] ease-salida"
        style={{ scale: abierto ? "1 0" : "1 1" }}
      />
    </span>
  );
}

function ChipMinuto({ minuto, className }: { minuto: string; className?: string }) {
  return (
    <span
      className={cx(
        "cifra h-6 shrink-0 items-center rounded-md bg-coral-suave px-2 text-[13px] whitespace-nowrap text-coral-oscuro",
        className,
      )}
    >
      Min {minuto}
    </span>
  );
}

export function Apuntes({ a, className }: { a: ApuntesDatos; className?: string }) {
  const id = useId();
  const [abierta, setAbierta] = useState(0);

  return (
    <div className={cx("rounded-tarjeta bg-hoja px-4 py-1 shadow-hoja sm:px-8 sm:py-2", className)}>
      {a.secciones.map((s, i) => {
        const abierto = abierta === i;
        const idCuerpo = `${id}-tema-${i}`;
        const parrafos = s.explicacion.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
        return (
          <section key={`${s.tema_id}-${i}`} className={cx(i > 0 && "border-t border-[rgb(30_26_22/0.16)]")}>
            <h3>
              <button
                type="button"
                onClick={() => setAbierta(abierto ? -1 : i)}
                aria-expanded={abierto}
                aria-controls={idCuerpo}
                className="group grid w-full grid-cols-[40px_minmax(0,1fr)_20px] items-baseline py-5 text-left sm:grid-cols-[72px_minmax(0,1fr)_auto_24px] sm:py-6"
              >
                <span
                  aria-hidden
                  className={cx(
                    "cifra text-[20px] transition-colors duration-200 sm:text-[22px]",
                    abierto ? "text-tinta" : "text-gris group-hover:text-tinta",
                  )}
                >
                  {String(i + 1).padStart(2, "0")}.
                </span>
                <span className="min-w-0 pr-3 sm:pr-0">
                  <span className="block text-[18px] leading-[26px] font-medium text-tinta sm:text-[20px] sm:leading-7">
                    {s.titulo}
                  </span>
                  {s.momento && <ChipMinuto minuto={s.momento} className="mt-2 inline-flex sm:hidden" />}
                </span>
                {s.momento ? <ChipMinuto minuto={s.momento} className="mx-4 hidden self-center sm:inline-flex" /> : <span className="hidden sm:block" />}
                {/* Bajo 640 el chip va debajo del título: el signo se alinea con la primera línea. */}
                <span className="mt-[3px] self-start justify-self-end sm:mt-0 sm:self-center">
                  <Signo abierto={abierto} />
                </span>
              </button>
            </h3>

            {/* El cuerpo siempre existe (para que aria-controls apunte a algo); cerrado, va oculto. */}
            <div id={idCuerpo} hidden={!abierto} className="animate-aparecer pb-8 pl-10 sm:pr-6 sm:pl-[72px]">
              <div className="lectura texto-clase text-tinta">
                {parrafos.map((p, j) => (
                  <p key={j}>{p}</p>
                ))}
              </div>

              {s.ideas_clave.length > 0 && (
                <>
                  <Rotulo className="mt-7" color="var(--color-mostaza-oscuro)">
                    Ideas clave
                  </Rotulo>
                  <ul className="mt-3 space-y-2">
                    {s.ideas_clave.map((x, j) => (
                      <li key={j} className="grid grid-cols-[24px_minmax(0,1fr)] items-start">
                        <span aria-hidden className="mt-[13px] block h-[2px] w-3 rounded-full bg-mostaza" />
                        <span className="lectura text-[17px] leading-[1.6] text-tinta">{x}</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}

              {s.ejemplo && (
                <div className="mt-7 rounded-caja bg-mostaza-suave p-5">
                  <Rotulo color="var(--color-mostaza-oscuro)">Ejemplo</Rotulo>
                  <p className="lectura mt-2 whitespace-pre-line text-tinta">{s.ejemplo}</p>
                </div>
              )}

              {s.errores_comunes.length > 0 && (
                <div className="mt-4 rounded-caja bg-coral-suave p-5">
                  <Rotulo color="var(--color-coral-oscuro)">Cuidado con</Rotulo>
                  <ul className="mt-2 space-y-1.5">
                    {s.errores_comunes.map((x, j) => (
                      <li key={j} className="grid grid-cols-[24px_minmax(0,1fr)] items-start text-[16px] leading-[26px] text-tinta">
                        <span aria-hidden className="mt-3 block h-[2px] w-3 rounded-full bg-coral" />
                        <span>{x}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
