import type { CSSProperties } from "react";
import { Subrayado } from "@/components/marca";
import { Aparecer, Sello } from "@/components/movimiento";
import { Marco, Rotulo, cx, numeroEs } from "@/components/ui";
import { PRUEBA } from "./datos";

/*
 * §7.9 · La prueba real (#prueba). Solo cifras CONFIRMADAS (§3), todas de datos.ts.
 * Rejilla: desde 1024, 3 columnas (1 · 1,6 · 1) con el bloque salvia al centro en 2 filas;
 * desde 640 (768 en la spec), el bloque arriba a todo el ancho y debajo 2×2; bajo 640, una columna.
 * Evento: las cifras hacen pop escalonadas 90 ms y la línea de hitos se dibuja cuando la rejilla
 * entra en pantalla. Va con el umbral normal de Aparecer (15 %), NO con `evento` (50 % dentro del
 * 75 % superior): el enlace «La prueba» de la cabecera salta a #prueba y, en una pantalla de 720 px
 * de alto, la rejilla queda bajo esa franja; con `evento` se veía un hueco en blanco hasta hacer scroll.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const SECCION = "px-5 pt-16 sm:px-8 sm:pt-[72px] md:pt-20 lg:px-10 lg:pt-[88px] xl:px-12 xl:pt-24 3xl:pt-28";

const r = (ms: number): ConVariables => ({ "--retraso": `${ms}ms` });

const NBSP = " ";

/** «vie 11», «sáb 12» y «dom 13» → «vie 11, sáb 12 y dom 13». */
function enLista(items: readonly string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} y ${items[items.length - 1]}`;
}

const mayuscula = (s: string) => s.charAt(0).toLocaleUpperCase("es") + s.slice(1);

function BloqueCentral({ className }: { className?: string }) {
  const { notaSimulacro, notaReevaluacion, sesiones, reevaluacion } = PRUEBA.confirmado;
  const dias = enLista(sesiones.map((s) => s.dia));
  const hitos = [
    { rotulo: "Simulacro", valor: `${numeroEs(notaSimulacro)}/20` },
    { rotulo: `${sesiones.length} sesiones`, valor: dias },
    { rotulo: "Reevaluación", valor: reevaluacion.dia },
    { rotulo: null, valor: `${numeroEs(notaReevaluacion)}/20` },
  ];
  return (
    <div
      className={cx(
        "sobre-oscuro relative isolate overflow-hidden rounded-marco bg-salvia-fuerte p-7 text-hoja shadow-flotante sm:p-8 xl:p-10",
        "flex flex-col gap-9 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:items-end md:gap-10 lg:flex lg:items-stretch lg:justify-between lg:gap-8",
        className,
      )}
      style={{
        backgroundImage:
          "radial-gradient(50% 70% at 100% 0%, rgb(79 166 122 / 0.55), transparent 70%), radial-gradient(60% 60% at 0% 100%, rgb(15 69 65 / 0.35), transparent 70%)",
      }}
    >
      <div className="relative">
        <Rotulo color="var(--color-salvia-suave)">Reevaluación</Rotulo>
        <p className="mt-3 flex items-baseline gap-3">
          <span className="cifra inline-block animate-pop text-cifra-xl text-hoja" style={r(0)}>
            {numeroEs(notaReevaluacion)}
          </span>
          <span className="text-[20px] font-semibold text-salvia-suave sm:text-[22px]">de 20</span>
        </p>
        <p className="mt-3 max-w-[24ch] text-[15px] leading-[22px] text-salvia-suave">
          {PRUEBA.confirmado.estadoFinal}, después de repasar solo los {numeroEs(PRUEBA.confirmado.temasFlojos)}{" "}
          temas flojos.
        </p>
      </div>

      {/* Sello en la esquina */}
      <Sello
        texto="Listo para el examen · Repazo · "
        color="var(--color-hoja)"
        tamano={104}
        retraso={900}
        className="absolute top-5 right-5 sm:top-6 sm:right-6 md:right-[calc(50%+20px)] lg:right-6 xl:top-8 xl:right-8"
      />

      {/* Línea de 4 hitos, con su rótulo a la vista (en el bloque alto de 1024+ ordena la mitad de abajo) */}
      <div className="relative">
        <p aria-hidden className="mb-4 text-meta font-semibold text-salvia-suave">
          Del simulacro a la reevaluación
        </p>
        <div className="relative">
        <span
          aria-hidden
          className="absolute top-2 bottom-2 left-[7px] w-[2px] origin-top animate-[crecer-y_1200ms_var(--ease-salida)_var(--retraso,0ms)_both] rounded-full bg-salvia-suave/80"
          style={r(250)}
        />
        <ol className="relative space-y-4 lg:space-y-[18px]" aria-label="Del simulacro a la reevaluación">
        {hitos.map((h, i) => {
          const ultimo = i === hitos.length - 1;
          return (
            <li key={i} className="relative grid grid-cols-[16px_minmax(0,1fr)] items-start gap-3.5">
              <span
                aria-hidden
                className={cx(
                  "mt-[3px] grid size-4 animate-pop place-items-center rounded-full",
                  ultimo ? "bg-hoja" : "bg-salvia-fuerte shadow-[inset_0_0_0_2px_var(--color-salvia-suave)]",
                )}
                style={r(300 + i * 300)}
              >
                {ultimo && (
                  <svg viewBox="0 0 16 16" className="size-3" aria-hidden>
                    <path
                      d="M3.8 8.4l2.7 2.7 5.7-6"
                      fill="none"
                      stroke="var(--color-salvia-fuerte)"
                      strokeWidth={2.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
              <p className="text-[16px] leading-[22px]">
                {h.rotulo && <span className="text-salvia-suave">{h.rotulo}: </span>}
                <span className={cx("font-semibold text-hoja", ultimo && "cifra text-[20px]")}>{h.valor}</span>
              </p>
            </li>
          );
        })}
        </ol>
        </div>
      </div>
    </div>
  );
}

function Lateral({
  rotulo,
  cifra,
  unidad,
  leida,
  texto,
  tono,
  oscuro,
  retraso,
  className,
}: {
  rotulo: string;
  cifra: string;
  unidad?: string;
  /** Cómo la oye un lector de pantalla, si «×» o «~» se leerían mal. */
  leida?: string;
  texto: string;
  tono: string;
  oscuro: string;
  retraso: number;
  className?: string;
}) {
  return (
    <Marco
      diagonal
      tono={tono}
      className={cx(
        "flex min-h-[176px] flex-col p-7 shadow-[inset_0_1px_0_rgb(255_255_255/0.55)] sm:min-h-[200px] lg:min-h-[220px] lg:p-6 xl:p-7",
        className,
      )}
    >
      <Rotulo color={oscuro}>{rotulo}</Rotulo>
      <div className="mt-auto pt-6">
        <p
          className="cifra inline-block animate-pop text-[56px] whitespace-nowrap lg:text-[48px] xl:text-[64px] 3xl:text-[72px]"
          style={{ ...r(retraso), color: oscuro }}
        >
          <span aria-hidden={leida ? true : undefined}>
            {cifra}
            {unidad && <span className="ml-[0.18em] text-[0.42em] font-semibold">{unidad}</span>}
          </span>
          {leida && <span className="sr-only">{leida}</span>}
        </p>
        {/* Alto reservado: 3 líneas donde las columnas son angostas (640–767 y 1024–1439) y 2 en el
            resto desde 768. Así las cifras de una fila quedan a la misma altura aunque un texto sea
            más largo que el otro. */}
        <p className="mt-3 text-[16px] leading-6 text-tinta-2 sm:min-h-[72px] md:min-h-12 lg:min-h-[72px] min-[1440px]:min-h-12">{texto}</p>
      </div>
    </Marco>
  );
}

export function PruebaReal() {
  const { notaSimulacro, temasFlojos, sesiones, minutosSesion, hora, costo } = PRUEBA.confirmado;
  const dias = enLista(sesiones.map((s) => s.dia));
  return (
    <Aparecer as="section" id="prueba" aria-label="La prueba real" className={SECCION}>
      <div className="mx-auto max-w-contenido">
        <header className="mx-auto max-w-[760px] text-center">
          <Rotulo color="var(--color-salvia-oscuro)">Prueba real</Rotulo>
          <h2 className="titulo mt-3 text-seccion">
            La probamos con una clase <Subrayado color="#4FA67A">real</Subrayado>
          </h2>
          <p className="mx-auto mt-5 max-w-[620px] text-bajada text-tinta-2">
            Una clase de {PRUEBA.confirmado.curso}, de la grabación a la reevaluación. Estos son sus números.
          </p>
        </header>

        <Aparecer
          className="mt-8 grid gap-3 sm:mt-9 sm:gap-4 sm:grid-cols-2 md:mt-10 lg:mt-11 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)_minmax(0,1fr)] lg:grid-rows-2 lg:gap-5 xl:mt-12 3xl:mt-14 3xl:gap-6"
        >
          <BloqueCentral className="sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-span-2 lg:row-start-1" />
          <Lateral
            rotulo="Simulacro"
            cifra={`${numeroEs(notaSimulacro)}/20`}
            texto="Nota del primer intento, sobre 20."
            tono="var(--color-pizarra-suave)"
            oscuro="var(--color-pizarra-oscuro)"
            retraso={90}
            className="lg:col-start-1 lg:row-start-1"
          />
          <Lateral
            rotulo="Temas flojos"
            cifra={numeroEs(temasFlojos)}
            texto={`Los dos estaban en 0${NBSP}% y terminaron en 100${NBSP}%.`}
            tono="var(--color-coral-suave)"
            oscuro="var(--color-coral-oscuro)"
            retraso={180}
            className="lg:col-start-1 lg:row-start-2"
          />
          <Lateral
            rotulo="Repaso"
            cifra={`${sesiones.length} × ${minutosSesion}`}
            unidad="min"
            leida={`${sesiones.length} sesiones de ${minutosSesion} minutos`}
            texto={`${mayuscula(dias)}, a las ${hora.replaceAll(" ", NBSP)}.`.replace(/\.\.$/, ".")}
            tono="var(--color-rosa-suave)"
            oscuro="var(--color-rosa-oscuro)"
            retraso={270}
            className="lg:col-start-3 lg:row-start-1"
          />
          <Lateral
            rotulo="Costo de IA"
            cifra={costo}
            leida={costo.replace(/^~\s*/, "alrededor de ")}
            texto="Lo que costó correr la prueba completa, de la clase a la reevaluación."
            tono="var(--color-mostaza-suave)"
            oscuro="var(--color-mostaza-oscuro)"
            retraso={360}
            className="lg:col-start-3 lg:row-start-2"
          />
        </Aparecer>
      </div>
    </Aparecer>
  );
}
