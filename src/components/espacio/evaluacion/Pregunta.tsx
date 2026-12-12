"use client";

import type { KeyboardEvent } from "react";
import type { Pregunta as TipoPregunta } from "@/lib/esquemas";
import type { RespuestaPregunta } from "@/lib/tipos";
import { RetratoAgente } from "../../RetratoAgente";
import { Boton, Chip, Icono, Rotulo, Tarjeta, cx, plural } from "../../ui";

/* Una pregunta mientras se rinde el examen: tarjeta blanca sobre la superficie pizarra. */

export const LETRAS = ["A", "B", "C", "D", "E", "F"];

/** Lo que necesita una pregunta en el modo oral (lo maneja RendirExamen: una voz a la vez). */
export interface ControlOral {
  hablando: boolean;
  escuchando: boolean;
  leida: boolean;
  parcial: string;
  aviso: string | null;
  puedeDictar: boolean;
  onEscuchar: () => void;
  onDetener: () => void;
  onDictar: () => void;
  onTerminarDictado: () => void;
}

/** «Escuchando» quieto: un punto coral fijo, sin latido (nada pulsa en Repazo). */
function Escuchando({ parcial, className }: { parcial: string; className?: string }) {
  return (
    <p aria-live="polite" className={cx("flex items-start gap-2 text-[14px] leading-5 text-tinta-2", className)}>
      <span aria-hidden className="mt-[6px] size-2 shrink-0 rounded-full bg-coral" />
      <span className="min-w-0">
        <b className="font-semibold text-tinta">Escuchando</b>
        {parcial ? <span className="text-gris"> · {parcial}</span> : null}
      </span>
    </p>
  );
}

function FranjaOral({ oral, opcionMultiple }: { oral: ControlOral; opcionMultiple: boolean }) {
  const estado = oral.hablando
    ? "El Examinador está leyendo esta pregunta."
    : oral.escuchando
      ? opcionMultiple
        ? "Di la letra de tu respuesta."
        : "Habla con calma. Lo que digas se escribe abajo."
      : opcionMultiple
        ? "Escucha la pregunta y di la letra de tu respuesta."
        : "Escucha la pregunta y responde hablando.";
  return (
    <div className="mt-4 rounded-caja bg-pizarra-suave px-3 py-2.5 sm:px-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2.5">
        <RetratoAgente id="examinador" tamano={36} />
        <p className="min-w-[180px] flex-1 text-[14px] leading-5 text-tinta-2">{estado}</p>
        <div className="flex w-full gap-2 sm:w-auto [&>button]:max-sm:flex-1">
          {oral.hablando ? (
            <Boton variante="secundario" tamano="sm" onClick={oral.onDetener}>
              <Icono nombre="pausa" tamano={16} /> Detener
            </Boton>
          ) : (
            <Boton variante="secundario" tamano="sm" onClick={oral.onEscuchar}>
              <Icono nombre="reproducir" tamano={16} />{" "}
              {oral.leida ? (
                <>
                  <span className="sm:hidden">Repetir</span>
                  <span className="max-sm:hidden">Escuchar de nuevo</span>
                </>
              ) : (
                "Escuchar"
              )}
            </Boton>
          )}
          {oral.puedeDictar &&
            (oral.escuchando ? (
              <Boton tamano="sm" onClick={oral.onTerminarDictado}>
                <Icono nombre="check" tamano={16} /> Listo
              </Boton>
            ) : (
              <Boton tamano="sm" onClick={oral.onDictar}>
                <Icono nombre="microfono" tamano={16} /> <span className="sm:hidden">Hablar</span>
                <span className="max-sm:hidden">Responder hablando</span>
              </Boton>
            ))}
        </div>
      </div>
      {opcionMultiple && oral.escuchando && <Escuchando parcial={oral.parcial} className="mt-2.5" />}
      {oral.aviso && (
        <p role="alert" className="mt-2 text-[14px] leading-5 font-semibold text-coral-oscuro">
          {oral.aviso}
        </p>
      )}
    </div>
  );
}

const TECLAS_SIGUIENTE = ["ArrowDown", "ArrowRight"];
const TECLAS_ANTERIOR = ["ArrowUp", "ArrowLeft"];

