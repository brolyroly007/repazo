import { Subrayado } from "@/components/marca";
import { Aparecer } from "@/components/movimiento";
import { Icono, Marco, Rotulo, estiloBoton } from "@/components/ui";
import { GaleriaPasos } from "./GaleriaPasos";

/*
 * §7.7 · Split invertido «Simulacro» (#simulacro).
 * Desde 1280: texto a la izquierda y la galería a la derecha. Más angosto: texto arriba.
 * La galería cambia SOLO con las pestañas (sin avance automático ni scroll-snap).
 */

const SECCION = "px-5 pt-16 sm:px-8 sm:pt-[72px] md:pt-20 lg:px-10 lg:pt-[88px] xl:px-12 xl:pt-24 3xl:pt-28";

const PASOS = [
  "Rindes con tiempo, sin mirar tus apuntes.",
  "Ves tu nota y tus temas flojos.",
  "Sabes por qué se decidió cada cosa.",
];

export function SplitSimulacro() {
  return (
    <Aparecer as="section" id="simulacro" aria-label="Un simulacro que encuentra tus temas flojos" className={SECCION}>
      {/* Columnas en proporción 480 : 680 que llenan el contenedor (bordes parejos con el resto) */}
      <div className="mx-auto grid max-w-contenido gap-10 sm:gap-12 xl:grid-cols-[minmax(0,480fr)_minmax(0,680fr)] xl:items-center xl:gap-14 3xl:grid-cols-[minmax(0,528fr)_minmax(0,680fr)] 3xl:gap-[72px]">
        <div className="mx-auto w-full max-w-[680px] xl:mx-0 xl:max-w-none">
          <Rotulo color="var(--color-pizarra-oscuro)">Simulacro y diagnóstico</Rotulo>
          <h2 className="titulo mt-3 text-seccion">
            Un simulacro que encuentra tus <Subrayado color="#EF6F57">temas flojos</Subrayado>
          </h2>
          <p className="mt-5 text-bajada text-tinta-2">
            El Examinador te toma preguntas de opción múltiple y de desarrollo con reloj, como en el examen. El
            Corrector te pone nota sobre 20 y mide cuánto dominas cada tema.
          </p>
          <ol className="mt-7 space-y-3">
            {PASOS.map((p, n) => (
              <li key={p} className="grid grid-cols-[36px_minmax(0,1fr)] items-baseline">
                <span aria-hidden className="cifra text-[19px] text-gris-2">
                  {n + 1}.
                </span>
                <span className="text-[17px] leading-[26px] font-semibold text-tinta sm:text-[19px] sm:leading-7">
                  {p}
                </span>
              </li>
            ))}
          </ol>
          <a href="#nueva" className={`${estiloBoton("principal", "lg")} mt-9 w-full sm:w-auto`}>
            Empezar con mi clase
            <Icono nombre="flecha" />
          </a>
        </div>

        {/* El evento de la primera vista espera a que la galería se vea */}
        <Aparecer className="-mx-2 sm:mx-auto sm:w-full sm:max-w-[680px] xl:mx-0 xl:max-w-none">
          <Marco tono="var(--color-pizarra-suave)" className="p-4 sm:p-6">
            <GaleriaPasos />
          </Marco>
        </Aparecer>
      </div>
    </Aparecer>
  );
}
