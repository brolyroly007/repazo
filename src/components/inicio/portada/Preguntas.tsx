import { Aparecer } from "@/components/movimiento";
import { Icono, numeroEs } from "@/components/ui";
import { PRUEBA } from "./datos";

/*
 * Preguntas frecuentes (#preguntas) con <details> nativos.
 * Comparten `name`, así que abrir una cierra la anterior (sin JS). La primera va abierta.
 * Sin columna numerada ni «+/−»: la pregunta va a todo el ancho y una flecha que gira indica
 * si está abierta (la versión con números calcaba el bloque de la referencia).
 * Solo afirma lo CONFIRMADO de la prueba; los límites de archivos son los de la app.
 */

const SECCION =
  "px-5 py-16 sm:px-8 sm:py-[72px] md:py-20 lg:px-10 lg:py-[88px] xl:px-12 xl:py-24 3xl:py-28";

const NBSP = " ";
const { curso, temasFlojos } = PRUEBA.confirmado;

const PREGUNTAS = [
  {
    pregunta: "¿Qué puedo subir?",
    respuesta: `La grabación de tu clase (audio o video), los PDF, PowerPoint, Word o fotos de la pizarra, o el texto si ya lo tienes. Puedes juntar hasta 10${NBSP}archivos: audio o video de hasta 800${NBSP}MB, PDF de hasta 24${NBSP}MB e imágenes de hasta 10${NBSP}MB.`,
  },
  {
    pregunta: "¿Necesito crear una cuenta?",
    respuesta:
      "No. Tus clases se guardan solo en este navegador. Si borras los datos del navegador o entras desde otro, no las vas a ver.",
  },
  {
    pregunta: "¿Qué pasa con mis archivos?",
    respuesta:
      "Se usan para leer tu clase y se borran apenas se leen. Lo que queda (el texto, tus apuntes y tus notas) se guarda en tu navegador.",
  },
  {
    pregunta: "¿Cómo decide qué repasar?",
    respuesta: `El Corrector mide cuánto dominas cada tema en tu simulacro. Con eso, el Orquestador arma el plan solo con tus temas flojos y te dice por qué. En nuestra prueba con la clase de ejemplo de ${curso}, el plan fue solo de los ${numeroEs(temasFlojos)} temas que fallamos a propósito.`,
  },
  {
    pregunta: "¿Cómo sé si de verdad mejoré?",
    respuesta: `Con la reevaluación: preguntas nuevas solo de tus temas flojos, comparadas tema por tema con tu simulacro. En la prueba, los ${numeroEs(temasFlojos)} temas que fallamos a propósito volvieron a medirse con preguntas nuevas y llegaron a 100${NBSP}%.`,
  },
];

export function Preguntas() {
  return (
    <Aparecer as="section" id="preguntas" aria-label="Preguntas frecuentes" className={SECCION}>
      <div className="mx-auto max-w-contenido">
        <h2 className="titulo text-seccion">Preguntas frecuentes</h2>

        <div className="mt-8 sm:mt-9 md:mt-10 lg:mt-11 xl:mt-12 3xl:mt-14">
          {PREGUNTAS.map((p, i) => (
            <details
              key={p.pregunta}
              name="preguntas"
              open={i === 0}
              className="group border-t border-[rgb(30_26_22/0.16)] last:border-b"
            >
              <summary className="grid cursor-pointer list-none grid-cols-[minmax(0,1fr)_24px] items-start gap-x-4 py-5 select-none sm:gap-x-6 sm:py-6 [&::-webkit-details-marker]:hidden">
                <span className="text-[18px] leading-[26px] font-medium text-tinta sm:text-[22px] sm:leading-8">
                  {p.pregunta}
                </span>
                {/* Flecha que gira al abrir (una vez por clic) */}
                <span aria-hidden className="grid h-[26px] place-items-center sm:h-8">
                  <Icono
                    nombre="abajo"
                    tamano={20}
                    className="text-tinta-2 transition-transform duration-[250ms] ease-salida group-open:rotate-180 group-open:text-tinta"
                  />
                </span>
              </summary>
              <p className="max-w-[760px] pr-10 pb-7 text-[16px] leading-[26px] text-tinta-2 sm:text-[18px] sm:leading-[30px]">
                {p.respuesta}
              </p>
            </details>
          ))}
        </div>
      </div>
    </Aparecer>
  );
}
