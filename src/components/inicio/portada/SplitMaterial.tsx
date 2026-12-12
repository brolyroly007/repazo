import type { CSSProperties } from "react";
import { RetratoAgente } from "@/components/RetratoAgente";
import { Marcador, Subrayado } from "@/components/marca";
import { Aparecer } from "@/components/movimiento";
import { Marco, Rotulo, Tarjeta } from "@/components/ui";
import { CLASE_EJEMPLO } from "@/lib/ejemplo";
import { DocDibujado } from "./DocDibujado";
import { PRUEBA, separarMinuto } from "./datos";

/*
 * Split «Tu clase, convertida en apuntes» (#material).
 * Desde 1024: arte a la izquierda y texto a la derecha. Más angosto: texto arriba y arte abajo.
 * El arte es un recorte del producto: la hoja de la transcripción (con la frase clave pintada),
 * la tarjeta del resumen y una diapositiva, cortadas contra el borde del marco a propósito.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

/** Separación de sección: 64 · 72 · 80 · 88 · 96 · 112, y márgenes de texto 20 · 32 · 40 · 48. */
const SECCION = "px-5 pt-16 sm:px-8 sm:pt-[72px] md:pt-20 lg:px-10 lg:pt-[88px] xl:px-12 xl:pt-24 3xl:pt-28";

/** La frase que el profesor dijo que entra en el parcial: se pinta con el marcador. */
const FRASE_CLAVE =
  "Les aviso desde ya que esto entra sí o sí en el parcial, sobre todo la diferencia entre moverse sobre la curva y desplazar la curva";

const ENTREGABLES = [
  {
    titulo: "Resumen de una página",
    linea: "La idea central, los puntos clave y los conceptos.",
    color: "var(--color-mostaza)",
  },
  {
    titulo: "Apuntes por tema",
    linea: "Con ejemplos, errores comunes y el minuto de la grabación. En Word.",
    color: "var(--color-cielo)",
  },
  {
    titulo: "Diapositivas",
    linea: "Listas para exponer, con lo que dirías en cada una. En PowerPoint.",
    color: "var(--color-coral)",
  },
] as const;

const PUNTOS_RESUMEN = ["Ley de la demanda", "Movimiento vs. desplazamiento", "Qué desplaza la demanda"];

const VINETAS = [
  "Cambia el precio del propio bien: te mueves sobre la curva",
  "Cambia cualquier otra cosa: se desplaza toda la curva",
  "Cantidad demandada no es lo mismo que demanda",
];

function retraso(ms: number): ConVariables {
  return { "--retraso": `${ms}ms` };
}

/**
 * Lo que sigue de la misma clase de ejemplo (texto real de src/lib/ejemplo.ts, sin cifras de la
 * prueba): la hoja se corta abajo, así que el texto tiene que seguir más allá del borde del marco.
 * Sin esto, en los anchos grandes la hoja terminaba en blanco antes del corte.
 */
const PARRAFOS_SIGUIENTES = CLASE_EJEMPLO.texto
  .split(/\n\s*\n/)
  .slice(PRUEBA.confirmado.transcripcion.length, PRUEBA.confirmado.transcripcion.length + 1);

/** Un párrafo de la transcripción con su minuto como chip; en el primero, la frase clave va pintada. */
function Parrafo({ texto, marcar }: { texto: string; marcar: boolean }) {
  const { minuto, texto: cuerpo } = separarMinuto(texto);
  const i = marcar ? cuerpo.indexOf(FRASE_CLAVE) : -1;
  return (
    <p>
      {minuto && (
        <span className="cifra relative -top-[0.1em] mr-[0.45em] inline-flex rounded-[0.4em] bg-coral-suave px-[0.45em] py-[0.18em] text-[0.75em] text-coral-oscuro">
          {minuto}
        </span>
      )}
      {i < 0 ? (
        cuerpo
      ) : (
        <>
          {cuerpo.slice(0, i)}
          <Marcador retraso={500}>{FRASE_CLAVE}</Marcador>
          {cuerpo.slice(i + FRASE_CLAVE.length)}
        </>
      )}
    </p>
  );
}

