"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { fechaLegible } from "@/lib/fechas";
import type { Clase } from "@/lib/tipos";
import type { Tema } from "@/lib/esquemas";
import { Boton, Icono, cx } from "../../ui";
import "./infografia.css";

/*
 * Infografía de la clase: una hoja A4 (794×1123) armada en el navegador con lo que ya escribió
 * el equipo (temas del Orquestador, resumen y apuntes del Redactor). No llama a ningún agente.
 * En pantalla la hoja se escala al ancho disponible; al imprimir sale sola y a tamaño real.
 */

const ANCHO = 794;
const ALTO = 1123;

/** Un color por tema, en el orden de la clase (los suaves de Repazo, con su oscuro para el número). */
const TONOS = [
  { fondo: "var(--color-cielo-suave)", fuerte: "var(--color-cielo-oscuro)" },
  { fondo: "var(--color-salvia-suave)", fuerte: "var(--color-salvia-oscuro)" },
  { fondo: "var(--color-coral-suave)", fuerte: "var(--color-coral-oscuro)" },
  {
    fondo: "var(--color-mostaza-suave)",
    fuerte: "var(--color-mostaza-oscuro)",
  },
  { fondo: "var(--color-rosa-suave)", fuerte: "var(--color-rosa-oscuro)" },
  {
    fondo: "var(--color-pizarra-suave)",
    fuerte: "var(--color-pizarra-oscuro)",
  },
  {
    fondo: "var(--color-petroleo-suave)",
    fuerte: "var(--color-petroleo-oscuro)",
  },
];

