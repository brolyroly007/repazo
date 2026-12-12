import type { CSSProperties } from "react";
import { Subrayado } from "@/components/marca";
import { Aparecer } from "@/components/movimiento";
import { Chip, Icono, Marco, Rotulo, Tarjeta, numeroEs } from "@/components/ui";
import { VideoUnaVez } from "./VideoUnaVez";
import { PRUEBA } from "./datos";

/*
 * Split «Tu repaso, en tu calendario» (#plan).
 * Desde 1024: arte a la izquierda y texto a la derecha. Más angosto: texto arriba y arte abajo.
 * Arte: el video «repaso» (se reproduce una vez), la tarjeta «Tu plan» con sus 3 sesiones
 * agendadas (un reloj que se dibuja, no un check: en la prueba las sesiones se agendaron y la
 * reevaluación se rindió antes) y la reevaluación 20/20 que se desapila desde detrás del plan.
 * Todo lo del arte es CONFIRMADO: días, hora, 30 min y 20/20. La tarjeta de la reevaluación
 * va sin fecha: se rindió antes del mar 15 agendado.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const SECCION = "px-5 pt-16 sm:px-8 sm:pt-[72px] md:pt-20 lg:px-10 lg:pt-[88px] xl:px-12 xl:pt-24 3xl:pt-28";

const r = (ms: number): ConVariables => ({ "--retraso": `${ms}ms` });

/** Reloj de 20 px cuyas agujas se dibujan una vez en rosa: la sesión está agendada a esa hora. */
function RelojDibujado({ retraso }: { retraso: number }) {
  return (
    <span className="grid size-[1.35em] shrink-0 place-items-center rounded-full bg-rosa-suave shadow-[inset_0_0_0_1.5px_var(--color-rosa)]">
      <svg viewBox="0 0 16 16" className="size-[0.85em]" aria-hidden>
        <path
          d="M8 3.6V8l3 2"
          fill="none"
          stroke="var(--color-rosa-oscuro)"
          strokeWidth={2.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          strokeDasharray={1}
          className="animate-[trazo_420ms_var(--ease-trazo)_var(--retraso,0ms)_both]"
          style={r(retraso)}
        />
      </svg>
    </span>
  );
}

/*
 * Composición del arte:
 * - Desde 640: piezas en posición absoluta sobre un marco 5:4, en cascada. El video arriba a
 *   la izquierda; «Tu plan» monta sobre su esquina inferior derecha; la reevaluación queda
 *   debajo, monta sobre el borde inferior del video y se mete detrás de la esquina del plan
 *   (de ahí sale cuando se desapila). La letra va en em y escala con el marco, así que las
 *   proporciones se mantienen de 640 a 1920.
 * - Bajo 640: en flujo (como el collage del hero), porque la letra ya no baja de 13 px y las
 *   tarjetas dejarían de escalar con el marco: video a todo el ancho, el plan montado sobre su
 *   borde inferior y la reevaluación montada sobre el plan.
 */
function ArtePlan() {
  const { sesiones, hora, minutosSesion, notaReevaluacion, estadoFinal, temasFlojos } = PRUEBA.confirmado;
  return (
    <Marco
      tono="var(--color-rosa-suave)"
      className="@container relative overflow-hidden px-3 pt-3 pb-6 sm:aspect-[5/4] sm:p-0"
    >
      <div
        className="flex flex-col sm:absolute sm:inset-0 sm:block"
        style={{ fontSize: "clamp(13px, calc(2.1cqw + 1.5px), 17px)" }}
      >
        {/* Video del repaso */}
        <div
          className="relative aspect-[16/10] w-full animate-revelar overflow-hidden rounded-[18px] shadow-libro sm:absolute sm:top-[6%] sm:left-[6%] sm:w-[80%] sm:rounded-tarjeta"
          style={r(0)}
        >
          <VideoUnaVez
            src="/video/repaso.mp4"
            poster="/video/repaso.webp"
            etiqueta="Estudiante repasando de noche"
            className="size-full"
          />
        </div>

        {/* Tu plan: las agujas de cada reloj se dibujan una tras otra */}
        <Tarjeta
          aria-hidden
          giro={1.5}
          className="relative z-[3] -mt-[2.6em] mr-[2%] ml-auto w-[86%] animate-revelar p-[1.1em] sm:absolute sm:top-[42%] sm:right-[4%] sm:m-0 sm:w-[54%]"
          style={r(200)}
        >
          <p className="text-[0.7em] leading-tight font-bold tracking-[0.08em] text-rosa-oscuro uppercase">
            Tu plan hasta el examen
          </p>
          <ul className="mt-[0.75em] space-y-[0.55em]">
            {sesiones.map((s, i) => (
              <li key={s.dia} className="flex items-center gap-[0.65em] text-[0.9em] leading-tight">
                <RelojDibujado retraso={600 + i * 250} />
                <span className="min-w-0 text-tinta-2">
                  <b className="font-semibold text-tinta">{s.dia}</b> · {hora.replaceAll(" ", "\u00a0")} · {minutosSesion}{"\u00a0"}min
                </span>
              </li>
            ))}
          </ul>
        </Tarjeta>

        {/* Reevaluación: se desapila desde detrás del plan */}
        <Tarjeta
          aria-hidden
          giro={-1.5}
          className="relative z-[2] -mt-[0.9em] ml-[1%] w-[84%] animate-desapilar p-[1.1em] sm:absolute sm:bottom-[11%] sm:left-[6%] sm:m-0 sm:w-[50%]"
          style={{ ...r(1400), "--desde-x": "44%", "--desde-y": "-38%" } as ConVariables}
        >
          <p className="text-[0.7em] leading-tight font-bold tracking-[0.08em] text-salvia-oscuro uppercase">
            Reevaluación
          </p>
          <div className="mt-[0.4em] flex flex-wrap items-center justify-between gap-x-[0.8em] gap-y-[0.45em]">
            <p className="flex items-baseline gap-[0.25em]">
              <span className="cifra text-[3em] text-tinta">{numeroEs(notaReevaluacion)}</span>
              <span className="text-[1em] font-medium text-gris">de 20</span>
            </p>
            <Chip fondo="var(--color-salvia-suave)" color="var(--color-salvia-oscuro)" className="text-[0.8em]!">
              {estadoFinal}
            </Chip>
          </div>
          <p className="mt-[0.55em] text-[0.85em] leading-snug text-tinta-2">
            Tus {temasFlojos} temas flojos: de 0{" "}% a 100{" "}%.
          </p>
        </Tarjeta>
      </div>
    </Marco>
  );
}

export function SplitPlan() {
  return (
    <Aparecer as="section" id="plan" aria-label="Tu repaso, en tu calendario" className={SECCION}>
      {/* Desde 1024, dos columnas iguales; desde 1280, en proporción 640 : 500 (bordes parejos con el resto) */}
      <div className="mx-auto grid max-w-contenido gap-10 sm:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 xl:grid-cols-[minmax(0,640fr)_minmax(0,500fr)] xl:gap-14 3xl:gap-[72px]">
        <div className="mx-auto w-full max-w-[680px] lg:mx-0 lg:max-w-none">
          <Rotulo color="var(--color-rosa-oscuro)">Plan y reevaluación</Rotulo>
          <h2 className="titulo mt-3 text-seccion">
            {/* «en tu calendario» va junto: así no queda «en» colgando al final de la línea */}
            Tu repaso, en{"\u00a0"}tu{"\u00a0"}<Subrayado color="#E0699A">calendario</Subrayado>
          </h2>
          <p className="mt-5 text-bajada text-tinta-2">
            El Planificador agenda sesiones cortas solo de lo que fallaste, en el horario que elijas. Días después, el
            Examinador te toma preguntas nuevas para ver si de verdad mejoraste. Si algo sigue flojo, el plan se
            ajusta.
          </p>
          <p className="mt-6 flex items-start gap-2.5 text-[16px] leading-6 text-gris">
            <Icono nombre="calendario" tamano={18} className="mt-[3px] text-rosa-oscuro" />
            <span>
              Descárgalo como archivo .ics para Google Calendar, Apple u Outlook, o cópialo al panel de Repazo en
              Deska.
            </span>
          </p>
        </div>

        <Aparecer className="-mx-2 sm:mx-auto sm:w-full sm:max-w-[680px] lg:order-first lg:mx-0 lg:max-w-none">
          <ArtePlan />
        </Aparecer>
      </div>
    </Aparecer>
  );
}
