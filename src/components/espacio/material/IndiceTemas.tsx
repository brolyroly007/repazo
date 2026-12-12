"use client";

import type { Analisis } from "@/lib/esquemas";
import { RetratoAgente } from "../../RetratoAgente";
import { cx } from "../../ui";

/* Los temas que encontró el Orquestador, como índice numerado, y su nota para el estudiante. */

const IMPORTANCIA = {
  alta: { color: "var(--color-coral)", texto: "Importancia alta" },
  media: { color: "var(--color-mostaza)", texto: "Importancia media" },
  baja: { color: "var(--color-gris)", texto: "Importancia baja" },
} as const;

export function IndiceTemas({ temas, className }: { temas: Analisis["temas"]; className?: string }) {
  const niveles = (["alta", "media", "baja"] as const).filter((n) => temas.some((t) => t.importancia === n));
  // Con el bloque de 34rem (544 px) o más van en 2 columnas que se leen de arriba abajo, con las
  // filas alineadas entre sí (una rejilla, no `columns`: así un nombre de dos líneas empuja también
  // a su vecino). Se mide el bloque, no la pantalla: de 1024 a 1279 los retratos le quitan ancho y
  // en 2 columnas los nombres largos se partían en 3 líneas.
  // Un contenedor no aporta su contenido al ancho de la columna de la cabecera: desde 640, con
  // `w-screen max-w-full` la pide entera (se encoge al espacio que hay) y no queda angosto si la
  // bajada es corta. Bajo 640 no hace falta y ese ancho fijo desbordaría la pantalla.
  const filas = Math.ceil(temas.length / 2);
  return (
    <div className={cx("@container sm:w-screen sm:max-w-full", className)}>
      <ol
        className="@[34rem]:grid @[34rem]:grid-flow-col @[34rem]:grid-cols-2 @[34rem]:gap-x-10"
        style={{ gridTemplateRows: `repeat(${filas}, auto)` }}
      >
        {temas.map((t, i) => {
          const imp = IMPORTANCIA[t.importancia] ?? IMPORTANCIA.media;
          return (
            <li
              key={t.id}
              className="grid grid-cols-[34px_minmax(0,1fr)] items-baseline py-1.5"
              title={t.descripcion}
            >
              <span aria-hidden className="cifra text-[15px] text-gris">
                {String(i + 1).padStart(2, "0")}.
              </span>
              <span className="text-[15px] leading-[22px] font-medium text-tinta">
                {t.nombre}
                <span
                  aria-hidden
                  className="relative -top-px ml-2 inline-block size-2 rounded-full align-middle"
                  style={{ background: imp.color }}
                />
                <span className="sr-only"> ({imp.texto})</span>
              </span>
            </li>
          );
        })}
      </ol>
      {niveles.length > 1 && (
        <p aria-hidden className="mt-2 flex flex-wrap gap-x-4 gap-y-1 pl-[34px] text-meta text-gris">
          {niveles.map((n, i) => (
            <span key={n} className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: IMPORTANCIA[n].color }} />
              {i === 0 ? IMPORTANCIA[n].texto : n}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

/** El mensaje del Orquestador para el estudiante, sobre el color de la cabecera. */
export function NotaOrquestador({ texto, className }: { texto: string; className?: string }) {
  return (
    <div className={cx("flex items-start gap-3 rounded-caja bg-hoja/70 p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.6)]", className)}>
      <RetratoAgente id="orquestador" tamano={28} className="mt-0.5" />
      <div className="min-w-0">
        <p className="text-[13px] leading-4 font-semibold text-petroleo-oscuro">Orquestador</p>
        <p className="mt-1 text-[16px] leading-6 text-tinta-2">{texto}</p>
      </div>
    </div>
  );
}
