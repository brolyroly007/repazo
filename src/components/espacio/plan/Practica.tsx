"use client";

import { useId, useState } from "react";
import type { Pregunta } from "@/lib/esquemas";
import { RetratoAgente } from "../../RetratoAgente";
import { Boton, Cifra, Icono, Rotulo, cx, plural } from "../../ui";

/* Práctica del plan. Tarjeta propia con el aspecto de las preguntas del simulacro,
   sin importar nada de la evaluación. Se corrige al instante y no cuenta para la nota.
   La superficie pizarra-suave sobre la que van las tarjetas la pone PanelPlan. */

const LETRAS = ["A", "B", "C", "D", "E", "F"];

function CheckDibujado({ color, tamano = 14 }: { color: string; tamano?: number }) {
  return (
    <svg aria-hidden viewBox="0 0 16 16" width={tamano} height={tamano} className="shrink-0 overflow-visible">
      <path
        d="M3.4 8.6l2.9 2.9 6.3-6.7"
        fill="none"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        pathLength={1}
        strokeDasharray={1}
        className="animate-[trazo_420ms_var(--ease-trazo)_both]"
        style={{ stroke: color }}
      />
    </svg>
  );
}

function Opciones({
  p,
  elegida,
  onElegir,
  idEnunciado,
}: {
  p: Pregunta;
  elegida: number | undefined;
  onElegir: (j: number) => void;
  idEnunciado: string;
}) {
  const respondida = elegida !== undefined;
  const acerto = elegida === p.correcta;
  return (
    <>
      <div role="group" aria-labelledby={idEnunciado} className="mt-5 space-y-2.5">
        {p.opciones.map((o, j) => {
          const esCorrecta = j === p.correcta;
          const esElegida = elegida === j;
          const verde = respondida && esCorrecta;
          const roja = respondida && esElegida && !esCorrecta;
          return (
            <button
              key={j}
              type="button"
              aria-disabled={respondida || undefined}
              onClick={() => {
                if (!respondida) onElegir(j);
              }}
              className={cx(
                "flex min-h-14 w-full items-start gap-3 rounded-caja px-4 py-3 text-left transition-[background-color,box-shadow] duration-200 ease-salida",
                !respondida && "bg-papel hover:bg-papel-2",
                verde && "bg-salvia-suave",
                roja && "bg-coral-suave",
                respondida && !verde && !roja && "cursor-default bg-papel",
              )}
            >
              <span
                aria-hidden
                className={cx(
                  "grid size-7 shrink-0 place-items-center rounded-full text-[14px] font-semibold transition-colors duration-200",
                  verde ? "bg-salvia-fuerte text-hoja" : roja ? "bg-coral-fuerte text-hoja" : "bg-papel-3 text-tinta",
                  (verde || roja) && "animate-pop [--retraso:0ms]",
                )}
              >
                {verde ? <CheckDibujado color="var(--color-hoja)" /> : LETRAS[j]}
              </span>
              <span
                className={cx(
                  "min-w-0 flex-1 pt-px text-[17px] leading-[26px]",
                  respondida && !verde && !roja ? "text-tinta-2" : "text-tinta",
                )}
              >
                <span className="sr-only">{LETRAS[j]}. </span>
                {o}
              </span>
              {verde && (
                <span className="mt-1 shrink-0 text-[14px] font-semibold leading-5 text-salvia-oscuro">
                  {esElegida ? "Correcto" : "Correcta"}
                </span>
              )}
              {roja && (
                <span className="mt-1 shrink-0 text-[14px] font-semibold leading-5 text-coral-oscuro">Tu respuesta</span>
              )}
            </button>
          );
        })}
      </div>
      <div aria-live="polite">
        {respondida && (
          <div className="mt-4 animate-aparecer rounded-caja bg-papel-2/70 p-4">
            <p
              className={cx(
                "text-[15px] font-semibold leading-[22px]",
                acerto ? "text-salvia-oscuro" : "text-coral-oscuro",
              )}
            >
              {acerto ? "Correcto." : `La correcta es la ${LETRAS[p.correcta] ?? "otra"}.`}
            </p>
            {p.explicacion && (
              <p className="mt-1 text-[15px] leading-[22px] text-tinta-2">
                <b className="font-semibold text-tinta">Por qué:</b> {p.explicacion}
              </p>
            )}
          </div>
        )}
      </div>
    </>
  );
}

