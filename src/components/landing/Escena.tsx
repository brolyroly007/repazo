"use client";

import Image from "next/image";
import { useRef, useSyncExternalStore } from "react";
import { Subrayado } from "@/components/marca";
import { Icono, cx } from "@/components/ui";
import { CONTENEDOR, ChipVentana, Pildora, SERIFA, Ventana } from "./piezas";
import { useEtapa } from "./progreso";

/*
 * Hero + «Tú escuchas la clase…». La ventana de la app queda fija (sticky) mientras se baja
 * por las dos partes y su contenido cambia por etapas:
 *   0 · apuntes listos (lo que se ve al entrar)
 *   1–3 · la clase se transcribe en vivo, línea por línea
 *   4 · botón «Armar mis apuntes»
 *   5 · apuntes listos otra vez
 * Bajo 1024 px no hay sticky: la ventana va quieta debajo del texto, con los apuntes listos.
 */

const CORTES = [0.16, 0.27, 0.38, 0.52, 0.7] as const;

const consultaAncha = "(min-width: 1024px)";
function suscribirAncho(avisar: () => void) {
  const mq = window.matchMedia(consultaAncha);
  mq.addEventListener("change", avisar);
  return () => mq.removeEventListener("change", avisar);
}
function useAncho(): boolean {
  return useSyncExternalStore(suscribirAncho, () => window.matchMedia(consultaAncha).matches, () => false);
}

/* Líneas de la transcripción en vivo (resumen fiel de la clase de ejemplo). */
const EN_VIVO = [
  { t: "0:00", x: "Hoy vemos oferta, demanda y cómo se forma el precio de equilibrio." },
  { t: "0:14", x: "Esto entra sí o sí en el parcial." },
  { t: "0:32", x: "La demanda relaciona el precio con la cantidad que se quiere y se puede comprar." },
  { t: "0:51", x: "Si el precio sube, la cantidad demandada baja: pendiente negativa." },
  { t: "1:20", x: "Moverse sobre la curva no es lo mismo que desplazar la curva…" },
];

const APUNTES = [
  {
    tema: "Demanda y movimiento sobre la curva",
    puntos: ["Si el precio sube, la cantidad demandada baja.", "Cambia el precio → te mueves sobre la curva."],
  },
  {
    tema: "Determinantes que desplazan la demanda",
    puntos: ["Ingreso, gustos, precios de otros bienes, expectativas.", "Cambia otra cosa → la curva se desplaza."],
  },
  {
    tema: "Equilibrio",
    puntos: ["Donde se cruzan la oferta y la demanda.", "Precio arriba: excedente. Precio abajo: escasez."],
  },
];

