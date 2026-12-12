import type { CSSProperties } from "react";
import { TarjetaDecision } from "@/components/agentes-piezas";
import { AGENTES } from "@/components/agentes";
import { Subrayado } from "@/components/marca";
import { Aparecer } from "@/components/movimiento";
import { RetratoAgente } from "@/components/RetratoAgente";
import { Rotulo, cx } from "@/components/ui";
import type { AgenteId } from "@/lib/tipos";
import { PRUEBA } from "./datos";

/*
 * Banda del equipo: tinta a todo el ancho con sol mostaza, las 7 fichas-retrato
 * (los «cromos» de color de la página) y una decisión del Orquestador con su porqué.
 * - Bajo 1024: estante horizontal con el Orquestador primero (asoma la ficha siguiente).
 * - Desde 1024: las 7 en línea, el Orquestador al centro, 1,2× más grande y 24 px más arriba.
 * Las fichas aparecen UNA vez desde el centro hacia afuera; luego el Orquestador gana su
 * anillo mostaza (pop).
 * Debajo de cada ficha va una versión corta de lo que hace (3 líneas como máximo): los
 * textos de AGENTES miden 88–128 caracteres y daban columnas de 4 a 6 líneas, cada una de un alto.
 * El rol va en una sola línea (12/700): los tres que no cabían en 127 px van más cortos.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

/** Orden en la banda: el Orquestador al centro. */
const ORDEN: AgenteId[] = [
  "transcriptor",
  "lector",
  "redactor",
  "orquestador",
  "examinador",
  "corrector",
  "planificador",
];
const CENTRO = ORDEN.indexOf("orquestador");

/** Lo que hace cada agente, en 45–60 caracteres (3 líneas a 148 px). */
const HACE_CORTO: Record<AgenteId, string> = {
  transcriptor: "Pasa tu clase a texto con el minuto de cada parte.",
  lector: "Saca el contenido de tus PDF, diapositivas y fotos.",
  redactor: "Escribe tu resumen, apuntes por tema y diapositivas.",
  orquestador: "Lee tu clase, reparte el trabajo y decide qué repasar.",
  examinador: "Te toma el simulacro con reloj y, después, la reevaluación.",
  corrector: "Te pone nota y mide cuánto dominas cada tema.",
  planificador: "Agenda sesiones cortas de lo que te falta, en tu horario.",
};

/** Rol en una línea: solo cambian los que no caben a 12 px en la franja de 148 px. */
const ROL_CORTO: Partial<Record<AgenteId, string>> = {
  redactor: "Escribe apuntes",
  examinador: "Arma exámenes",
  planificador: "Agenda repasos",
};

/** Fondo de cada retrato: la franja del nombre lo continúa sin costura. */
const FONDO_RETRATO: Record<AgenteId, string> = {
  orquestador: "#14635d",
  transcriptor: "#eb6950",
  lector: "#3e88c8",
  redactor: "#e49f33",
  examinador: "#46617d",
  corrector: "#53a175",
  planificador: "#e16896",
};

function Ficha({ id }: { id: AgenteId }) {
  const a = AGENTES[id];
  const jefe = id === "orquestador";
  const distancia = Math.abs(ORDEN.indexOf(id) - CENTRO);
  const revelar: ConVariables = { "--retraso": `${distancia * 90}ms` };

  return (
    <li
      className={cx(
        "row-span-2 grid snap-start grid-rows-subgrid gap-y-3 xl:gap-y-4",
        jefe && "order-first lg:order-none",
      )}
    >
      {/* Ficha (3:4): retrato arriba y franja del color del agente abajo */}
      <div className={cx("relative animate-revelar self-end", jefe && "lg:mb-6")} style={revelar}>
        {jefe && (
          <span
            aria-hidden
            className="pointer-events-none absolute -inset-[7px] animate-pop rounded-[22px] border-[3px] border-mostaza"
            style={{ "--retraso": "600ms" } as ConVariables}
          />
        )}
        <div
          className="relative overflow-hidden rounded-[16px] shadow-libro"
          style={{ background: FONDO_RETRATO[id] }}
        >
          <RetratoAgente
            id={id}
            forma="ficha"
            encuadre="entero"
            tamano={jefe ? 232 : 188}
            className="!shadow-none"
          />
          <div
            className="px-[7%] pt-[0.45rem] pb-[0.65rem] xl:pt-2 xl:pb-3"
            style={{ background: FONDO_RETRATO[id], color: a.sobreColor }}
          >
            <p
              className={cx(
                "titulo truncate leading-[1.15]",
                jefe ? "text-[18px] lg:text-[16px] xl:text-[20px] 3xl:text-[23px]" : "text-[16px] lg:text-[14px] xl:text-[17px] 3xl:text-[19px]",
              )}
            >
              {a.nombre}
            </p>
            <p className="mt-0.5 text-[12px] leading-[1.25] font-bold tracking-[0.04em] whitespace-nowrap uppercase lg:hidden xl:block">
              {ROL_CORTO[id] ?? a.rol}
            </p>
          </div>
        </div>
      </div>

      {/* Lo que hace (bajo la ficha). En 1024 no va: el nombre ya está en la ficha. */}
      <p
        className={cx(
          "animate-revelar self-start line-clamp-3 text-[14px] leading-[21px] text-balance text-sobre-tinta-2 lg:hidden xl:line-clamp-3",
          jefe && "lg:-mt-6 xl:text-sobre-tinta",
        )}
        style={{ "--retraso": `${distancia * 90 + 60}ms` } as ConVariables}
      >
        {HACE_CORTO[id]}
      </p>
    </li>
  );
}

