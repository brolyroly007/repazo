import type { CSSProperties } from "react";
import { RetratoAgente } from "@/components/RetratoAgente";
import { Sello } from "@/components/movimiento";
import { BarraDoble, Tarjeta, cx } from "@/components/ui";
import { PRUEBA, TEMAS_FLOJOS } from "./datos";
import { VideoUnaVez } from "./VideoUnaVez";

/*
 * Collage del hero: el video del aula con tres recortes de producto encima.
 * - Desde 768 las piezas van en posiciones absolutas dentro de un lienzo con proporción fija,
 *   y todas sus medidas están en `em`: la letra sale del ancho del lienzo (cqw), así el
 *   collage escala como una imagen.
 * - Bajo 768 va en flujo (sin posiciones absolutas): video → simulacro → reevaluación, con letra
 *   de 14–15 px y nunca menos de 12 (los `max(…em, 12px)`).
 * - Desde 1024 se sale 24 px hacia el relleno del marco (que tiene overflow-hidden): así el
 *   collage gana ancho y su letra no queda en el piso.
 * - Las tarjetas son decorativas (aria-hidden): el hero lleva el resumen en un sr-only.
 * Todo se mueve UNA vez al cargar (CSS): se desapilan, crecen las columnas, se llenan las
 * barras y se estampa el sello.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const ms = (n: number) => `${n}ms`;
const { confirmado, porConfirmar } = PRUEBA;

/** Retrato circular medido en em (RetratoAgente mide en px; aquí lo envuelve un círculo en em). */
function RetratoEm({ id, tam, className }: { id: "examinador" | "orquestador"; tam: string; className?: string }) {
  return (
    <span
      className={cx("inline-block shrink-0 overflow-hidden rounded-full shadow-retrato", className)}
      style={{ width: tam, height: tam }}
    >
      <RetratoAgente id={id} forma="ficha" tamano={36} encuadre="busto" className="!shadow-none" />
    </span>
  );
}

/** A · El simulacro: 14 de 20 y los 7 temas (2 en 0 %). */
function TarjetaSimulacro() {
  const estilo: ConVariables = { "--retraso": ms(350), "--desde-x": "-30px", "--desde-y": "40px" };
  return (
    <Tarjeta
      aria-hidden
      className={cx(
        "relative z-[2] -mt-14 ml-3 w-[calc(100%-24px)] max-w-[26em] rotate-[-1.5deg] p-[1.1em] pb-[2.4em] animate-desapilar",
        "md:absolute md:top-0 md:right-0 md:m-0 md:w-[42%] md:max-w-none md:rotate-[2.5deg] md:pb-[1.1em]",
      )}
      style={estilo}
    >
      <div className="flex items-center gap-[0.55em]">
        <RetratoEm id="examinador" tam="1.9em" />
        <span className="text-[max(0.72em,12px)] leading-none font-bold tracking-[0.08em] text-pizarra-oscuro uppercase">
          Simulacro
        </span>
      </div>
      <p className="mt-[0.55em] flex items-baseline gap-[0.3em]">
        <span className="cifra text-[3.2em] text-tinta">{confirmado.notaSimulacro}</span>
        <span className="text-[1em] font-medium text-gris">de 20</span>
      </p>

      {/* Dominio por tema: 7 columnas; las de 0 % son una muesca coral. */}
      <div className="mt-[0.8em] grid h-[4.4em] grid-cols-7 items-end gap-[0.35em] border-b border-linea-2">
        {porConfirmar.temas.map((t, i) => {
          const retraso: ConVariables = { "--retraso": ms(1100 + i * 90) };
          return (
            <div key={t.corto} className="flex h-full flex-col items-center justify-end">
              {t.simulacro === 0 ? (
                <>
                  <span className="mb-[0.25em] text-[max(0.72em,12px)] leading-none font-bold whitespace-nowrap text-coral-oscuro md:text-[max(0.72em,11px)]">
                    0&nbsp;%
                  </span>
                  <span
                    className="block h-[0.35em] w-full origin-bottom animate-crecer-y rounded-t-[0.3em] bg-coral"
                    style={retraso}
                  />
                </>
              ) : (
                <span
                  className="block w-full origin-bottom animate-crecer-y rounded-t-[0.3em] bg-salvia"
                  style={{ ...retraso, height: `${t.simulacro}%` }}
                />
              )}
            </div>
          );
        })}
      </div>
      <div className="mt-[0.35em] grid grid-cols-7 gap-[0.35em]">
        {porConfirmar.temas.map((t) => (
          <span
            key={t.corto}
            className={cx(
              "text-center text-[max(0.7em,12px)] leading-none font-semibold md:text-[max(0.7em,11px)]",
              t.simulacro === 0 ? "text-coral-oscuro" : "text-gris",
            )}
          >
            {t.corto}
          </span>
        ))}
      </div>
      <p className="mt-[0.7em] flex items-center gap-[0.4em] text-[max(0.88em,12px)] leading-tight font-semibold text-coral-oscuro">
        <span className="size-[0.55em] shrink-0 rounded-full bg-coral" />
        {confirmado.temasFlojos} temas en 0&nbsp;%
      </p>
    </Tarjeta>
  );
}

