"use client";

import { useRef } from "react";
import { cx } from "@/components/ui";
import { CONTENEDOR, SERIFA } from "./piezas";
import { useProgreso } from "./progreso";

/*
 * «Hecho para estudiar» en letras enormes que bajan más lento que la página y se esconden
 * detrás de la banda oscura; en la banda, todo lo que Repazo sabe leer.
 */

const FORMATOS = [
  { nombre: "Audio de la clase", marca: "MP3 · M4A · WAV" },
  { nombre: "Video de la clase", marca: "MP4 · MOV · WEBM" },
  { nombre: "Clase en vivo", marca: "Pestaña o micrófono" },
  { nombre: "Texto", marca: "Pegado o .txt" },
  { nombre: "PDF", marca: "Hasta 24 MB" },
  { nombre: "PowerPoint", marca: ".pptx" },
  { nombre: "Word", marca: ".docx" },
  { nombre: "Fotos de la pizarra", marca: "JPG · PNG · WEBP" },
];

export function Formatos() {
  const ref = useRef<HTMLElement>(null);
  useProgreso(ref, "pasa");

  return (
    <section ref={ref} aria-label="Lo que puedes subir" className="relative">
      <div className="relative z-0 overflow-hidden">
        <p
          aria-hidden
          className={cx(SERIFA, "text-center text-[18vw] leading-[0.95] whitespace-nowrap lg:text-[13.5vw]")}
          style={{ transform: "translateY(calc((var(--p, 0) - 0.3) * 22vh))" }}
        >
          Hecho para estudiar
        </p>
      </div>

      <div className="relative z-10 bg-tinta py-16 text-hoja md:py-20">
        <div className={CONTENEDOR}>
          <h2 className={cx(SERIFA, "text-center text-[22px] text-sobre-tinta")}>Funciona con lo que ya tienes</h2>
          <ul className="mt-12 grid grid-cols-2 gap-y-10 sm:grid-cols-4">
            {FORMATOS.map((f, i) => (
                <li key={f.nombre} className="relative flex flex-col items-center text-center">
                  <span className="text-[17px] font-semibold tracking-tight text-hoja">{f.nombre}</span>
                  <span className="mt-1 text-[12px] text-sobre-tinta-2">{f.marca}</span>
                  {/* Cruces entre las celdas, como en una cuadrícula */}
                  {i < 4 && (
                    <span aria-hidden className="absolute -bottom-7 -right-1 hidden text-[14px] leading-none text-white/25 sm:block">
                      +
                    </span>
                  )}
                </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
