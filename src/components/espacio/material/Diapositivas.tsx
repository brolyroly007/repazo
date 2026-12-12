"use client";

import type { Analisis, Diapositiva } from "@/lib/esquemas";
import type { Clase } from "@/lib/tipos";
import { AGENTES, ORDEN_AGENTES } from "../../agentes";
import { cx } from "../../ui";

/*
 * Diapositivas: miniaturas 16:9 con su «Qué decir». La portada va en tinta a todo el
 * ancho; las interiores llevan una franja del color de su tema (los colores del equipo, con
 * el Examinador en pizarra, nada morado) y el cierre va en mostaza suave. Las letras se miden con el
 * ancho de cada miniatura (cqw), así se leen igual en una columna o en dos. Van en 2 columnas solo
 * con el panel de 56rem (896 px) o más: más angostas, sus viñetas quedaban en 12 px junto a una
 * nota de 16 y la diapositiva se leía peor que su nota.
 */

/** Color de cada tema: los del equipo en orden, para que cada tema tenga el suyo. */
export function colorTema(i: number): { color: string; oscuro: string } {
  const a = AGENTES[ORDEN_AGENTES[((i % ORDEN_AGENTES.length) + ORDEN_AGENTES.length) % ORDEN_AGENTES.length]];
  return { color: a.color, oscuro: a.oscuro };
}

const HOVER =
  "transition-[translate,box-shadow] duration-300 ease-rebote hover:-translate-y-1 hover:shadow-elevada motion-reduce:hover:translate-y-0";

function Numero({ n, claro }: { n: number; claro?: boolean }) {
  return (
    <span
      aria-hidden
      className={cx(
        "cifra absolute right-[3.5%] bottom-[5%] text-[length:clamp(10px,1.7cqw,13px)]",
        claro ? "text-sobre-tinta-2" : "text-gris",
      )}
    >
      {n}
    </span>
  );
}

function Portada({
  d,
  curso,
  n,
  temas,
  quieta,
}: {
  d: Diapositiva;
  curso: string;
  n: number;
  temas: number;
  quieta?: boolean;
}) {
  return (
    <div className={cx("banda-tinta sobre-oscuro @container relative aspect-video overflow-hidden rounded-[10px] shadow-libro", !quieta && HOVER)}>
      <div className="absolute inset-0 flex flex-col justify-end p-[6%]">
        {temas > 0 && (
          // Un punto por tema, en su color: el mismo que lleva la franja de su diapositiva.
          <span aria-hidden className="absolute top-[8%] right-[6%] flex gap-[0.7cqw]">
            {Array.from({ length: temas }, (_, i) => (
              <span key={i} className="block size-[max(6px,1.05cqw)] rounded-full" style={{ background: colorTema(i).color }} />
            ))}
          </span>
        )}
        {curso && (
          <p className="absolute top-[8%] left-[6%] text-[length:clamp(10px,1.7cqw,14px)] leading-none font-bold tracking-[0.08em] text-sobre-tinta-2 uppercase">
            {curso}
          </p>
        )}
        <p className="titulo max-w-[86%] text-[length:clamp(20px,5.3cqw,46px)] leading-[1.06] text-hoja">{d.titulo}</p>
        <span aria-hidden className="mt-[2.6%] block h-1 w-12 shrink-0 rounded-full bg-mostaza" />
        {d.puntos.length > 0 && (
          <p className="mt-[2.4%] line-clamp-2 max-w-[86%] text-[length:clamp(12px,2.4cqw,17px)] leading-[1.45] text-sobre-tinta-2">
            {d.puntos.join(" · ")}
          </p>
        )}
      </div>
      <Numero n={n} claro />
    </div>
  );
}