/** Corta un texto en la última palabra entera antes de `max` caracteres. */
function corto(texto: string, max: number): string {
  const t = texto.trim();
  if (t.length <= max) return t;
  const cortado = t.slice(0, max);
  return `${cortado.slice(0, cortado.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
}

/** La hoja a tamaño real, escalada al ancho de su contenedor (sin cambiar el diseño). */
function HojaEscalada({ children }: { children: React.ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const [escala, setEscala] = useState(1);
  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    const medir = () => setEscala(Math.min(1, el.clientWidth / ANCHO));
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div
      ref={caja}
      className="infografia-caja mx-auto w-full max-w-[794px]"
      style={{ height: ALTO * escala }}
    >
      <div
        className="infografia-escala origin-top-left"
        style={{ width: ANCHO, height: ALTO, transform: `scale(${escala})` }}
      >
        {children}
      </div>
    </div>
  );
}

const sinSuscripcion = () => () => {};

/** La hoja de la infografía (la misma en pantalla y al imprimir). */
function Hoja({ clase, temas }: { clase: Clase; temas: Tema[] }) {
  const a = clase.analisis!;
  const r = clase.material!.resumen;
  const muchos = temas.length > 4;
  // Con un número impar de temas, «Para recordar» ocupa el hueco al lado del último tema y los
  // conceptos van abajo a todo lo ancho; con uno par, van lado a lado al pie de la hoja.
  const impar = temas.length % 2 === 1;
  const compacto = impar || temas.length >= 6;
  const ideasDe = (temaId: string, respaldo: string): string[] => {
    const s = clase.apuntes?.secciones.find((x) => x.tema_id === temaId);
    const ideas = s?.ideas_clave?.length ? s.ideas_clave : [respaldo];
    return ideas
      .slice(0, muchos ? 1 : 2)
      .map((i) => corto(i, muchos ? 92 : 104));
  };
  const conceptos = r.conceptos.slice(0, impar ? 4 : temas.length >= 6 ? 2 : 3);
  const titulo = a.titulo_clase || clase.titulo;
  const curso = a.curso || clase.curso;

  const recordar = (
    <div
      className={cx(
        "flex flex-col rounded-[16px] bg-tinta text-hoja",
        compacto ? "px-5 py-4" : "px-6 py-5",
      )}
    >
      <p className="text-[12px] font-bold tracking-[0.1em] text-mostaza uppercase">
        Para recordar
      </p>
      <p
        className={cx(
          "mt-2.5 font-lectura leading-[1.4]",
          compacto ? "text-[17px]" : "text-[19px]",
        )}
      >
        <span className="bg-[linear-gradient(transparent_58%,rgb(229_164_54/0.55)_58%)] box-decoration-clone">
          {corto(r.para_recordar, compacto ? 130 : 170)}
        </span>
      </p>
      {!compacto && (
        <p className="mt-auto pt-4 text-[12px] leading-4 text-sobre-tinta-2">
          Repasa esto la noche antes del examen.
        </p>
      )}
    </div>
  );

  return (
    <article
      aria-label={`Infografía: ${titulo}`}
      className="flex h-full w-full flex-col overflow-hidden rounded-[6px] bg-hoja text-tinta shadow-hoja"
    >
      {/* Cabecera */}
      <header className="relative overflow-hidden bg-petroleo-oscuro px-12 pt-10 pb-8 text-hoja">
        <svg
          aria-hidden
          viewBox="0 0 200 200"
          className="absolute -top-16 -right-10 size-[260px] opacity-[0.14]"
        >
          <circle
            cx="100"
            cy="100"
            r="96"
            fill="none"
            stroke="#E5A436"
            strokeWidth="14"
          />
          <circle
            cx="100"
            cy="100"
            r="58"
            fill="none"
            stroke="#E5A436"
            strokeWidth="10"
          />
        </svg>
        <p className="text-[13px] font-bold tracking-[0.12em] text-mostaza uppercase">
          {curso}
        </p>
        <h2 className="mt-2.5 max-w-[560px] font-lectura text-[38px] leading-[1.08] font-normal tracking-[-0.02em]">
          {titulo}
        </h2>
        <div className="mt-5 flex flex-wrap gap-2 text-[13px] font-semibold">
          <span className="rounded-full bg-mostaza px-3.5 py-1.5 text-tinta">
            Examen: {fechaLegible(clase.fechaExamen)}
          </span>
          <span className="rounded-full bg-[rgb(255_255_255/0.12)] px-3.5 py-1.5 text-sobre-tinta">
            {temas.length} temas
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-5 px-12 pt-7 pb-6">
        {/* Idea central */}
        <section className="relative rounded-[18px] bg-mostaza-suave px-7 py-5">
          <span
            aria-hidden
            className="absolute top-5 bottom-5 left-0 w-[5px] rounded-r-full bg-mostaza"
          />
          <p className="text-[12px] font-bold tracking-[0.1em] text-mostaza-oscuro uppercase">
            La idea central
          </p>
          <p
            className={cx(
              "mt-2 font-lectura leading-[1.35] tracking-[-0.01em]",
              muchos ? "text-[20px]" : "text-[22px]",
            )}
          >
            {corto(r.idea_central, 230)}
          </p>
        </section>

        {/* Temas */}
        <section>
          <p className="text-[12px] font-bold tracking-[0.1em] text-gris uppercase">
            Los temas de la clase
          </p>
          <ol
            className={cx("mt-3 grid grid-cols-2", muchos ? "gap-3" : "gap-4")}
          >
            {temas.map((t, i) => {
              const tono = TONOS[i % TONOS.length];
              return (
                <li
                  key={t.id}
                  className={cx(
                    "rounded-[16px] px-5",
                    muchos ? "py-3.5" : "py-5",
                  )}
                  style={{ background: tono.fondo }}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="grid size-9 shrink-0 place-items-center rounded-full font-lectura text-[17px] text-hoja"
                      style={{ background: tono.fuerte }}
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 pt-1">
                      <h3 className="text-[16px] leading-[21px] font-bold">
                        {t.nombre}
                      </h3>
                      {t.importancia === "alta" && (
                        <p
                          className="mt-1 text-[11.5px] font-bold tracking-[0.06em] uppercase"
                          style={{ color: tono.fuerte }}
                        >
                          Pesa mucho en el examen
                        </p>
                      )}
                    </div>
                  </div>
                  <ul className="mt-3 space-y-1.5">
                    {ideasDe(t.id, t.descripcion).map((idea, j) => (
                      <li
                        key={j}
                        className="grid grid-cols-[14px_minmax(0,1fr)] text-[13.5px] leading-[19px] text-tinta-2"
                      >
                        <span
                          aria-hidden
                          className="mt-[7px] size-[6px] rounded-full"
                          style={{ background: tono.fuerte }}
                        />
                        {idea}
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
            {impar && <li className="flex [&>div]:flex-1">{recordar}</li>}
          </ol>
        </section>

        {/* Conceptos + para recordar */}
        <section
          className={cx(
            "mt-auto grid gap-4",
            !impar && "grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]",
          )}
        >
          <div className="rounded-[16px] border border-linea-2 px-6 py-5">
            <p className="text-[12px] font-bold tracking-[0.1em] text-gris uppercase">
              Conceptos clave
            </p>
            <dl
              className={cx(
                "mt-3",
                impar ? "grid grid-cols-2 gap-x-6 gap-y-2.5" : "space-y-2.5",
              )}
            >
              {conceptos.map((c) => (
                <div key={c.termino}>
                  <dt className="text-[14px] leading-5 font-bold">
                    {c.termino}
                  </dt>
                  <dd className="text-[13px] leading-[18px] text-tinta-2">
                    {corto(c.definicion, muchos ? 90 : 110)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
          {!impar && recordar}
        </section>
      </div>

      <footer className="flex items-center justify-between border-t border-linea px-12 py-3.5 text-[11.5px] text-gris">
        <span>Hecho con Repazo a partir de tu clase</span>
        <span>{curso}</span>
      </footer>
    </article>
  );
}

export function Infografia({ clase }: { clase: Clase }) {
  const enNavegador = useSyncExternalStore(
    sinSuscripcion,
    () => true,
    () => false,
  );
  if (!clase.analisis || !clase.material) return null;
  const temas = clase.analisis.temas.slice(0, 6);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
        <p className="max-w-[52ch] text-[15px] leading-[22px] text-tinta-2">
          Tu clase en una sola hoja, con los temas, los conceptos y lo que más
          vas a necesitar el día del examen.
        </p>
        <Boton variante="secundario" tamano="sm" onClick={() => window.print()}>
          <Icono nombre="descargar" tamano={16} /> Descargar PDF
        </Boton>
      </div>

      <HojaEscalada>
        <Hoja clase={clase} temas={temas} />
      </HojaEscalada>

      {/* La copia para imprimir cuelga directo del body: ningún marco la mueve ni la corta. */}
      {enNavegador &&
        createPortal(
          <div id="infografia-impresion" aria-hidden>
            <Hoja clase={clase} temas={temas} />
          </div>,
          document.body,
        )}
    </div>
  );
}