export function BandaEquipo() {
  const flojos = PRUEBA.confirmado.temasFlojos;
  return (
    <Aparecer
      as="section"
      id="como-funciona"
      aria-label="Tu equipo"
      className="banda-tinta sobre-oscuro overflow-hidden py-[72px] md:py-24 xl:py-28"
    >
      <div className="mx-auto max-w-contenido px-5 text-center sm:px-8">
        <Rotulo color="var(--color-mostaza)" className="tracking-[0.12em]">
          Tu equipo
        </Rotulo>
        <h2 className="titulo mt-3 text-seccion text-hoja">
          No es un chat. Es un <Subrayado forma={3}>equipo</Subrayado>.
        </h2>
        <p className="mx-auto mt-5 max-w-[640px] text-bajada text-balance text-sobre-tinta">
          Siete agentes con una tarea cada uno. El{"\u00a0"}Orquestador lee{"\u00a0"}tu{"\u00a0"}clase, reparte el{"\u00a0"}trabajo y anota
          por qué decide cada cosa.
        </p>
      </div>

      {/* Fichas: estante con scroll bajo 1024; las 7 en línea desde 1024 */}
      <ul
        aria-label="Los siete agentes"
        className={cx(
          "sin-barra mx-auto mt-10 grid snap-x snap-mandatory scroll-px-5 auto-cols-[150px] grid-flow-col grid-rows-[auto_auto] gap-x-4 overflow-x-auto px-5 pt-3 pb-2 sm:scroll-px-8 sm:px-8 md:mt-12",
          "lg:mt-16 lg:max-w-portada lg:snap-none lg:grid-flow-row lg:auto-cols-auto lg:justify-center lg:overflow-visible lg:px-10 lg:pt-8",
          "lg:grid-cols-[repeat(3,minmax(0,112px))_minmax(0,136px)_repeat(3,minmax(0,112px))]",
          "xl:mt-[72px] xl:grid-cols-[repeat(3,minmax(0,148px))_minmax(0,176px)_repeat(3,minmax(0,148px))] xl:gap-x-5 xl:px-12",
          "3xl:grid-cols-[repeat(3,minmax(0,188px))_minmax(0,232px)_repeat(3,minmax(0,188px))] 3xl:gap-x-6",
        )}
      >
        {ORDEN.map((id) => (
          <Ficha key={id} id={id} />
        ))}
      </ul>

      {/* Una decisión de verdad, con su porqué */}
      {/* Mismo margen que el estante (20/32) y, cuando cabe, 600 px centrada. */}
      <Aparecer evento className="mt-14 px-5 sm:px-8 xl:mt-16">
        <div className="mx-auto max-w-[600px]">
          <TarjetaDecision
            agente="orquestador"
            tamano="grande"
            que={`Repasas solo tus ${flojos} temas flojos.`}
            porQue="En tu simulacro, los demás temas ya estaban dominados: repasarlos te quitaría tiempo sin subir tu nota."
          />
          <p className="mt-5 text-center text-[14px] leading-5 text-sobre-tinta-2">
            Así se ve cada decisión en tu clase, con su porqué.
          </p>
        </div>
      </Aparecer>
    </Aparecer>
  );
}