function Interior({
  d,
  n,
  cierre,
  tema,
  indiceTema,
  quieta,
}: {
  d: Diapositiva;
  n: number;
  cierre: boolean;
  tema?: string;
  indiceTema: number;
  quieta?: boolean;
}) {
  const c = cierre ? { color: "var(--color-mostaza)", oscuro: "var(--color-mostaza-oscuro)" } : colorTema(indiceTema);
  return (
    <div
      className={cx(
        "@container relative aspect-video overflow-hidden rounded-[10px] shadow-libro",
        cierre ? "bg-mostaza-suave" : "bg-hoja",
        !quieta && HOVER,
      )}
    >
      {!cierre && <span aria-hidden className="absolute inset-y-0 left-0 w-[2.5%]" style={{ background: c.color }} />}
      <div className={cx("absolute inset-0 flex flex-col py-[6%] pr-[6%]", cierre ? "pl-[6%]" : "pl-[8%]")}>
        <p
          className="truncate text-[length:clamp(10px,2.1cqw,13px)] leading-[1.3] font-bold tracking-[0.08em] uppercase"
          style={{ color: c.oscuro }}
        >
          {cierre ? "Para no olvidar" : (tema ?? "")}
        </p>
        <p className="titulo mt-[1.8%] line-clamp-2 text-[length:clamp(14px,5.3cqw,27px)] leading-[1.16] text-tinta">
          {d.titulo}
        </p>
        {cierre && <span aria-hidden className="mt-[2.4%] block h-1 w-10 shrink-0 rounded-full bg-mostaza" />}
        <ul className="mt-[3.2%] min-h-0 space-y-[1.4%] overflow-hidden">
          {d.puntos.slice(0, 5).map((p, j) => (
            <li
              key={j}
              className="grid grid-cols-[1.1em_minmax(0,1fr)] items-start text-[length:clamp(12px,3.55cqw,17px)] leading-[1.4] text-tinta-2"
            >
              <span aria-hidden className="mt-[0.6em] block size-[0.3em] rounded-full" style={{ background: c.color }} />
              <span className="line-clamp-2">{p}</span>
            </li>
          ))}
        </ul>
      </div>
      <Numero n={n} />
    </div>
  );
}

export function Diapositivas({ clase, className }: { clase: Clase; className?: string }) {
  const m = clase.material;
  if (!m) return null;
  const temas: Analisis["temas"] = clase.analisis?.temas ?? [];
  const curso = clase.curso?.trim() || clase.analisis?.curso || "";
  const total = m.diapositivas.length;

  return (
    <div className={cx("@container", className)}>
      <ol className="grid grid-cols-1 gap-x-6 gap-y-8 @[56rem]:grid-cols-2">
        {m.diapositivas.map((d, i) => {
          const portada = i === 0;
          const cierre = !portada && i === total - 1 && total > 2;
          const it = temas.findIndex((t) => t.id === d.tema_id);
          return (
            <li key={i} className={cx("min-w-0", portada && "@[56rem]:col-span-2")}>
              <figure>
                {portada ? (
                  <Portada d={d} curso={curso} n={i + 1} temas={temas.length} />
                ) : (
                  <Interior
                    d={d}
                    n={i + 1}
                    cierre={cierre}
                    tema={it >= 0 ? temas[it].nombre : undefined}
                    indiceTema={it >= 0 ? it : i}
                  />
                )}
                <figcaption className={cx("mt-3.5 px-1", portada && "@[56rem]:max-w-[62ch]")}>
                  <span className="sr-only">
                    Diapositiva {i + 1} de {total}.{" "}
                  </span>
                  <span className="block text-[14px] leading-5 font-semibold text-tinta">Qué decir:</span>
                  <span className="lectura mt-1 block text-[15px] leading-[1.6] text-tinta-2">{d.nota}</span>
                </figcaption>
              </figure>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

/** Una sola diapositiva, quieta (la sustentación la muestra en grande). */
export function UnaDiapositiva({ clase, indice }: { clase: Clase; indice: number }) {
  const m = clase.material;
  if (!m || !m.diapositivas[indice]) return null;
  const temas: Analisis["temas"] = clase.analisis?.temas ?? [];
  const curso = clase.curso?.trim() || clase.analisis?.curso || "";
  const total = m.diapositivas.length;
  const d = m.diapositivas[indice];
  if (indice === 0) return <Portada d={d} curso={curso} n={1} temas={temas.length} quieta />;
  const it = temas.findIndex((t) => t.id === d.tema_id);
  return (
    <Interior
      d={d}
      n={indice + 1}
      cierre={indice === total - 1 && total > 2}
      tema={it >= 0 ? temas[it].nombre : undefined}
      indiceTema={it >= 0 ? it : indice}
      quieta
    />
  );
}