export function Pregunta({
  id,
  pregunta: p,
  numero,
  total,
  tema,
  respuesta,
  onResponder,
  oral,
}: {
  /** Id único (sale de useId): ancla para la barra de segmentos y base de los ids internos. */
  id: string;
  pregunta: TipoPregunta;
  numero: number;
  total: number;
  tema: string;
  respuesta?: RespuestaPregunta;
  onResponder: (r: RespuestaPregunta) => void;
  /** Solo con el modo oral encendido. */
  oral?: ControlOral;
}) {
  const idEnunciado = `${id}-enunciado`;
  const idAyuda = `${id}-ayuda`;
  const elegida = respuesta?.opcion;

  /** Radios con flechas: ↑ ← anterior, ↓ → siguiente, Inicio y Fin. Mueven el foco y eligen. */
  const mover = (e: KeyboardEvent<HTMLButtonElement>, j: number) => {
    const n = p.opciones.length;
    let k = -1;
    if (TECLAS_SIGUIENTE.includes(e.key)) k = (j + 1) % n;
    else if (TECLAS_ANTERIOR.includes(e.key)) k = (j - 1 + n) % n;
    else if (e.key === "Home") k = 0;
    else if (e.key === "End") k = n - 1;
    if (k < 0) return;
    e.preventDefault();
    const radios = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>(':scope > [role="radio"]');
    radios?.[k]?.focus();
    onResponder({ opcion: k });
  };

  return (
    <Tarjeta
      id={id}
      tabIndex={-1}
      role="group"
      aria-label={`Pregunta ${numero} de ${total}`}
      className="scroll-mt-44 p-6 sm:p-8 md:scroll-mt-48"
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Rotulo as="span" color="var(--color-pizarra-oscuro)">
          Pregunta {numero} de {total}
        </Rotulo>
        <Chip>{tema}</Chip>
        <span className="text-meta font-medium text-gris">{plural(p.puntos, "punto", "puntos")}</span>
      </div>

      {oral && <FranjaOral oral={oral} opcionMultiple={p.tipo === "opcion_multiple"} />}

      <p
        id={idEnunciado}
        className="mt-4 whitespace-pre-line text-[18px] leading-[1.55] font-semibold text-tinta md:text-[19px]"
      >
        {p.enunciado}
      </p>

      {p.tipo === "opcion_multiple" ? (
        <div role="radiogroup" aria-labelledby={idEnunciado} className="mt-5 grid gap-2.5">
          {p.opciones.map((o, j) => {
            const si = elegida === j;
            const enfocable = elegida === undefined || elegida < 0 || elegida >= p.opciones.length ? j === 0 : si;
            return (
              <button
                key={j}
                type="button"
                role="radio"
                aria-checked={si}
                tabIndex={enfocable ? 0 : -1}
                onClick={() => onResponder({ opcion: j })}
                onKeyDown={(e) => mover(e, j)}
                className={cx(
                  "flex min-h-14 w-full items-start gap-3 rounded-caja px-4 py-3 text-left text-[17px] leading-[26px] text-tinta",
                  "transition-[background-color,box-shadow] duration-200 ease-salida",
                  si
                    ? "bg-pizarra-suave shadow-[inset_0_0_0_2px_var(--color-pizarra)]"
                    : "bg-papel hover:bg-papel-2",
                )}
              >
                <span
                  key={si ? "elegida" : "libre"}
                  aria-hidden
                  className={cx(
                    "-mt-px grid size-7 shrink-0 place-items-center rounded-full text-[14px] font-semibold",
                    si ? "animate-pop bg-pizarra text-hoja" : "bg-papel-3 text-tinta-2",
                  )}
                  style={si ? { animationDuration: "300ms" } : undefined}
                >
                  {LETRAS[j] ?? j + 1}
                </span>
                <span className="min-w-0">{o}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-5">
          <textarea
            value={respuesta?.texto ?? ""}
            onChange={(e) => onResponder({ texto: e.target.value })}
            rows={6}
            aria-labelledby={idEnunciado}
            aria-describedby={idAyuda}
            placeholder="Escribe tu respuesta con tus palabras…"
            className={cx(
              "lectura block min-h-40 w-full resize-y rounded-caja bg-papel p-4 text-tinta outline-none",
              "shadow-[inset_0_0_0_1px_rgb(30_26_22/0.16)] placeholder:text-gris-2",
              "focus:bg-hoja focus:shadow-[inset_0_0_0_2px_var(--color-pizarra)]",
            )}
          />
          {oral?.escuchando && <Escuchando parcial={oral.parcial} className="mt-2.5" />}
          <p id={idAyuda} className="mt-2 text-meta text-gris">
            Se corrige por ideas, no palabra por palabra.{oral?.puedeDictar ? " Puedes corregir lo dictado antes de entregar." : ""}
          </p>
        </div>
      )}
    </Tarjeta>
  );
}
