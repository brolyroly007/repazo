import type { CSSProperties } from "react";
import { BotonEjemplo } from "@/components/inicio/NuevaClase";
import { Subrayado } from "@/components/marca";
import { Icono, Marco, cx, estiloBoton } from "@/components/ui";
import { Collage } from "./Collage";
import { ContinuarClase } from "./ContinuarClase";
import { PRUEBA } from "./datos";

/*
 * Hero de la portada: marco mostaza-medio con resplandor (mostaza + petróleo-suave),
 * el texto a la izquierda y el collage sobre el video del aula.
 * - Desde 1024 (no desde 1280) va en 2 columnas: en 1 columna la mitad derecha del
 *   marco quedaba vacía y el collage caía debajo del pliegue en una laptop de 1024×768.
 *   El H1 sale de la medida real (8,36 em para «Repasa solo lo que»): 4,8vw entra en su columna.
 * - Desde 1024 la columna de texto va centrada: le reserva 80 px a la pastilla «Sigue con…», que
 *   aparece al terminar de leer IndexedDB; si no, el titular saltaba 40 px al cargar.
 * No va dentro de un `Aparecer`: tiene que pintarse ya. Sus eventos son CSS de una vez.
 * Sobre mostaza-medio el texto secundario va en tinta-2 (el gris no pasa AA).
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;
const retraso = (n: number): ConVariables => ({ "--retraso": `${n}ms` });

const { confirmado } = PRUEBA;
/** Resumen del collage para lector de pantalla (solo cifras confirmadas). */
const RESUMEN_COLLAGE = `En la prueba con la clase de ejemplo: simulacro de ${confirmado.notaSimulacro} sobre 20 con dos temas en 0 %, plan de ${confirmado.sesiones.length} sesiones de ${confirmado.minutosSesion} minutos y reevaluación de ${confirmado.notaReevaluacion} sobre 20.`;

export function Hero() {
  return (
    <section className="px-3 sm:px-4 md:px-6 xl:px-8">
      <Marco
        tono="var(--color-mostaza-medio)"
        className={cx(
          "resplandor mx-auto max-w-portada overflow-hidden",
          "px-5 pt-7 pb-6 sm:px-8 sm:pt-10 sm:pb-8 md:px-10 md:pt-12 md:pb-10",
          "lg:px-12 lg:pt-14 lg:pb-12 xl:px-14 xl:pt-[72px] xl:pb-14",
          "3xl:pt-24 3xl:pr-[72px] 3xl:pb-[72px] 3xl:pl-[88px]",
        )}
      >
        <div
          className={cx(
            "grid gap-10 md:gap-12",
            "lg:min-h-[600px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-8",
            "xl:min-h-[640px] xl:grid-cols-[520px_minmax(0,1fr)] xl:gap-10",
            "3xl:min-h-[760px] 3xl:grid-cols-[660px_minmax(0,1fr)] 3xl:gap-16",
          )}
        >
          {/* Texto */}
          <div className="min-w-0">
            <h1
              className={cx(
                "titulo animate-revelar text-wrap text-tinta",
                "text-[clamp(2.125rem,9.6vw,2.5rem)] leading-[1.02] tracking-[-0.035em]",
                "sm:text-[56px] md:text-[64px] lg:text-[clamp(48px,4.8vw,58px)] xl:text-[58px] 3xl:text-[76px]",
              )}
              style={retraso(0)}
            >
              <span className="block">Sube tu clase.</span>{" "}
              <span className="block">Repasa solo lo que</span>{" "}
              <span className="block">
                <Subrayado retraso={700}>no entendiste</Subrayado>.
              </span>
            </h1>

            <p
              className={cx(
                "mt-5 animate-revelar text-tinta-2 sm:mt-6",
                "text-[17px] leading-[26px] sm:text-[18px] sm:leading-[28px] md:max-w-[520px] md:text-[19px] md:leading-[30px]",
                "lg:text-[18px] lg:leading-[28px] xl:max-w-[500px] xl:text-[20px] xl:leading-[30px] 3xl:max-w-[600px] 3xl:leading-[31px]",
              )}
              style={retraso(80)}
            >
              Graba tu clase o sube la grabación, el PDF o las fotos de la pizarra. Siete agentes te arman los
              apuntes, te toman un simulacro con tiempo y agendan tu repaso solo de lo que fallaste.
            </p>

            <div
              className="mt-7 flex animate-revelar flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:gap-2.5 xl:gap-3"
              style={retraso(160)}
            >
              <a href="#nueva" className={cx(estiloBoton("principal", "lg"), "w-full sm:w-auto")}>
                Empezar con mi clase <Icono nombre="flecha" />
              </a>
              <BotonEjemplo className={cx(estiloBoton("secundario", "lg"), "w-full sm:w-auto")} />
            </div>

            <p
              className="mt-5 flex animate-revelar items-start gap-2 text-[14px] leading-5 text-tinta-2"
              style={retraso(240)}
            >
              <Icono nombre="candado" tamano={16} className="mt-0.5" />
              <span>Sin crear cuenta. Tus clases se guardan solo en este navegador.</span>
            </p>

            {/* flex: el mt-6 de la pastilla queda adentro (sin colapsar), así mide 80 px con o sin ella */}
            <div className="flex flex-col lg:min-h-20">
              <ContinuarClase />
            </div>
          </div>

          {/* Collage sobre el video */}
          <div className="min-w-0">
            <p className="sr-only">{RESUMEN_COLLAGE}</p>
            <Collage />
          </div>
        </div>
      </Marco>
    </section>
  );
}
