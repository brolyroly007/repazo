import { AGENTES } from "@/components/agentes";
import { Subrayado } from "@/components/marca";
import { Aparecer } from "@/components/movimiento";
import { RetratoAgente } from "@/components/RetratoAgente";
import { Icono, Marco, Rotulo, estiloBoton } from "@/components/ui";
import type { AgenteId } from "@/lib/tipos";
import { GaleriaPasos } from "./GaleriaPasos";

/*
 * Split invertido «Simulacro» (#simulacro).
 * Desde 1024: texto a la izquierda y la galería a la derecha. Más angosto: texto arriba.
 * La galería cambia SOLO con las pestañas (sin avance automático ni scroll-snap).
 * En vez de una lista numerada, los 3 agentes que hacen esta parte, con su retrato y su verbo:
 * es el sello de Repazo (el equipo) y se aleja de la composición de referencia.
 */

const SECCION = "px-5 pt-16 sm:px-8 sm:pt-[72px] md:pt-20 lg:px-10 lg:pt-[88px] xl:px-12 xl:pt-24 3xl:pt-28";

const QUIENES: { id: AgenteId; hace: string }[] = [
  { id: "examinador", hace: "te toma el simulacro con reloj." },
  { id: "corrector", hace: "te pone nota tema por tema." },
  { id: "orquestador", hace: "decide qué repasar y te dice por qué." },
];

export function SplitSimulacro() {
  return (
    <Aparecer as="section" id="simulacro" aria-label="Un simulacro que encuentra tus temas flojos" className={SECCION}>
      {/* Desde 1024, dos columnas iguales; desde 1280, en proporción 480 : 680 (bordes parejos con el resto) */}
      <div className="mx-auto grid max-w-contenido gap-10 sm:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 xl:grid-cols-[minmax(0,480fr)_minmax(0,680fr)] xl:gap-14 3xl:gap-[72px]">
        <div className="mx-auto w-full max-w-[680px] lg:mx-0 lg:max-w-none">
          <Rotulo color="var(--color-pizarra-oscuro)">Simulacro y diagnóstico</Rotulo>
          <h2 className="titulo mt-3 text-seccion">
            Un simulacro que{"\u00a0"}encuentra tus{"\u00a0"}<Subrayado color="#EF6F57">temas flojos</Subrayado>
          </h2>
          <p className="mt-5 text-bajada text-tinta-2">
            El Examinador te toma preguntas de opción múltiple y de desarrollo con reloj, como en el examen. El
            Corrector te pone nota sobre 20 y mide cuánto dominas cada tema.
          </p>
          <ul className="mt-7 space-y-3.5">
            {QUIENES.map((q) => (
              <li key={q.id} className="flex items-center gap-3.5">
                <RetratoAgente id={q.id} tamano={36} />
                <p className="min-w-0 text-[17px] leading-[24px] text-tinta-2 sm:text-[18px] sm:leading-[26px]">
                  <b className="font-semibold text-tinta">{AGENTES[q.id].nombre}</b> {q.hace}
                </p>
              </li>
            ))}
          </ul>
          <a href="#nueva" className={`${estiloBoton("principal", "lg")} mt-9 w-full sm:w-auto`}>
            Empezar con mi clase
            <Icono nombre="flecha" />
          </a>
        </div>

        {/* El evento de la primera vista espera a que la galería se vea */}
        <Aparecer className="-mx-2 sm:mx-auto sm:w-full sm:max-w-[680px] lg:mx-0 lg:max-w-none">
          <Marco tono="var(--color-pizarra-suave)" className="p-4 sm:p-6">
            <GaleriaPasos />
          </Marco>
        </Aparecer>
      </div>
    </Aparecer>
  );
}