function Apuntes() {
  return (
    <div className="l-fundir space-y-3.5">
      {APUNTES.map((a) => (
        <div key={a.tema}>
          <p className="text-[12.5px] font-semibold text-tinta">{a.tema}</p>
          <ul className="mt-1 space-y-0.5">
            {a.puntos.map((p, i) => (
              <li key={p} className={cx("text-[12px] leading-[1.5]", i === 0 ? "text-tinta-2" : "pl-3 text-gris")}>
                {i === 0 ? "• " : "– "}
                {p}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <div className="rounded-lg bg-mostaza-suave px-3 py-2 sm:mr-[70px] lg:mr-[96px]">
        <p className="text-[12px] font-semibold text-mostaza-oscuro">Para recordar</p>
        <p className="text-[12px] leading-[1.5] text-tinta-2">
          Moverse sobre la curva vs. desplazarla: el profesor dijo que entra en el parcial.
        </p>
      </div>
    </div>
  );
}

function EnVivo({ lineas }: { lineas: number }) {
  return (
    <ul className="space-y-2">
      {EN_VIVO.slice(0, lineas).map((l, i) => (
        <li key={l.t} className="l-fundir flex gap-2.5 text-[12.5px] leading-[1.5] text-tinta-2">
          <span className="w-8 shrink-0 text-[11px] leading-[19px] text-gris tabular-nums">{l.t}</span>
          <span>
            {l.x}
            {i === lineas - 1 && <span className="l-cursor ml-0.5 inline-block h-[13px] w-px translate-y-[2px] bg-tinta" />}
          </span>
        </li>
      ))}
    </ul>
  );
}

function PieVentana({ etapa }: { etapa: number }) {
  if (etapa >= 1 && etapa <= 3) {
    return (
      <span className="l-fundir inline-flex h-9 items-center gap-2 rounded-full border border-[rgb(30_26_22/0.1)] bg-white px-4 text-[12.5px] text-tinta-2 shadow-suave">
        <span className="flex h-3.5 items-end gap-[2px]" aria-hidden>
          {[9, 14, 7, 12].map((h, i) => (
            <span key={i} className="w-[3px] rounded-full bg-tinta" style={{ height: h }} />
          ))}
        </span>
        Transcribiendo
      </span>
    );
  }
  if (etapa === 4) {
    return (
      <span className="l-fundir inline-flex h-9 items-center gap-2 rounded-full bg-tinta px-4 text-[12.5px] font-medium text-hoja shadow-boton">
        <Icono nombre="chispa" tamano={14} />
        Armar mis apuntes
      </span>
    );
  }
  return (
    <span className="l-fundir inline-flex h-9 items-center rounded-full border border-[rgb(30_26_22/0.1)] bg-white p-1 text-[12px] shadow-suave">
      <span className="px-3 text-gris">Transcripción</span>
      <span className="rounded-full bg-papel-2 px-3 py-1 font-medium text-tinta">Apuntes</span>
    </span>
  );
}

function VentanaClase({ etapa }: { etapa: number }) {
  const lineas = etapa === 1 ? 2 : etapa === 2 ? 4 : 5;
  return (
    <Ventana className="relative flex h-[560px] w-full flex-col sm:h-[600px]">
      <div className="px-6 pt-3">
        <p className={cx(SERIFA, "text-[24px] leading-tight")}>Microeconomía · Clase 4</p>
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          <ChipVentana>
            <Icono nombre="calendario" tamano={12} /> Hoy
          </ChipVentana>
          <ChipVentana>Examen jue 17</ChipVentana>
          {(etapa === 0 || etapa === 5) && <ChipVentana className="l-fundir">7 temas</ChipVentana>}
        </div>
      </div>
      <div className="mt-5 flex-1 overflow-hidden px-6">
        {etapa === 0 || etapa === 5 ? <Apuntes key={etapa} /> : etapa === 4 ? <EnVivo lineas={5} /> : <EnVivo lineas={lineas} />}
      </div>
      <div className="flex justify-center pt-2 pb-5">
        <PieVentana etapa={etapa} />
      </div>
    </Ventana>
  );
}

/** Fondo del hero: bloques de color y fotos detrás de la ventana (solo arriba). */
function Collage() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute top-[14%] left-[2%] h-[56%] w-[30%] bg-mostaza" />
      <div className="absolute right-[-6%] top-0 h-[64%] w-[46%] overflow-hidden">
        <Image src="/video/repaso.webp" alt="" fill sizes="420px" className="object-cover object-[70%_40%]" preload />
      </div>
      <div className="absolute bottom-[4%] left-[8%] h-[36%] w-[48%] overflow-hidden">
        <Image src="/video/aula.webp" alt="" fill sizes="420px" className="object-cover object-[20%_60%]" />
      </div>
      <p className="absolute right-[-2%] bottom-[-2%] font-lectura text-[180px] leading-none text-[rgb(30_26_22/0.07)]">
        17
      </p>
    </div>
  );
}

/** La grabación de la clase, encima del borde de la ventana (como una videollamada). */
function Grabacion() {
  return (
    <div className="absolute right-[-12px] bottom-[-34px] hidden w-[120px] sm:block overflow-hidden rounded-[16px] border-[4px] border-tinta bg-tinta shadow-alta sm:right-[-44px] sm:w-[150px] lg:right-[-64px] lg:bottom-[-40px] lg:w-[168px]">
      <div className="relative aspect-[3/4]">
        <Image src="/video/aula.webp" alt="" fill sizes="170px" className="object-cover object-[18%_55%]" />
        <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-tinta/75 px-2 py-0.5 text-[10.5px] font-medium text-hoja">
          <span className="size-1.5 rounded-full bg-coral" /> REC 12:41
        </span>
      </div>
      <div className="flex justify-center gap-1.5 py-1.5">
        <span className="grid size-5 place-items-center rounded-full bg-white/15 text-hoja">
          <Icono nombre="microfono" tamano={11} />
        </span>
        <span className="grid size-5 place-items-center rounded-full bg-coral text-hoja">
          <Icono nombre="pausa" tamano={10} />
        </span>
      </div>
    </div>
  );
}

const FILAS = [
  { icono: "microfono", texto: "Graba el audio de tu clase virtual o del salón, sin instalar nada" },
  { icono: "candado", texto: "Sin cuenta: tus clases se guardan solo en tu navegador" },
  { icono: "check", texto: "Funciona con grabaciones, PDF, PowerPoint, Word y fotos de la pizarra" },
] as const;

export function Escena() {
  const ref = useRef<HTMLDivElement>(null);
  const ancho = useAncho();
  const etapaScroll = useEtapa(ref, CORTES, "fija");
  const etapa = ancho ? etapaScroll : 0;

  return (
    <div ref={ref} className={cx(CONTENEDOR, "relative lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-16")}>
      {/* Líneas punteadas del borde, como un cuaderno */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-5 border-l border-dashed border-[rgb(30_26_22/0.1)] sm:left-8 lg:left-10" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-5 border-r border-dashed border-[rgb(30_26_22/0.1)] sm:right-8 lg:right-10" />

      {/* Hero */}
      <section aria-label="Repazo" className="relative pt-32 pb-12 sm:pt-36 lg:col-start-1 lg:row-start-1 lg:flex lg:min-h-[100svh] lg:flex-col lg:justify-center lg:pt-24 lg:pb-24">
        <a
          href="#equipo"
          className="inline-flex w-fit items-center gap-2 rounded-full py-1 pr-2 text-[13px] text-tinta-2 transition-colors hover:text-tinta"
        >
          <span className="rounded-full bg-mostaza-medio px-2 py-0.5 text-[11.5px] font-semibold text-mostaza-oscuro">Nuevo</span>
          Siete agentes, un solo repaso
          <Icono nombre="flecha" tamano={14} />
        </a>
        <h1 className={cx(SERIFA, "mt-6 text-[44px] leading-[1.04] sm:text-[60px] xl:text-[72px]")}>
          El repaso de tu clase, listo para el{" "}
          <Subrayado color="#E5A436" forma={1} grosor={7} retraso={500}>
            examen
          </Subrayado>
        </h1>
        <p className="mt-7 text-[17px] leading-[1.5] text-tinta-2">
          Apuntes, simulacro y plan de estudio.
          <br />
          Hechos por siete agentes a partir de tu clase.
        </p>
        <div className="mt-8">
          <Pildora href="/app" tono="petroleo" grande flecha>
            Empezar mi repaso
          </Pildora>
        </div>
        <p className="mt-5 flex items-center gap-2 text-[12.5px] text-gris">
          <Icono nombre="check" tamano={14} /> Sin cuenta · Para colegio, instituto y universidad
        </p>
      </section>

      {/* Columna de la ventana: fija mientras se baja por el hero y la parte siguiente */}
      <div className="relative pb-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:pb-[10vh]">
        <div className="relative h-[620px] overflow-x-clip sm:h-[680px] lg:absolute lg:overflow-visible lg:inset-x-[-40px] lg:top-[70px] lg:h-[720px]">
          <Collage />
        </div>
        <div
          className="absolute inset-x-6 top-10 sm:inset-x-14 lg:sticky lg:inset-x-auto lg:top-[max(88px,calc(50svh-300px))] lg:mx-auto lg:mt-[120px] lg:w-[min(100%,480px)]"
          style={{ transformOrigin: "50% 0" }}
        >
          <VentanaClase etapa={etapa} />
          <Grabacion />
        </div>
      </div>

      {/* Tú escuchas la clase… */}
      <section
        id="como-funciona"
        aria-label="Cómo funciona"
        className="relative scroll-mt-24 pt-10 pb-20 lg:col-start-1 lg:row-start-2 lg:flex lg:min-h-[115svh] lg:flex-col lg:justify-center lg:pt-0 lg:pb-[10vh]"
      >
        <h2 className={cx(SERIFA, "text-[36px] leading-[1.08] sm:text-[44px] xl:text-[52px]")}>
          Tú escuchas la clase.
          <br />
          Los apuntes se arman solos.
        </h2>
        <ul className="mt-10 border-t border-dashed border-[rgb(30_26_22/0.14)]">
          {FILAS.map((f) => (
            <li key={f.texto} className="flex items-center gap-4 border-b border-dashed border-[rgb(30_26_22/0.14)] py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-tinta/70 text-tinta">
                <Icono nombre={f.icono} tamano={17} />
              </span>
              <span className="text-[14.5px] leading-snug text-tinta-2">{f.texto}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