/**
 * B · La decisión del Orquestador (solo desde 768).
 * Bajo 768 queda `invisible` (no `hidden`): si pasara de display:none a block, su animación
 * volvería a empezar cada vez que cambia el corte (y en las fotos de página completa salía sin
 * girar y 40 px más abajo). Desde 768 se monta 1,2em sobre el borde inferior del video.
 */
function TarjetaDecisionHero() {
  const estilo: ConVariables = { "--retraso": ms(500), "--desde-y": "40px" };
  return (
    <Tarjeta
      aria-hidden
      className="invisible absolute top-0 left-[4%] z-[3] w-[50%] rotate-[-2deg] p-[1em] animate-desapilar md:visible md:top-[calc(var(--fondo-video)_-_1.2em)]"
      style={estilo}
    >
      <div className="flex items-center gap-[0.5em]">
        <RetratoEm id="orquestador" tam="1.7em" />
        <span className="text-[max(0.86em,12px)] leading-tight font-semibold text-petroleo-oscuro">
          El Orquestador decidió
        </span>
      </div>
      <p className="mt-[0.55em] text-[1.1em] leading-[1.3] font-semibold text-tinta">
        Repasas solo tus {confirmado.temasFlojos} temas flojos.
      </p>
      <p className="mt-[0.35em] text-[max(0.9em,12px)] leading-[1.45] text-tinta-2">
        <b className="font-semibold text-tinta">Por qué:</b> los demás ya estaban dominados en tu simulacro.
      </p>
    </Tarjeta>
  );
}

/**
 * C · La reevaluación: 20 de 20, los 2 temas de 0 % a 100 % y el sello. Sin fecha: en la prueba
 * se rindió antes del día agendado (mar 15), así que la fecha solo va en los recortes del plan.
 */
