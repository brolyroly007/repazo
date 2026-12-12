"use client";

import type { CSSProperties } from "react";
import type { Diagnostico } from "@/lib/esquemas";
import { fechaLegible } from "@/lib/fechas";
import { Aparecer } from "../../movimiento";
import { Marco, Rotulo, cx, plural } from "../../ui";

/*
 * «Tu plan propuesto» y la línea de hitos del cierre.
 * Una línea de nodos: vertical en un panel angosto y horizontal desde @xl (576 px de panel).
 * El trazo entre nodos se dibuja UNA vez, tramo por tramo. La línea punteada es un trazo
 * sólido con una máscara de puntos: así se puede dibujar sin ids ni SVG.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string>;

export interface Nodo {
  titulo: string;
  detalle?: string;
  /** Color del punto (variable CSS o hex). */
  color: string;
}

/** Pausa entre un tramo y el siguiente. */
const PASO_MS = 380;

/**
 * Título de un nodo. Cada tramo («Reevaluación · 6 preguntas») va entero y, si no cabe, se corta
 * en el «·». El «·» va al INICIO del tramo siguiente, en una franja de 12 px (lo que ocupa
 * « · ») que el renglón corre hacia la izquierda (-ml-3) y recorta (overflow-hidden): el
 * tramo que empieza renglón esconde su punto y ninguno queda colgando al final de la línea.
 */
function TituloNodo({ titulo }: { titulo: string }) {
  const partes = titulo.split(" · ");
  const clase = "text-[15px] leading-[22px] font-semibold text-tinta";
  if (partes.length === 1) return <p className={clase}>{titulo}</p>;
  return (
    <p className={cx("overflow-hidden", clase)}>
      <span className="-ml-3 flex flex-wrap">
        {partes.map((parte, j) => (
          <span key={j} className="relative pl-3 whitespace-nowrap">
            {j > 0 && <span className="absolute inset-y-0 left-0 w-3 text-center">{" · "}</span>}
            {parte}
          </span>
        ))}
      </span>
    </p>
  );
}

export function LineaNodos({
  nodos,
  linea,
  punteada,
  etiqueta,
  className,
}: {
  nodos: Nodo[];
  /** Color del trazo. */
  linea: string;
  punteada?: boolean;
  etiqueta?: string;
  className?: string;
}) {
  const n = nodos.length;
  const columnas: CSSProperties = { gridTemplateColumns: `repeat(${Math.max(1, n)}, minmax(0, 1fr))` };
  return (
    <ol
      aria-label={etiqueta}
      className={cx("@xl:grid @xl:gap-x-4", className)}
      style={columnas}
    >
      {nodos.map((nodo, i) => {
        const ultimo = i === n - 1;
        const tramo: ConVariables = { background: linea, "--retraso": `${200 + i * PASO_MS}ms` };
        const punto: ConVariables = { background: nodo.color, "--retraso": `${120 + i * PASO_MS}ms` };
        return (
          <li key={i} className={cx("relative pl-7 @xl:pt-7 @xl:pl-0", !ultimo && "pb-6 @xl:pb-0")}>
            {!ultimo && (
              <span
                aria-hidden
                className={cx(
                  "absolute overflow-hidden rounded-full",
                  // Vertical: del centro de este punto al del siguiente.
                  "top-[11px] -bottom-[11px] left-[4.5px] w-[3px]",
                  // Horizontal: del centro de este punto al del siguiente, cruzando el hueco de 16 px (gap-x-4).
                  "@xl:top-[4.5px] @xl:bottom-auto @xl:left-[6px] @xl:h-[3px] @xl:w-[calc(100%+16px)]",
                  punteada &&
                    "rounded-none [mask-image:radial-gradient(circle,#000_1.45px,transparent_1.75px)] [mask-size:3px_8px] [mask-repeat:repeat-y] @xl:[mask-size:8px_3px] @xl:[mask-repeat:repeat-x]",
                )}
              >
                {/*
                  El trazo entra deslizándose dentro de su recorte, UNA vez. La animación es la
                  misma en las dos orientaciones (solo cambia la dirección, con variables): si el
                  ancho del panel cruza el corte, no se reinicia ni se queda sin dibujar.
                */}
                <span
                  className="block size-full animate-desapilar [--desde-x:0px] [--desde-y:-101%] @xl:[--desde-x:-101%] @xl:[--desde-y:0px]"
                  style={tramo}
                />
              </span>
            )}
            <span
              aria-hidden
              className="absolute top-[5px] left-0 z-[1] size-3 animate-pop rounded-full shadow-[0_0_0_3px_rgb(255_253_249/0.75)] @xl:top-0"
              style={punto}
            />
            <TituloNodo titulo={nodo.titulo} />
            {nodo.detalle && <p className="mt-0.5 text-[14px] leading-5 text-gris">{nodo.detalle}</p>}
          </li>
        );
      })}
    </ol>
  );
}

export function PlanPropuesto({ diagnostico: d, className }: { diagnostico: Diagnostico; className?: string }) {
  const sesiones = d.sesiones;
  const duraciones = new Set(sesiones.map((s) => s.duracion_min));
  const totalMin = sesiones.reduce((s, x) => s + x.duracion_min, 0);
  const n = d.reevaluacion.numero_preguntas;
  const resumen =
    sesiones.length === 0
      ? "Solo una reevaluación de lo que falló."
      : duraciones.size === 1
        ? `${plural(sesiones.length, "sesión", "sesiones")} de ${sesiones[0].duracion_min} min y una reevaluación.`
        : `${plural(sesiones.length, "sesión", "sesiones")} (${totalMin} min en total) y una reevaluación.`;

  const nodos: Nodo[] = [
    ...sesiones.map((s, i) => ({
      titulo: `Sesión ${i + 1} · ${s.duracion_min} min`,
      detalle: s.titulo,
      color: "var(--color-rosa)",
    })),
    {
      titulo: n > 0 ? `Reevaluación · ${plural(n, "pregunta", "preguntas")}` : "Reevaluación",
      detalle: d.reevaluacion.fecha ? fechaLegible(d.reevaluacion.fecha) : undefined,
      color: "var(--color-pizarra)",
    },
  ];

  return (
    <Marco as="section" diagonal tono="var(--color-rosa-suave)" className={cx("p-6 sm:p-8", className)} aria-label="Tu plan propuesto">
      <Rotulo color="var(--color-rosa-oscuro)">Tu plan propuesto</Rotulo>
      <h3 className="titulo mt-1.5 text-tarjeta text-tinta">{resumen}</h3>
      <Aparecer className="mt-6">
        <LineaNodos nodos={nodos} linea="var(--color-rosa)" punteada etiqueta="Sesiones y reevaluación, en orden" />
      </Aparecer>
    </Marco>
  );
}
