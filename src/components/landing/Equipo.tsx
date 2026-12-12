"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import { Icono, cx } from "@/components/ui";
import { PRUEBA } from "@/components/inicio/portada/datos";
import { CONTENEDOR, SERIFA } from "./piezas";
import { useProgreso } from "./progreso";

/*
 * Banda oscura con los siete agentes, en tarjetas de borde fino. Cada tarjeta dice, en primera
 * persona, qué hace ese agente (no son testimonios: son los agentes de Repazo).
 * En pantallas anchas la banda queda fija mientras se baja y la fila corre hacia la izquierda
 * hasta mostrar la última tarjeta (la sección mide el alto de la pantalla + lo que falta
 * recorrer). En el celular la fila se desliza con el dedo.
 */

const AGENTES = [
  {
    id: "orquestador",
    nombre: "Orquestador",
    color: "#17635D",
    frase: "Coordino al equipo y decido qué toca en cada paso de tu repaso.",
  },
  {
    id: "transcriptor",
    nombre: "Transcriptor",
    color: "#EF6F57",
    frase: "Escucho tu clase y la paso a texto, minuto a minuto.",
  },
  {
    id: "lector",
    nombre: "Lector",
    color: "#3D8FD1",
    frase:
      "Leo tus PDF, diapositivas y fotos de la pizarra para que nada quede fuera.",
  },
  {
    id: "redactor",
    nombre: "Redactor",
    color: "#E5A436",
    frase:
      "Ordeno todo en apuntes claros por tema, listos para leer o bajar en Word.",
  },
  {
    id: "examinador",
    nombre: "Examinador",
    color: "#46617D",
    frase: "Te tomo un simulacro con preguntas como las del examen.",
  },
  {
    id: "corrector",
    nombre: "Corrector",
    color: "#4FA67A",
    frase:
      "Reviso tus respuestas y te digo, tema por tema, qué dominas y qué no.",
  },
  {
    id: "planificador",
    nombre: "Planificador",
    color: "#E0699A",
    frase:
      "Agendo sesiones cortas solo con lo que te falta, hasta el día del examen.",
  },
];

export function Equipo() {
  const ref = useRef<HTMLElement>(null);
  const carril = useRef<HTMLUListElement>(null);
  useProgreso(ref, "fija");

  useEffect(() => {
    const medir = () => {
      const s = ref.current;
      const c = carril.current;
      if (!s || !c) return;
      if (!window.matchMedia("(min-width: 1024px)").matches) {
        s.style.removeProperty("height");
        s.style.setProperty("--recorrido", "0px");
        return;
      }
      const izquierda =
        c.getBoundingClientRect().left - s.getBoundingClientRect().left;
      const recorrido = Math.max(
        0,
        c.scrollWidth + izquierda * 2 - window.innerWidth,
      );
      s.style.setProperty("--recorrido", `${recorrido}px`);
      s.style.height = `${window.innerHeight + recorrido}px`;
    };
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, []);

  return (
    <section
      ref={ref}
      id="equipo"
      aria-label="El equipo"
      className="scroll-mt-16 bg-tinta text-hoja"
    >
      <div className="overflow-hidden py-20 md:py-28 lg:sticky lg:top-0 lg:flex lg:h-svh lg:flex-col lg:justify-center lg:py-0">
        <div className={cx(CONTENEDOR, "text-center")}>
          <h2
            className={cx(
              SERIFA,
              "text-[38px] leading-[1.08] text-hoja sm:text-[52px]",
            )}
          >
            Siete agentes,
            <br />
            un solo repaso
          </h2>
          <p className="mt-4 text-[13px] text-balance text-sobre-tinta-2">
            <Icono
              nombre="check"
              tamano={14}
              className="mr-1.5 inline-block -translate-y-px text-mostaza"
            />
            Probado de principio a fin con una clase de ejemplo de{" "}
            {PRUEBA.confirmado.curso}
          </p>
        </div>

        <div className="mt-14 overflow-x-auto px-5 sin-barra sm:px-8 lg:overflow-visible lg:pr-10 lg:pl-[max(2.5rem,calc((100vw-1200px)/2))]">
          <ul ref={carril} className="l-carril flex w-max gap-4 lg:gap-5">
            {AGENTES.map((a) => (
              <li
                key={a.id}
                className="relative flex h-[300px] w-[300px] shrink-0 flex-col border border-white/20 p-6 sm:h-[340px] sm:w-[420px] sm:p-7"
              >
                <p className="flex items-center gap-2 text-[14px] font-semibold text-hoja">
                  <span
                    className="size-2.5 rounded-full"
                    style={{ background: a.color }}
                  />
                  {a.nombre}
                </p>
                <p
                  className={cx(
                    SERIFA,
                    "mt-5 max-w-[250px] text-[21px] leading-[1.25] text-hoja sm:text-[25px]",
                  )}
                >
                  «{a.frase}»
                </p>
                <div className="mt-auto">
                  <p className="text-[12.5px] text-hoja">{a.nombre}</p>
                  <p className="text-[12px] text-sobre-tinta-2">
                    Agente de Repazo
                  </p>
                </div>
                <div
                  className="absolute right-6 bottom-6 size-[96px] overflow-hidden sm:right-7 sm:bottom-7 sm:size-[118px]"
                  style={{ background: a.color }}
                >
                  <Image
                    src={`/agentes/${a.id}.webp`}
                    alt={`${a.nombre}, agente de Repazo`}
                    fill
                    sizes="118px"
                    className="object-cover"
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
