"use client";

import Image from "next/image";
import { useState } from "react";
import { Icono, cx } from "@/components/ui";
import { CONTENEDOR, Pildora, SERIFA } from "./piezas";

/*
 * Portada de la landing: poco texto, una ilustración grande y tres pasos.
 * Reemplaza a la escena anterior (tarjeta de apuntes + collage de fotos), que tenía demasiada información.
 */

const PASOS = [
  {
    n: 1,
    titulo: "Sube tu clase",
    texto: "Grábala, sube el PDF o una foto de la pizarra.",
    imagen: "/ilustraciones/escolar.webp",
    fondo: "var(--color-petroleo-suave)",
    color: "var(--color-petroleo-oscuro)",
  },
  {
    n: 2,
    titulo: "Practica",
    texto: "Apuntes, simulacro y un plan solo con lo que te falta.",
    imagen: "/ilustraciones/plan.webp",
    fondo: "var(--color-mostaza-suave)",
    color: "var(--color-mostaza-oscuro)",
  },
  {
    n: 3,
    titulo: "Llega listo",
    texto: "Sustenta en voz alta y mira cuánto mejoraste.",
    imagen: "/ilustraciones/listo.webp",
    fondo: "var(--color-coral-suave)",
    color: "var(--color-coral-oscuro)",
  },
] as const;

const BURBUJAS = [
  { texto: "Simulacro · 14/20", icono: "check", clase: "left-[2%] top-[18%] [animation-delay:0s]", tono: "bg-hoja text-tinta" },
  { texto: "Plan en tu calendario", icono: "calendario", clase: "right-[0%] top-[8%] [animation-delay:1.2s]", tono: "bg-mostaza-medio text-mostaza-oscuro" },
  { texto: "Docente en vivo", icono: "microfono", clase: "right-[4%] bottom-[14%] [animation-delay:2.1s]", tono: "bg-coral text-white" },
] as const;

const NIVELES_PORTADA = [
  { id: "colegio", emoji: "🎒", titulo: "Colegio", curso: "Biología · 3.º de secundaria", duda: "no entiendo la fotosíntesis" },
  { id: "instituto", emoji: "🛠️", titulo: "Instituto", curso: "Contabilidad básica · Ciclo 2", duda: "me confundo con el debe y el haber" },
  { id: "universidad", emoji: "🎓", titulo: "Universidad", curso: "Microeconomía · Clase 4", duda: "¿cuándo se desplaza la curva?" },
] as const;