function Desarrollo({ p, idEnunciado }: { p: Pregunta; idEnunciado: string }) {
  const idAyuda = useId();
  const [texto, setTexto] = useState("");
  const [ver, setVer] = useState(false);
  return (
    <div className="mt-5">
      <textarea
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
        aria-labelledby={idEnunciado}
        aria-describedby={idAyuda}
        placeholder="Respóndela con tus palabras…"
        className={cx(
          "lectura block min-h-40 w-full resize-y rounded-caja bg-papel p-4 text-[16px] leading-[1.6] text-tinta outline-none",
          "shadow-[inset_0_0_0_1px_rgb(30_26_22/0.16)] transition-[background-color,box-shadow] duration-200 placeholder:text-gris",
          "focus:bg-hoja focus:shadow-[inset_0_0_0_2px_var(--color-pizarra)]",
        )}
      />
      <p id={idAyuda} className="mt-2 text-meta text-gris">
        Escríbela primero y después compárala con la respuesta esperada. No cuenta para tu nota.
      </p>
      {!ver ? (
        <Boton variante="secundario" tamano="sm" className="mt-3" onClick={() => setVer(true)}>
          <Icono nombre="ojo" tamano={16} /> Ver la respuesta
        </Boton>
      ) : (
        <div aria-live="polite" className="mt-4 animate-aparecer space-y-3">
          <div className="rounded-caja bg-salvia-suave p-4">
            <Rotulo color="var(--color-salvia-oscuro)">Respuesta esperada</Rotulo>
            <p className="lectura mt-1.5 text-[16px] leading-[1.65] text-tinta">{p.respuesta_modelo}</p>
            {p.criterios.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {p.criterios.map((c, i) => (
                  <li key={i} className="flex items-start gap-2 text-[15px] leading-[22px] text-tinta">
                    <span className="mt-1">
                      <CheckDibujado color="var(--color-salvia-oscuro)" />
                    </span>
                    {c}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {p.explicacion && (
            <p className="text-[15px] leading-[22px] text-tinta-2">
              <b className="font-semibold text-tinta">Por qué:</b> {p.explicacion}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function TarjetaPractica({
  p,
  n,
  total,
  tema,
  elegida,
  onElegir,
}: {
  p: Pregunta;
  n: number;
  total: number;
  tema: string;
  elegida: number | undefined;
  onElegir: (j: number) => void;
}) {
  const idEnunciado = useId();
  return (
    <li className="scroll-mt-40 rounded-tarjeta bg-hoja p-6 shadow-flotante sm:p-8">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Rotulo color="var(--color-pizarra-oscuro)">
          Práctica {n} de {total}
        </Rotulo>
        <span className="inline-flex min-h-6 max-w-full items-center rounded-full bg-pizarra-suave px-2.5 text-[12px] font-semibold leading-4 text-pizarra-oscuro">
          <span className="truncate">{tema}</span>
        </span>
      </div>
      <p id={idEnunciado} className="mt-3 text-[18px] font-semibold leading-[1.55] text-tinta md:text-[19px]">
        {p.enunciado}
      </p>
      {p.tipo === "opcion_multiple" ? (
        <Opciones p={p} elegida={elegida} onElegir={onElegir} idEnunciado={idEnunciado} />
      ) : (
        <Desarrollo p={p} idEnunciado={idEnunciado} />
      )}
    </li>
  );
}

export function Practica({ preguntas, nombre }: { preguntas: Pregunta[]; nombre: (id: string) => string }) {
  const [elegidas, setElegidas] = useState<Record<string, number>>({});
  const multiples = preguntas.filter((p) => p.tipo === "opcion_multiple");
  const bien = multiples.filter((p) => elegidas[p.id] === p.correcta).length;
  const respondidas = multiples.filter((p) => elegidas[p.id] !== undefined).length;
  const abiertas = preguntas.length - multiples.length;
  const paraEscribir = abiertas ? plural(abiertas, "pregunta para escribir", "preguntas para escribir") : "";

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4 px-2 pb-5 pt-1 sm:px-3">
        {/* Antes de responder la primera no hay nota que mostrar («0 de 6» se leía como un cero):
            se cuenta cuántas preguntas hay. Desde la primera respuesta, las correctas. */}
        {multiples.length > 0 &&
          (respondidas === 0 ? (
            <Cifra
              valor={multiples.length}
              etiqueta={multiples.length === 1 ? "pregunta para marcar" : "preguntas para marcar"}
              punto="var(--color-salvia)"
              nota={paraEscribir ? `Y ${paraEscribir}` : undefined}
            />
          ) : (
            <Cifra
              valor={
                <span key={bien} className="inline-block animate-pop">
                  {bien}
                </span>
              }
              unidad={` de ${multiples.length}`}
              etiqueta="correctas"
              punto="var(--color-salvia)"
              nota={`${
                respondidas < multiples.length
                  ? `${multiples.length - respondidas} por responder`
                  : "Ya las respondiste todas"
              }${paraEscribir ? ` · ${paraEscribir}` : ""}`}
            />
          ))}
        <div className="flex max-w-[44ch] items-start gap-3">
          <RetratoAgente id="examinador" tamano={32} encuadre="cara" className="mt-0.5" />
          <p className="text-[14px] leading-5 text-tinta-2">
            Preguntas nuevas de tus temas flojos. Ves si acertaste al instante y no cuentan para tu nota.
          </p>
        </div>
      </div>
      <ol className="space-y-4">
        {preguntas.map((p, i) => (
          <TarjetaPractica
            key={p.id}
            p={p}
            n={i + 1}
            total={preguntas.length}
            tema={nombre(p.tema_id)}
            elegida={elegidas[p.id]}
            onElegir={(j) => setElegidas((x) => ({ ...x, [p.id]: j }))}
          />
        ))}
      </ol>
    </div>
  );
}
