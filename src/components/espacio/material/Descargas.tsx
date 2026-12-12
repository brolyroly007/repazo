"use client";

import { useState } from "react";
import { descargarApuntes, descargarDiapositivas } from "@/lib/cliente/exportar";
import type { Clase } from "@/lib/tipos";
import { cx } from "../../ui";

/*
 * Fichas para llevarse el material. Son seguras: el Word y el PowerPoint se arman en el
 * navegador con lo que ya está guardado, sin llamar a ningún agente.
 */

type Formato = "docx" | "pptx";

const FICHAS: Record<Formato, { texto: string; corto: string; ext: string; franja: string }> = {
  docx: { texto: "Apuntes en Word", corto: "Apuntes", ext: ".docx", franja: "var(--color-cielo)" },
  pptx: { texto: "Diapositivas en PowerPoint", corto: "Diapositivas", ext: ".pptx", franja: "var(--color-coral)" },
};

/** Un documento dibujado de 22×28 con la franja del programa (sin íconos de librería). */
function Documento({ formato }: { formato: Formato }) {
  const franja = FICHAS[formato].franja;
  return (
    <svg aria-hidden viewBox="0 0 22 28" width={22} height={28} className="shrink-0 drop-shadow-[0_1px_1px_rgb(74_46_20/0.18)]">
      <path d="M3 .75h11.2L21.25 7.8V25A2.25 2.25 0 0 1 19 27.25H3A2.25 2.25 0 0 1 .75 25V3A2.25 2.25 0 0 1 3 .75z" fill="#fffdf9" stroke="rgb(30 26 22 / .2)" strokeWidth={1} />
      <path d="M14.2.75V5.6a2.2 2.2 0 0 0 2.2 2.2h4.85" fill="none" stroke="rgb(30 26 22 / .2)" strokeWidth={1} />
      <rect x={0.75} y={9.5} width={20.5} height={5} fill={franja} />
      {formato === "docx" ? (
        <g fill="#ebe2d1">
          <rect x={4} y={17.5} width={14} height={1.6} rx={0.8} />
          <rect x={4} y={20.6} width={11} height={1.6} rx={0.8} />
          <rect x={4} y={23.7} width={12.5} height={1.6} rx={0.8} />
        </g>
      ) : (
        <g>
          <rect x={4} y={17.3} width={14} height={7.6} rx={1.2} fill="#ebe2d1" />
          <rect x={6} y={19.4} width={6} height={1.5} rx={0.75} fill={franja} />
          <rect x={6} y={22} width={9} height={1.2} rx={0.6} fill="#d8ccb6" />
        </g>
      )}
    </svg>
  );
}

function Ficha({
  formato,
  disponible,
  ocupado,
  fallo,
  onClick,
}: {
  formato: Formato;
  disponible: boolean;
  ocupado: boolean;
  fallo: boolean;
  onClick: () => void;
}) {
  const f = FICHAS[formato];
  return (
    // Mientras se arma no se desactiva (así el foco no se pierde): solo ignora el clic.
    <button
      type="button"
      onClick={ocupado ? undefined : onClick}
      disabled={!disponible}
      aria-disabled={ocupado || undefined}
      aria-busy={ocupado || undefined}
      className={cx(
        "group flex min-h-14 min-w-0 items-center gap-2.5 rounded-tarjeta border border-transparent bg-hoja px-3 py-2 text-left shadow-flotante sm:gap-3 sm:px-4",
        "transition-[translate,box-shadow] duration-300 ease-rebote hover:-translate-y-1 hover:shadow-elevada motion-reduce:hover:translate-y-0",
        "aria-disabled:cursor-progress",
        // «Todavía no»: borde punteado y el documento apagado, pero los textos se leen enteros
        // (bajar la opacidad de todo dejaba «Cuando…» en 1,9:1 y parecía un error).
        "disabled:pointer-events-none disabled:border-dashed disabled:border-[rgb(138_90_0/0.32)] disabled:bg-hoja/55 disabled:shadow-none disabled:[&_svg]:opacity-45 disabled:[&_svg]:grayscale",
      )}
    >
      <Documento formato={formato} />
      <span className="min-w-0">
        <span className="sr-only">Descargar </span>
        <span className="block truncate text-[15px] leading-5 font-semibold text-tinta group-disabled:text-tinta-2">
          <span className="sm:hidden">{f.corto}</span>
          <span className="hidden sm:inline">{f.texto}</span>
        </span>
        <span aria-live="polite" className={cx("block text-meta leading-4 text-pretty", fallo ? "font-semibold text-coral-oscuro" : "text-gris")}>
          {ocupado ? (
            "Preparando…"
          ) : fallo ? (
            "No se pudo, prueba otra vez"
          ) : disponible ? (
            f.ext
          ) : (
            // En el celular la ficha mide la mitad: la frase larga se partía en 3 líneas.
            <>
              <span className="sm:hidden">Cuando esté listo</span>
              <span className="max-sm:hidden">Cuando el Redactor termine</span>
            </>
          )}
        </span>
      </span>
    </button>
  );
}

export function Descargas({ clase, className }: { clase: Clase; className?: string }) {
  const [ocupado, setOcupado] = useState<Formato | null>(null);
  const [fallo, setFallo] = useState<Formato | null>(null);

  async function bajar(formato: Formato) {
    setOcupado(formato);
    setFallo(null);
    try {
      if (formato === "docx") await descargarApuntes(clase);
      else await descargarDiapositivas(clase);
    } catch {
      setFallo(formato);
    } finally {
      setOcupado(null);
    }
  }

  return (
    <div className={cx("grid w-full grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:flex-nowrap sm:gap-3", className)}>
      <Ficha
        formato="docx"
        disponible={!!clase.apuntes || !!clase.material}
        ocupado={ocupado === "docx"}
        fallo={fallo === "docx"}
        onClick={() => void bajar("docx")}
      />
      <Ficha
        formato="pptx"
        disponible={!!clase.material}
        ocupado={ocupado === "pptx"}
        fallo={fallo === "pptx"}
        onClick={() => void bajar("pptx")}
      />
    </div>
  );
}