export function Portada() {
  const [nivel, setNivel] = useState<(typeof NIVELES_PORTADA)[number]["id"]>("colegio");
  const ejemplo = NIVELES_PORTADA.find((n) => n.id === nivel) ?? NIVELES_PORTADA[0];
  return (
    <div className="relative isolate overflow-hidden">
      {/* Fondo de colores: manchas suaves con los colores de la marca */}
      <div aria-hidden className="portada-fondo pointer-events-none absolute inset-0 -z-10" />

      <section aria-label="Repazo" className={cx(CONTENEDOR, "grid items-center gap-8 pt-28 pb-10 sm:pt-32 lg:min-h-[88svh] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:pt-24 lg:pb-12")}>
        <div className="relative">
          <a
            href="#como-funciona"
            className="inline-flex items-center gap-2 rounded-full bg-mostaza-medio px-3.5 py-1.5 text-[13px] font-semibold text-mostaza-oscuro transition-colors hover:bg-mostaza"
          >
            <Icono nombre="microfono" tamano={14} /> Nuevo: sustenta en vivo con una docente
            <Icono nombre="flecha" tamano={14} />
          </a>
          <h1 className={cx(SERIFA, "mt-6 text-[42px] leading-[1.05] text-tinta sm:text-[56px] xl:text-[68px]")}>
            Repasa solo lo que <em className="italic text-coral">te falta</em>
          </h1>
          <p className="mt-5 max-w-[440px] text-[18px] leading-[1.5] text-tinta-2">
            Sube tu clase y recibe apuntes, un simulacro y tu plan para el examen.
          </p>

          {/* Selector de nivel: cambia el ejemplo */}
          <div className="mt-7 rounded-[22px] bg-hoja/85 p-4 shadow-suave ring-1 ring-[rgb(30_26_22/0.06)] backdrop-blur sm:max-w-[480px]">
            <div role="radiogroup" aria-label="¿Dónde estudias?" className="flex flex-wrap gap-2">
              {NIVELES_PORTADA.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  role="radio"
                  aria-checked={nivel === n.id}
                  onClick={() => setNivel(n.id)}
                  className={cx(
                    "rounded-full px-3.5 py-1.5 text-[14px] font-semibold transition-colors",
                    nivel === n.id ? "bg-petroleo text-white" : "bg-papel-2 text-tinta-2 hover:bg-papel-3",
                  )}
                >
                  {n.emoji} {n.titulo}
                </button>
              ))}
            </div>
            <p className="mt-3 text-[14px] leading-snug text-tinta-2" aria-live="polite">
              <span className="font-semibold text-tinta">{ejemplo.curso}</span>
              <br />
              «{ejemplo.duda}» → Repazo te arma un repaso solo de eso.
            </p>
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-4">
            <Pildora href="/app" tono="petroleo" grande flecha>
              Empezar mi repaso
            </Pildora>
            <span className="flex items-center gap-2 text-[13px] text-tinta-2">
              <Icono nombre="check" tamano={14} /> Gratis · sin cuenta
            </span>
          </div>
        </div>

        {/* Ilustración protagonista con burbujas que flotan */}
        <div className="relative mx-auto aspect-square w-full max-w-[540px]">
          <div aria-hidden className="absolute inset-[6%] rounded-full bg-[radial-gradient(circle_at_35%_30%,#fffdf9_0%,#fbeed2_55%,#f6dca6_100%)] shadow-[0_40px_80px_-30px_rgb(138_90_0/0.45)]" />
          <Image
            src="/ilustraciones/hero.webp"
            alt="Estudiante con audífonos subiendo su clase desde la laptop"
            width={900}
            height={745}
            priority
            className="portada-flota relative z-10 h-full w-full object-contain p-[4%] drop-shadow-[0_24px_30px_rgb(30_26_22/0.18)]"
          />
          {BURBUJAS.map((b) => (
            <span
              key={b.texto}
              aria-hidden
              className={cx(
                "portada-burbuja absolute z-20 flex items-center gap-2 rounded-full px-3.5 py-2 text-[13px] font-semibold shadow-flotante sm:text-[14px]",
                b.clase,
                b.tono,
              )}
            >
              <Icono nombre={b.icono} tamano={15} />
              {b.texto}
            </span>
          ))}
        </div>
      </section>

      {/* Tres pasos */}
      <section id="como-funciona" aria-label="Cómo funciona" className={cx(CONTENEDOR, "scroll-mt-24 pb-20")}>
        <p className="mb-5 flex items-center gap-2 font-lectura text-[19px] italic text-tinta-2">
          Así de simple, en tres pasos
          <svg aria-hidden width="34" height="26" viewBox="0 0 34 26" fill="none" className="text-coral">
            <path d="M2 4c9-2 20 0 26 9m0 0-1-7m1 7-7-1" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </p>
        <ol className="grid gap-4 sm:grid-cols-3 sm:gap-5">
          {PASOS.map((p, i) => (
            <li
              key={p.n}
              className="group relative flex items-center gap-4 rounded-[22px] bg-hoja/90 p-4 shadow-suave ring-1 ring-[rgb(30_26_22/0.06)] backdrop-blur transition-[translate,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-flotante motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:flex-col sm:items-start sm:p-5"
            >
              <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-[18px] sm:aspect-[4/3] sm:size-auto sm:w-full" style={{ background: p.fondo }}>
                <Image src={p.imagen} alt="" width={400} height={300} className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none" />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2">
                  <span className="grid size-6 place-items-center rounded-full text-[12px] font-bold text-white" style={{ background: p.color }}>
                    {p.n}
                  </span>
                  <span className="text-[18px] font-semibold text-tinta">{p.titulo}</span>
                  {i < PASOS.length - 1 && (
                    <span aria-hidden className="ml-auto hidden text-gris sm:inline">
                      <Icono nombre="flecha" tamano={16} />
                    </span>
                  )}
                </span>
                <span className="mt-1.5 block text-[14.5px] leading-snug text-tinta-2">{p.texto}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
