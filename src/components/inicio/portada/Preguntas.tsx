import { Aparecer } from "@/components/movimiento";
import { numeroEs } from "@/components/ui";
import { PRUEBA } from "./datos";

/*
 * §7.10 · Preguntas frecuentes (#preguntas): índice editorial 01.–05. con <details> nativos.
 * Comparten `name`, así que abrir una cierra la anterior (sin JS). La primera va abierta.
 * Solo afirma lo CONFIRMADO de la prueba (§3); los límites de archivos son los de la app.
 */

const SECCION =
  "px-5 py-16 sm:px-8 sm:py-[72px] md:py-20 lg:px-10 lg:py-[88px] xl:px-12 xl:py-24 3xl:py-28";

const NBSP = " ";
const { curso, temasFlojos } = PRUEBA.confirmado;

const PREGUNTAS = [
  {
    pregunta: "¿Qué puedo subir?",
    respuesta: `La grabación de tu clase (audio o video), los PDF o fotos de la pizarra, o el texto si ya lo tienes. Puedes juntar hasta 10${NBSP}archivos: audio o video de hasta 800${NBSP}MB, PDF de hasta 24${NBSP}MB e imágenes de hasta 10${NBSP}MB.`,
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
    respuesta: `El Corrector mide cuánto dominas cada tema en tu simulacro. Con eso, el Orquestador arma el plan solo con tus temas flojos y te dice por qué. En nuestra prueba con una clase de ${curso}, el plan fue solo de los ${numeroEs(temasFlojos)} temas que salieron en 0${NBSP}%.`,
  },
  {
    pregunta: "¿Cómo sé si de verdad mejoré?",
    respuesta: `Con la reevaluación: preguntas nuevas solo de tus temas flojos, comparadas tema por tema con tu simulacro. En la prueba, los dos temas que estaban en 0${NBSP}% llegaron a 100${NBSP}%.`,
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
              <summary className="grid cursor-pointer list-none grid-cols-[40px_minmax(0,1fr)_20px] items-baseline gap-x-0 py-5 select-none sm:grid-cols-[72px_minmax(0,1fr)_24px] sm:py-[26px] [&::-webkit-details-marker]:hidden">
                <span
                  aria-hidden
                  className="cifra text-[18px] text-gris transition-colors duration-200 group-open:text-tinta sm:text-[22px]"
                >
                  {String(i + 1).padStart(2, "0")}.
                </span>
                <span className="text-[18px] leading-[26px] font-medium text-tinta sm:text-[24px] sm:leading-[34px]">
                  {p.pregunta}
                </span>
                {/* + / − propio: la barra vertical se aplana al abrir */}
                <span aria-hidden className="relative h-[26px] self-start sm:h-[34px]">
                  <span className="absolute top-1/2 right-0 h-[1.5px] w-4 -translate-y-1/2 rounded-full bg-tinta" />
                  <span className="absolute top-1/2 right-[7.25px] h-4 w-[1.5px] -translate-y-1/2 rounded-full bg-tinta transition-[scale] duration-[250ms] ease-salida group-open:scale-y-0" />
                </span>
              </summary>
              <p className="max-w-[856px] pr-5 pb-7 pl-10 text-[16px] leading-[26px] text-tinta-2 sm:pr-6 sm:pl-[72px] sm:text-[18px] sm:leading-[30px]">
                {p.respuesta}
              </p>
            </details>
          ))}
        </div>
      </div>
    </Aparecer>
  );
}
