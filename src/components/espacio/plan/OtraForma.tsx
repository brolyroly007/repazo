"use client";

import { useId } from "react";
import type { Repaso } from "@/lib/esquemas";
import { Icono, Rotulo } from "../../ui";

/* «Explicado de otra forma» (SPEC §9.5): por tema flojo, una hoja de lectura en Literata con
   la nota «Piénsalo así» (el único giro dentro de la app) y los ejemplos que se abren. */

type TemaRepaso = Repaso["temas"][number];

function parrafos(texto: string): string[] {
  return texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

function Ejemplo({ n, planteamiento, solucion }: { n: number; planteamiento: string; solucion: string }) {
  return (
    <details className="group rounded-caja bg-papel transition-colors duration-200 open:bg-papel-2/70">
      <summary className="block cursor-pointer list-none rounded-caja p-4 hover:bg-papel-2/70 [&::-webkit-details-marker]:hidden">
        <span className="flex items-center justify-between gap-3">
          <span className="text-[13px] font-bold leading-5 text-tinta-2">Ejemplo {n}</span>
          <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-semibold leading-5 text-mostaza-oscuro">
            <span className="group-open:hidden">Ver solución</span>
            <span className="hidden group-open:inline">Ocultar</span>
            <Icono nombre="abajo" tamano={16} className="transition-transform duration-200 group-open:rotate-180" />
          </span>
        </span>
        <span className="lectura mt-1 block text-[16px] leading-[1.6] text-tinta">{planteamiento}</span>
      </summary>
      <div className="mx-4 border-t border-linea pb-4 pt-3">
        <p className="lectura whitespace-pre-line text-[16px] leading-[1.65] text-tinta-2">{solucion}</p>
      </div>
    </details>
  );
}

function HojaTema({ t, nombre, porcentaje }: { t: TemaRepaso; nombre: string; porcentaje?: number }) {
  const idTitulo = useId();
  return (
    <article aria-labelledby={idTitulo} className="@container rounded-tarjeta bg-hoja p-6 shadow-hoja sm:p-8">
      <div className="grid gap-6 @min-[46rem]:grid-cols-[minmax(0,1fr)_288px] @min-[46rem]:gap-x-10">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <Rotulo as="h3" color="var(--color-coral-oscuro)">
              <span id={idTitulo}>{nombre}</span>
            </Rotulo>
            {porcentaje !== undefined && (
              <span className="inline-flex h-6 items-center rounded-full bg-coral-suave px-2.5 text-[12px] font-semibold text-coral-oscuro">
                En tu simulacro: {Math.round(porcentaje)}&nbsp;%
              </span>
            )}
          </div>
          <div className="lectura mt-4 max-w-[64ch] space-y-[0.85em] text-tinta">
            {parrafos(t.explicacion).map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>

        <aside className="@min-[46rem]:col-start-2 @min-[46rem]:row-span-2 @min-[46rem]:row-start-1 @min-[46rem]:pt-8">
          <div
            className="max-w-[440px] rounded-tarjeta bg-mostaza-suave p-6 shadow-flotante @min-[46rem]:sticky @min-[46rem]:top-40"
            style={{ rotate: "1.5deg" }}
          >
            <Rotulo color="var(--color-mostaza-oscuro)">Piénsalo así</Rotulo>
            <p className="lectura mt-2 text-[18px] leading-[1.6] text-tinta">{t.analogia}</p>
          </div>
        </aside>

        <div className="min-w-0">
          {t.ejemplos.length > 0 && (
            <div className="space-y-2.5">
              {t.ejemplos.map((e, i) => (
                <Ejemplo key={i} n={i + 1} planteamiento={e.planteamiento} solucion={e.solucion} />
              ))}
            </div>
          )}
          {t.consejo && (
            <p className="mt-5 border-t border-linea pt-4 text-[15px] leading-[22px] text-tinta-2">
              <b className="font-semibold text-tinta">Consejo:</b> {t.consejo}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

export function OtraForma({
  repaso,
  nombre,
  porcentaje,
}: {
  repaso: Repaso;
  nombre: (id: string) => string;
  /** % del tema en el simulacro, si se midió. */
  porcentaje?: (id: string) => number | undefined;
}) {
  return (
    <div className="space-y-5">
      {repaso.temas.map((t) => (
        <HojaTema key={t.tema_id} t={t} nombre={nombre(t.tema_id)} porcentaje={porcentaje?.(t.tema_id)} />
      ))}
    </div>
  );
}