function ArteMaterial() {
  return (
    <Marco
      tono="var(--color-coral-suave)"
      aria-hidden
      className="@container relative aspect-[4/5] overflow-hidden sm:aspect-[680/600]"
    >
      <div className="absolute inset-0" style={{ fontSize: "clamp(13px, calc(2.1cqw + 1.5px), 17px)" }}>
        {/* Hoja de la transcripción: se corta abajo. Desde 640 mide 44 % (no 60 %) y termina justo
            donde empieza la diapositiva (50 %): así la diapositiva y el resumen tapan su borde, no
            medias palabras. */}
        <div
          className="absolute top-[6%] left-[5%] h-full w-[84%] animate-revelar overflow-hidden rounded-tarjeta bg-hoja p-[1.4em] shadow-hoja sm:top-[8%] sm:left-[6%] sm:w-[44%]"
          style={retraso(0)}
        >
          <div className="flex items-center gap-[0.6em]">
            <span className="block size-[1.8em] shrink-0">
              <RetratoAgente id="transcriptor" forma="ficha" tamano={30} className="rounded-full" />
            </span>
            <span className="text-[0.8em] leading-tight font-semibold text-gris">Tu clase en texto</span>
          </div>
          <div className="lectura texto-clase mt-[1em] text-[1em] leading-[1.65] text-tinta">
            {[...PRUEBA.confirmado.transcripcion, ...PARRAFOS_SIGUIENTES].map((p, n) => (
              <Parrafo key={n} texto={p} marcar={n === 0} />
            ))}
          </div>
        </div>

        {/* Tarjeta del resumen (bajo 640 queda invisible: sin display:none, así su evento no se reinicia) */}
        <Tarjeta
          giro={2}
          className="absolute top-[6%] right-[4%] z-[2] w-[40%] animate-revelar p-[1.1em] max-sm:invisible"
          style={retraso(120)}
        >
          <p className="text-[0.7em] leading-tight font-bold tracking-[0.08em] text-mostaza-oscuro uppercase">
            Resumen de una página
          </p>
          <p className="lectura-grande mt-[0.6em] text-[1em] leading-[1.45] text-tinta">
            El precio de un bien se forma donde la cantidad que la gente quiere comprar es igual a la que los
            productores quieren vender.
          </p>
          <ol className="mt-[0.9em] space-y-[0.35em] border-t border-[rgb(30_26_22/0.09)] pt-[0.75em] text-[0.82em] leading-snug">
            {PUNTOS_RESUMEN.map((t, n) => (
              <li key={t} className="flex gap-[0.6em]">
                <span className="cifra w-[1.3em] shrink-0 pt-[0.1em] text-gris-2">{String(n + 1).padStart(2, "0")}</span>
                <span className="font-semibold text-tinta-2">{t}</span>
              </li>
            ))}
          </ol>
        </Tarjeta>

        {/* Diapositiva: se corta a la derecha (y abajo). Bajo 640 baja al 70 % y pasa por todo
            el ancho de la hoja: tapa líneas enteras del final, no el comienzo de cada línea. */}
        <div
          className="absolute top-[70%] left-[3%] z-[3] aspect-video w-[97%] animate-revelar rounded-[10px] bg-hoja shadow-libro sm:top-[60%] sm:left-1/2 sm:w-[56%]"
          style={{ ...retraso(240), rotate: "-1.5deg" }}
        >
          <span className="absolute inset-y-0 left-0 w-[6%] rounded-l-[10px] bg-coral" />
          <div className="flex h-full flex-col justify-center py-[1em] pr-[1.2em] pl-[calc(6%+1.2em)]">
            <p className="text-[0.7em] leading-tight font-bold tracking-[0.08em] text-coral-oscuro uppercase">
              Movimiento vs. desplazamiento
            </p>
            <p className="titulo mt-[0.35em] text-[1.25em] leading-[1.15] text-tinta">¿Me muevo o se desplaza?</p>
            <ul className="mt-[0.6em] space-y-[0.3em] text-[0.8em] leading-[1.35] text-tinta-2">
              {VINETAS.map((v) => (
                <li key={v} className="flex gap-[0.55em]">
                  <span className="mt-[0.5em] size-[0.4em] shrink-0 rounded-full bg-coral" />
                  <span>{v}</span>
                </li>
              ))}
            </ul>
          </div>
          {/* Insignia del Redactor: llega al final */}
          <span
            className="absolute -top-[1em] -left-[1em] block size-[2.6em] animate-pop rounded-full ring-[3px] ring-hoja max-sm:invisible"
            style={retraso(2200)}
          >
            <RetratoAgente id="redactor" forma="ficha" tamano={42} className="rounded-full" />
          </span>
        </div>
      </div>
    </Marco>
  );
}

export function SplitMaterial() {
  return (
    <Aparecer as="section" id="material" aria-label="Tu clase, convertida en apuntes" className={SECCION}>
      {/* Desde 1024, dos columnas iguales; desde 1280, en proporción 640 : 500. Llenan el contenedor:
          así los bordes coinciden con los de «Tus clases», la prueba real y las preguntas. */}
      <div className="mx-auto grid max-w-contenido gap-10 sm:gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center lg:gap-10 xl:grid-cols-[minmax(0,640fr)_minmax(0,500fr)] xl:gap-14 3xl:gap-[72px]">
        <div className="mx-auto w-full max-w-[680px] lg:mx-0 lg:max-w-none">
          <Rotulo color="var(--color-coral-oscuro)">Clase y material</Rotulo>
          <h2 className="titulo mt-3 text-seccion">
            Tu clase, convertida en <Subrayado color="#EF6F57">apuntes</Subrayado>
          </h2>
          <p className="mt-5 text-bajada text-tinta-2">
            El Transcriptor escucha la grabación y el Lector lee tus PDF y fotos de la pizarra. Con eso, el Redactor
            escribe tu resumen, tus apuntes por tema con el minuto de la clase y diapositivas para exponer.
          </p>
          <ul className="mt-7 space-y-4">
            {ENTREGABLES.map((e) => (
              <li key={e.titulo} className="flex items-start gap-4">
                <DocDibujado color={e.color} className="mt-0.5" />
                <div className="min-w-0">
                  <p className="text-[17px] leading-6 font-semibold text-tinta">{e.titulo}</p>
                  <p className="text-[15px] leading-[22px] text-gris">{e.linea}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Umbral normal de Aparecer (15 %), no `evento` (50 % dentro del 75 % superior): con
            `evento` el arte podía quedarse invisible si se bajaba a saltos (una captura de página completa
            lo dejaba en blanco a 390). El marcador y el pop del Redactor igual esperan a que el
            arte entre en pantalla. */}
        <Aparecer className="-mx-2 sm:mx-auto sm:w-full sm:max-w-[680px] lg:order-first lg:mx-0 lg:max-w-none">
          <ArteMaterial />
        </Aparecer>
      </div>
    </Aparecer>
  );
}
