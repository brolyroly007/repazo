"use client";

import { useId, type CSSProperties } from "react";
import type { Examen, Tema } from "@/lib/esquemas";
import { RetratoAgente } from "../../RetratoAgente";
import { Boton, Chip, Cifra, Icono, Rotulo } from "../../ui";

/*
 * Antes de empezar: bloque sólido pizarra con un resplandor cielo, las cifras del
 * examen y el retrato del Examinador. «Empezar ahora» solo arranca el reloj local.
 * Los cortes van por el ancho del panel (@container), no de la ventana.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string>;

const FONDO: ConVariables = {
  backgroundImage:
    "radial-gradient(60% 90% at 100% 0%, rgb(61 143 209 / .35), transparent 70%), radial-gradient(70% 60% at 0% 100%, rgb(30 26 22 / .18), transparent 70%)",
  "--sobre": "var(--color-pizarra-suave)",
};

export function AntesDeEmpezar({
  tipo,
  examen,
  temas,
  onEmpezar,
}: {
  tipo: "simulacro" | "reevaluacion";
  examen: Examen;
  temas: Tema[];
  onEmpezar: () => void;
}) {
  const idTitulo = useId();
  const total = examen.preguntas.length;
  const desarrollo = examen.preguntas.filter((p) => p.tipo === "desarrollo").length;
  const temasIds = [...new Set(examen.preguntas.map((p) => p.tema_id))];
  const nombre = (id: string) => temas.find((t) => t.id === id)?.nombre ?? "Tema";

  return (
    <section
      aria-labelledby={idTitulo}
      className="sobre-oscuro relative overflow-hidden rounded-marco bg-pizarra p-6 text-hoja shadow-flotante sm:p-10 @2xl:grid @2xl:grid-cols-[minmax(0,1fr)_auto] @2xl:items-center @2xl:gap-10"
      style={FONDO}
    >
      <div className="min-w-0">
        <div className="mb-5 @2xl:hidden">
          <RetratoAgente id="examinador" forma="cuadro" tamano={72} encuadre="busto" />
        </div>
        <Rotulo color="var(--color-pizarra-suave)">{tipo === "simulacro" ? "Paso 3 · Simulacro" : "Paso 6 · Reevaluación"}</Rotulo>
        <h2 id={idTitulo} className="titulo mt-2 text-panel text-hoja">
          {examen.titulo}
        </h2>
        {examen.instrucciones && (
          <p className="mt-3 max-w-[60ch] text-[16px] leading-[26px] text-pizarra-suave">{examen.instrucciones}</p>
        )}

        {/* En una sola fila también en el celular: son tres cifras cortas. */}
        <div className="mt-7 flex flex-wrap gap-x-8 gap-y-5 sm:gap-x-10">
          <Cifra claro tamano="l" valor={total} etiqueta={total === 1 ? "pregunta" : "preguntas"} />
          <Cifra claro tamano="l" valor={examen.minutos} etiqueta={examen.minutos === 1 ? "minuto" : "minutos"} />
          {desarrollo > 0 && <Cifra claro tamano="l" valor={desarrollo} etiqueta="de desarrollo" />}
        </div>

        {temasIds.length > 0 && (
          <ul aria-label="Temas que entran" className="mt-6 flex flex-wrap gap-2">
            {temasIds.map((id) => (
              <li key={id}>
                <Chip fondo="rgb(255 253 249 / .12)" color="var(--color-hoja)">
                  {nombre(id)}
                </Chip>
              </li>
            ))}
          </ul>
        )}

        <p className="mt-6 max-w-[56ch] text-[14px] leading-5 text-pizarra-suave">
          El tiempo corre desde que empiezas, aunque cierres la página. Cuando se acaba, se entrega solo.
        </p>
        <Boton variante="acento" tamano="lg" className="mt-6" onClick={onEmpezar}>
          <Icono nombre="reloj" /> Empezar ahora
        </Boton>
      </div>

      <div aria-hidden className="hidden @2xl:block">
        <div className="rotate-[-3deg]">
          <RetratoAgente id="examinador" forma="cuadro" tamano={160} />
        </div>
      </div>
    </section>
  );
}
