"use client";

import { useRef, type ReactNode } from "react";
import { cx } from "@/components/ui";
import { CONTENEDOR, SERIFA } from "./piezas";
import { useProgreso } from "./progreso";

/*
 * «Hecho para estudiar» en letras enormes, de borde a borde. Al bajar se hunden y se esconden
 * detrás de la banda oscura (empiezan enteras y se van ocultando). En la banda, todo lo que
 * Repazo sabe leer, como una fila de logos con cruces en las esquinas de la cuadrícula.
 */

const LINEA = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

/** Hoja con la esquina doblada y una sigla (PDF, PPT, DOC, TXT). */
function Hoja({ sigla }: { sigla: string }) {
  return (
    <svg viewBox="0 0 24 28" className="h-7 w-6" aria-hidden>
      <path d="M4 1.5h11l5.5 5.5v18a1.5 1.5 0 0 1-1.5 1.5H4A1.5 1.5 0 0 1 2.5 25V3A1.5 1.5 0 0 1 4 1.5Z" {...LINEA} />
      <path d="M15 1.5V7h5.5" {...LINEA} />
      <text x="11.5" y="20" textAnchor="middle" fontSize="6.4" fontWeight="700" fill="currentColor" fontFamily="var(--fuente-texto)">
        {sigla}
      </text>
    </svg>
  );
}

const ICONOS: Record<string, ReactNode> = {
  audio: (
    <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
      {[
        [4, 11, 17],
        [8, 7, 21],
        [12, 4, 24],
        [16, 9, 19],
        [20, 6, 22],
        [24, 11, 17],
      ].map(([x, a, z]) => (
        <path key={x} d={`M${x} ${a}v${z - a}`} {...LINEA} strokeWidth={2} />
      ))}
    </svg>
  ),
  video: (
    <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
      <rect x="2.5" y="6.5" width="17" height="15" rx="3" {...LINEA} />
      <path d="M19.5 12l6-3.5v11l-6-3.5" {...LINEA} />
    </svg>
  ),
  vivo: (
    <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
      <rect x="2.5" y="4.5" width="23" height="15" rx="2.5" {...LINEA} />
      <path d="M10 24h8M14 19.5V24" {...LINEA} />
      <circle cx="14" cy="12" r="3" fill="#ef6f57" stroke="none" />
    </svg>
  ),
  texto: <Hoja sigla="TXT" />,
  pdf: <Hoja sigla="PDF" />,
  ppt: <Hoja sigla="PPT" />,
  doc: <Hoja sigla="DOC" />,
  foto: (
    <svg viewBox="0 0 28 28" className="h-7 w-7" aria-hidden>
      <rect x="2.5" y="5.5" width="23" height="17" rx="2.5" {...LINEA} />
      <path d="M2.5 18l6.5-6 5 4.5 3.5-3 8 6.5" {...LINEA} />
      <circle cx="19" cy="10.5" r="1.8" {...LINEA} />
    </svg>
  ),
};

const FORMATOS = [
  { icono: "audio", nombre: "Audio de la clase", detalle: "MP3 · M4A · WAV" },
  { icono: "video", nombre: "Video de la clase", detalle: "MP4 · MOV · WEBM" },
  { icono: "vivo", nombre: "Clase en vivo", detalle: "Pestaña o micrófono" },
  { icono: "texto", nombre: "Texto", detalle: "Pegado o .txt" },
  { icono: "pdf", nombre: "PDF", detalle: "Hasta 24 MB" },
  { icono: "ppt", nombre: "PowerPoint", detalle: ".pptx" },
  { icono: "doc", nombre: "Word", detalle: ".docx" },
  { icono: "foto", nombre: "Fotos de la pizarra", detalle: "JPG · PNG · WEBP" },
];

export function Formatos() {
  const ref = useRef<HTMLElement>(null);
  useProgreso(ref, "pasa");

  return (
    <section ref={ref} aria-label="Lo que puedes subir" className="relative">
      <div className="relative z-0 overflow-hidden pt-6">
        <p
          aria-hidden
          className={cx(SERIFA, "text-center text-[10.2vw] leading-[1.02] whitespace-nowrap text-tinta")}
          style={{ transform: "translateY(calc(clamp(0, var(--p, 0) - 0.3, 0.26) * 3em))" }}
        >
          Hecho para estudiar
        </p>
      </div>

      <div className="relative z-10 bg-tinta py-16 text-hoja md:py-24">
        <div className={CONTENEDOR}>
          <h2 className={cx(SERIFA, "text-center text-[20px] text-sobre-tinta sm:text-[22px]")}>Funciona con lo que ya tienes</h2>
          <div className="relative mx-auto mt-12 max-w-[1080px] md:mt-14">
            <ul className="grid grid-cols-2 gap-y-12 sm:grid-cols-4 sm:gap-y-16">
              {FORMATOS.map((f) => (
                <li key={f.nombre} className="flex flex-col items-center gap-2.5 px-2 text-center">
                  <span className="text-sobre-tinta">{ICONOS[f.icono]}</span>
                  <span className="text-[15px] font-semibold tracking-tight text-hoja sm:text-[16px]">{f.nombre}</span>
                  <span className="-mt-1.5 text-[12px] text-sobre-tinta-2">{f.detalle}</span>
                </li>
              ))}
            </ul>
            {/* Cruces en las esquinas internas de la cuadrícula (entre las dos filas) */}
            <div aria-hidden className="pointer-events-none absolute inset-x-0 top-1/2 hidden -translate-y-1/2 sm:block">
              {[25, 50, 75].map((x) => (
                <span key={x} className="absolute -translate-x-1/2 -translate-y-1/2 text-[18px] leading-none font-light text-white/25" style={{ left: `${x}%` }}>
                  +
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