function TarjetaReevaluacion() {
  const estilo: ConVariables = { "--retraso": ms(650), "--desde-x": "-50px", "--desde-y": "40px" };
  return (
    <Tarjeta
      aria-hidden
      className={cx(
        "relative z-[4] -mt-6 ml-auto w-[calc(100%-40px)] max-w-[27em] rotate-[1.5deg] p-[1.1em] animate-desapilar",
        "md:absolute md:top-[calc(var(--fondo-video)_-_3em)] md:right-[2%] md:m-0 md:w-[46%] md:max-w-none",
        // Desde 1024 la tarjeta A queda más cerca: con 2em el sello no le toca la esquina.
        "lg:top-[calc(var(--fondo-video)_-_2em)]",
      )}
      style={estilo}
    >
      <p className="pr-[3.4em] text-[max(0.72em,12px)] leading-none font-bold tracking-[0.08em] text-salvia-oscuro uppercase">
        Reevaluación
      </p>
      <p className="mt-[0.55em] flex items-baseline gap-[0.3em]">
        <span className="cifra text-[3.2em] text-tinta">{confirmado.notaReevaluacion}</span>
        <span className="text-[1em] font-medium text-gris">de 20</span>
      </p>
      <div className="mt-[0.5em] space-y-[0.6em]">
        {TEMAS_FLOJOS.map((t, i) => (
          <div key={t.corto}>
            <div className="flex items-baseline justify-between gap-[0.6em]">
              <span className="min-w-0 truncate text-[max(0.86em,12px)] leading-tight font-semibold text-tinta">{t.nombre}</span>
              <span className="shrink-0 text-[max(0.88em,12px)] leading-tight font-bold text-salvia-oscuro">+100&nbsp;%</span>
            </div>
            <BarraDoble
              antes={0}
              ahora={1}
              etiqueta={`${t.nombre}: de 0 % a 100 %`}
              retraso={1700 + i * 120}
              className="mt-[0.35em] !h-[0.55em]"
            />
          </div>
        ))}
      </div>
      <Sello
        texto="Todo listo para el examen · "
        centro={String(confirmado.notaReevaluacion)}
        color="var(--color-salvia-oscuro)"
        fondo="var(--color-hoja)"
        retraso={2300}
        className="absolute -top-[1.6em] -right-[0.7em] size-[4.6em] drop-shadow-[0_6px_10px_rgb(74_46_20/0.18)] md:-right-[1.4em]"
      />
    </Tarjeta>
  );
}

/*
 * `--fondo-video`: dónde termina el video, en % del alto del lienzo. Sale de la proporción:
 * top 6 % + (78 % del ancho ÷ 1,6) ÷ alto = 6 % + 48,75 % × (ancho/alto).
 *   4/3 → 71 % · 6/5 → 64,5 % · 5/4 → 66,9 %.
 * (En 1920 va 5/4 y no 9/7: con la letra a 18 px, la tarjeta C no cabía entera.)
 * Las tarjetas de abajo (B y C) se colocan contra ese borde en `em`, así se montan sobre el
 * video en todos los anchos en vez de quedar en una fila suelta debajo.
 */
export function Collage() {
  return (
    <div className="@container w-full md:mx-auto md:max-w-[720px] lg:mr-[-24px] lg:ml-0 lg:w-auto lg:max-w-none 3xl:mr-0">
      <div
        className={cx(
          "relative text-[14px] min-[440px]:text-[15px]",
          "md:aspect-[4/3] md:text-[length:clamp(12px,calc(1.6cqw_+_3px),16px)] md:[--fondo-video:71%]",
          "lg:aspect-[6/5] lg:text-[length:clamp(12.5px,calc(1.6cqw_+_5px),16px)] lg:[--fondo-video:64.5%]",
          "xl:text-[length:clamp(14px,calc(1.6cqw_+_5px),19px)]",
          "3xl:aspect-[5/4] 3xl:text-[length:clamp(16px,calc(1.6cqw_+_7px),20px)] 3xl:[--fondo-video:66.9%]",
        )}
      >
        <div
          className="relative z-[1] animate-revelar md:absolute md:top-[6%] md:left-0 md:w-[78%]"
          style={{ "--retraso": ms(150) } as ConVariables}
        >
          <VideoUnaVez
            src="/video/aula.mp4"
            poster="/video/aula.webp"
            etiqueta="Celular grabando una clase en el salón"
            className="aspect-[16/10] w-full rounded-[18px] shadow-libro md:rounded-tarjeta"
          />
        </div>
        <TarjetaSimulacro />
        <TarjetaDecisionHero />
        <TarjetaReevaluacion />
      </div>
    </div>
  );
}
