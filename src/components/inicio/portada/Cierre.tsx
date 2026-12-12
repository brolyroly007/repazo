import type { CSSProperties } from "react";
import { AGENTES, ORDEN_AGENTES } from "@/components/agentes";
import { Subrayado } from "@/components/marca";
import { Aparecer } from "@/components/movimiento";
import { RetratoAgente } from "@/components/RetratoAgente";
import { Icono, cx, estiloBoton } from "@/components/ui";

/*
 * Cierre de la portada: bloque petróleo sólido con luz arriba a la izquierda y un petróleo más
 * claro abajo a la derecha (el mostaza sobre petróleo daba un verde oliva apagado detrás del
 * botón), los 7 retratos que aparecen uno por uno y el botón claro.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const FONDO =
  "radial-gradient(60% 80% at 0% 0%, rgb(255 255 255 / 0.09), transparent 70%), radial-gradient(50% 70% at 100% 100%, rgb(45 140 130 / 0.35), transparent 70%)";

export function Cierre() {
  return (
    <Aparecer
      as="section"
      aria-label="Llega al examen sabiendo qué repasar"
      className="mt-8 mb-24 px-3 sm:px-4 md:mt-12 md:px-6 xl:px-8"
    >
      {/* Mismos bordes que el hero y el formulario: margen 12/16/24/32 y, desde 1376, 1312 centrado. */}
      <div
        className={cx(
          "sobre-oscuro relative mx-auto max-w-contenido overflow-hidden rounded-[28px] bg-petroleo px-6 py-12 text-hoja shadow-flotante",
          "sm:rounded-cierre sm:px-12 xl:px-16 xl:py-16",
          "lg:grid lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-12",
        )}
        style={{ backgroundImage: FONDO }}
      >
        <div className="min-w-0">
          <h2 className="titulo max-w-[780px] text-cierre text-hoja">
            Llega al examen sabiendo{"\u00a0"}qué <Subrayado forma={2}>repasar</Subrayado>.
          </h2>
          <p className="mt-5 max-w-[560px] text-bajada text-balance text-petroleo-suave">
            Sube tu clase de hoy. En unos minutos tienes tus apuntes y tu simulacro.
          </p>
        </div>

        <div className="mt-10 flex flex-col items-start gap-6 lg:mt-0 lg:items-end">
          <ul aria-label="Tu equipo" className="flex items-center pl-2.5">
            {ORDEN_AGENTES.map((id, i) => (
              <li
                key={id}
                className="-ml-2.5 animate-pop"
                style={{ "--retraso": `${200 + i * 120}ms`, zIndex: ORDEN_AGENTES.length - i } as ConVariables}
              >
                <RetratoAgente
                  id={id}
                  tamano={44}
                  etiqueta={AGENTES[id].nombre}
                  className="ring-[3px] ring-petroleo"
                />
              </li>
            ))}
          </ul>
          <a href="#nueva" className={cx(estiloBoton("claro", "lg"), "w-full sm:w-auto")}>
            Empezar con mi clase <Icono nombre="flecha" />
          </a>
        </div>
      </div>
    </Aparecer>
  );
}
