"use client";

import { useRef } from "react";
import { cx } from "@/components/ui";
import { Antetitulo, CONTENEDOR, FilaTitulo, Pildora, SERIFA } from "./piezas";
import { useProgreso } from "./progreso";

/*
 * «Para cualquier curso»: una fila de mosaicos con nombres de cursos que corre hacia la
 * izquierda mientras se baja (atada al desplazamiento, no se mueve sola).
 */

const CURSOS = [
  "Microeconomía",
  "Cálculo",
  "Anatomía",
  "Derecho civil",
  "Contabilidad",
  "Historia",
  "Química",
  "Programación",
  "Estadística",
  "Biología",
  "Psicología",
  "Física",
];

export function Cursos() {
  const ref = useRef<HTMLElement>(null);
  useProgreso(ref, "pasa");

  return (
    <section ref={ref} aria-label="Para cualquier curso" className="overflow-hidden bg-papel py-20 md:py-32">
      <div className={CONTENEDOR}>
        <Antetitulo>Para todos tus cursos</Antetitulo>
        <h2 className={cx(SERIFA, "mt-2 max-w-[900px] text-[44px] leading-[1.02] sm:text-[64px] lg:text-[76px]")}>
          Úsalo en cualquier curso
        </h2>
        <div className="mt-7">
          <Pildora href="/app" flecha>
            Empezar mi repaso
          </Pildora>
        </div>
        <div className="mt-16">
          <FilaTitulo titulo="Sin plantillas ni configuraciones.">
            El material sale de lo que dijo tu profesor y de los archivos que te dejaron, sea cual sea el curso.
          </FilaTitulo>
        </div>
      </div>

      <div className="mt-14" aria-hidden>
        <ul className="flex w-max gap-3" style={{ transform: "translateX(calc(var(--p, 0) * -38%))" }}>
          {[...CURSOS, ...CURSOS].map((c, i) => (
            <li
              key={i}
              className={cx(
                "grid h-[84px] shrink-0 place-items-center rounded-[14px] bg-white px-7 shadow-suave",
                i % 3 === 1 ? "h-[96px]" : "",
              )}
            >
              <span className={cx(SERIFA, "text-[22px] whitespace-nowrap")}>{c}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
