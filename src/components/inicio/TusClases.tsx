"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { borrarClase, listarClases, useVersionClases } from "@/lib/cliente/almacen";
import { diasEntre, fechaLegible } from "@/lib/fechas";
import { PASOS, type Clase, type Paso } from "@/lib/tipos";
import { AGENTES, AGENTE_DEL_PASO } from "../agentes";
import { resumenClase, type ResumenClase } from "../estadoClase";
import { Aparecer, useHoy } from "../movimiento";
import { RetratoAgente } from "../RetratoAgente";
import { Icono, Rotulo, cx, numeroEs, plural } from "../ui";

/*
 * Estante «Tus clases». Pinta su propia <section id="tus-clases"> y no pinta nada
 * mientras carga (ni en el servidor) ni cuando no hay clases: quien entra por primera vez no ve
 * un bloque vacío. Cada clase es un libro: portada del color de su fase y cuerpo blanco.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const HOJA = "var(--color-hoja)";
const TINTA = "var(--color-tinta)";

/* ---------- Portada según la fase ---------- */

interface Portada {
  /** Última capa del fondo: un color o un degradado. */
  fondo: string;
  /** Color del texto de la portada. */
  texto: string;
  /** Fondo oscuro con texto hoja: lleva un velo abajo para que el texto chico pase AA. */
  oscuro: boolean;
  cifra?: { valor: string; de: string };
  palabra?: string;
  rotulo?: string;
}

/* Los degradados de las portadas con los cortes corridos (15 % → 135 %): el color base claro (#4FA67A,
   #E0699A) queda fuera de la caja, detrás del retrato, y el texto hoja nunca cae sobre él. */
const SALVIA = "linear-gradient(160deg, #2D7350 15%, #4FA67A 135%)";
const ROSA = "linear-gradient(160deg, #B8436F 15%, #E0699A 135%)";
const PIZARRA = "linear-gradient(160deg, #2C3E52, #46617D)";

/** Color de la nota del simulacro: ≥ 14 salvia · ≥ 11 mostaza · el resto coral. */
function colorNota(nota: number): Pick<Portada, "fondo" | "texto" | "oscuro"> {
  if (nota >= 14) return { fondo: "var(--color-salvia-fuerte)", texto: HOJA, oscuro: true };
  if (nota >= 11) return { fondo: "var(--color-mostaza)", texto: TINTA, oscuro: false };
  return { fondo: "var(--color-coral-fuerte)", texto: HOJA, oscuro: true };
}

function sobre20(nota: number | undefined): Pick<Portada, "cifra" | "palabra"> {
  return nota === undefined ? { palabra: "Corregida" } : { cifra: { valor: numeroEs(nota), de: "de 20" } };
}

function portadaDe(r: ResumenClase): Portada {
  switch (r.fase) {
    case "listo":
      return { fondo: SALVIA, texto: HOJA, oscuro: true, ...sobre20(r.notaReevaluacion), rotulo: "Todo listo para el examen" };
    case "refuerzo":
      return {
        fondo: "var(--color-mostaza)",
        texto: TINTA,
        oscuro: false,
        ...sobre20(r.notaReevaluacion),
        rotulo: "Un refuerzo más",
      };
    case "repasar":
      return {
        fondo: "var(--color-coral-fuerte)",
        texto: HOJA,
        oscuro: true,
        ...sobre20(r.notaReevaluacion),
        rotulo: "Repasar de nuevo",
      };
    case "repaso":
    case "reevaluacion_lista":
      return {
        fondo: ROSA,
        texto: HOJA,
        oscuro: true,
        ...(r.sesiones
          ? { cifra: { valor: String(r.sesiones.hechas), de: `de ${r.sesiones.total}` } }
          : { palabra: r.fase === "repaso" ? "Plan listo" : "Por rendir" }),
        rotulo: r.fase === "repaso" ? (r.sesiones ? "sesiones hechas" : undefined) : "Reevaluación por rendir",
      };
    case "corregido":
    case "corrigiendo":
      if (r.notaSimulacro === undefined) {
        return { fondo: "var(--color-salvia-fuerte)", texto: HOJA, oscuro: true, palabra: "Corrigiendo", rotulo: "Simulacro" };
      }
      return { ...colorNota(r.notaSimulacro), ...sobre20(r.notaSimulacro), rotulo: "Simulacro" };
    case "simulacro_listo":
      return { fondo: PIZARRA, texto: HOJA, oscuro: true, palabra: "Simulacro listo" };
    case "preparando":
      return { fondo: "var(--color-petroleo)", texto: HOJA, oscuro: true, palabra: "Preparando" };
    case "error":
      return {
        fondo: "var(--color-coral-suave)",
        texto: "var(--color-coral-oscuro)",
        oscuro: false,
        palabra: "Revisa tu clase",
      };
    default:
      return { fondo: "var(--color-mostaza-suave)", texto: TINTA, oscuro: false, palabra: "Nueva" };
  }
}

/**
 * Capas de la portada: luz arriba a la derecha, velos y el color de la fase.
 * En las oscuras (texto hoja de 12–13 px) la luz es chica y hay velo arriba y abajo: medido en
 * 235, 280, 350 y 392 px de ancho, el rótulo, la línea de abajo y «de 20» quedan en ≥ 4,58:1
 * aunque el curso tenga un nombre largo.
 */
function fondoPortada(p: Portada): string {
  const capas = p.oscuro
    ? [
        "radial-gradient(60% 110% at 100% 0%, rgb(255 255 255 / 0.10), transparent 50%)",
        "linear-gradient(180deg, rgb(30 26 22 / 0.20), transparent 45%)",
        "linear-gradient(0deg, rgb(30 26 22 / 0.30), transparent 70%)",
      ]
    : [
        "radial-gradient(120% 150% at 100% 0%, rgb(255 255 255 / 0.17), transparent 55%)",
        "linear-gradient(0deg, rgb(74 46 20 / 0.07), transparent 60%)",
      ];
  return [...capas, p.fondo].join(", ");
}

/* ---------- Lo que sigue ---------- */

const QUE_ES: Record<Paso, string> = {
  captura: "tu clase",
  material: "tu material",
  simulacro: "tu simulacro",
  diagnostico: "tu diagnóstico",
  repaso: "tu plan de repaso",
  reevaluacion: "tu reevaluación",
};

/** «Siguiente: …» y el paso cuyo agente sale en la portada. */
function siguienteDe(c: Clase, r: ResumenClase): { texto: string; paso: Paso } {
  const conError = PASOS.find((p) => c.pasos[p] === "error");
  if (conError) return { texto: `revisar ${QUE_ES[conError]}`, paso: conError };
  const enCurso = PASOS.find((p) => c.pasos[p] === "en_curso");
  if (enCurso) return { texto: QUE_ES[enCurso], paso: enCurso };
  if (r.fase === "listo") return { texto: "tu examen", paso: "reevaluacion" };
  if (r.fase === "refuerzo") return { texto: "un refuerzo más", paso: "repaso" };
  if (r.fase === "repasar") return { texto: "repasar de nuevo", paso: "repaso" };
  if (r.teToca) return { texto: r.teToca.titulo.replace(/^Te toca:\s*/, ""), paso: r.teToca.paso };
  if (r.fase === "corrigiendo") return { texto: QUE_ES.diagnostico, paso: "diagnostico" };
  const pendiente = PASOS.find((p) => c.pasos[p] !== "listo") ?? "reevaluacion";
  return { texto: QUE_ES[pendiente], paso: pendiente };
}

/** Espacio que no parte la línea. */
const NBSP = "\u00a0";

/**
 * «Examen en 6 días · jueves 17 de diciembre». Sin «hoy» (aún no se sabe), solo la fecha.
 * Si no cabe en una línea, se corta después del «·»: ni la fecha ni «en 6 días» se parten.
 */
function lineaExamen(hoy: string, fecha: string): ReactNode {
  if (!/^\d{4}-\d{2}-\d{2}/.test(fecha)) return "Sin fecha de examen";
  const legible = <span className="whitespace-nowrap">{fechaLegible(fecha)}</span>;
  if (!hoy) return <>Examen el {legible}</>;
  const d = diasEntre(hoy, fecha);
  const cuando =
    d < 0
      ? `El examen ya${NBSP}pasó`
      : d === 0
        ? `Examen${NBSP}hoy`
        : d === 1
          ? `Examen${NBSP}mañana`
          : `Examen en${NBSP}${d}${NBSP}días`;
  return (
    <>
      {cuando}
      {NBSP}· {legible}
    </>
  );
}

/**
 * Baja hasta la sección como lo haría el ancla (respeta su scroll-margin-top). Se mide con
 * offsetTop y no con scrollIntoView: mientras espera para aparecer, la sección está corrida
 * 24 px hacia abajo (translate de Aparecer) y quedaría 24 px más arriba al revelarse.
 */
function bajarHasta(el: HTMLElement) {
  let y = 0;
  for (let n: HTMLElement | null = el; n; n = n.offsetParent as HTMLElement | null) y += n.offsetTop;
  const margen = Number.parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  window.scrollTo({ top: Math.max(0, y - margen) });
}

/** Lleva el foco a «Nueva clase» (cuando se borra la última clase y el estante desaparece). */
function enfocarNuevaClase() {
  document.querySelector<HTMLElement>("#nueva [data-destino-foco]")?.focus();
}

/* ---------- Estante ---------- */

export function TusClases() {
  const version = useVersionClases();
  const hoy = useHoy();
  const [clases, setClases] = useState<Clase[] | null>(null);
  const [porBorrar, setPorBorrar] = useState<string | null>(null);
  // Al borrar una clase, el foco pasa al título del estante (no se pierde en el <body>).
  const titulo = useRef<HTMLHeadingElement>(null);
  // La primera vez que llega la lista ya se miró si había que bajar hasta el estante.
  const yaSeMiroElAncla = useRef(false);

  useEffect(() => {
    let vivo = true;
    listarClases()
      .then((c) => vivo && setClases(c))
      .catch(() => vivo && setClases([]));
    return () => {
      vivo = false;
    };
  }, [version]);

  // «← Tus clases» lleva a /#tus-clases. Si «/» se abre de cero, la sección recién existe después
  // de leer el navegador y Next ya no encuentra el ancla: se baja aquí, una sola vez (el ref
  // sigue en true cuando <Activity> vuelve a mostrar la ruta, y ahí el ancla ya existe).
  useEffect(() => {
    if (!clases || yaSeMiroElAncla.current) return;
    yaSeMiroElAncla.current = true;
    const seccion = document.getElementById("tus-clases");
    if (clases.length > 0 && seccion && window.location.hash === "#tus-clases") bajarHasta(seccion);
  }, [clases]);

  // Mientras carga (y en el servidor) o sin clases: no hay sección.
  if (!clases || clases.length === 0) return null;

  // Si se borra la última, el estante desaparece: el foco pasa a «Nueva clase».
  const quedanOtras = clases.length > 1;

  return (
    <Aparecer
      as="section"
      id="tus-clases"
      aria-label="Tus clases"
      className="w-full px-5 pb-16 pt-4 sm:px-8 sm:pt-6 md:pb-20 lg:px-10 xl:px-12"
    >
      {/* Mismo margen de texto que las secciones de abajo (20 · 32 · 40 · 48), y las
          tarjetas alineadas con el título. */}
      <div className="mx-auto max-w-contenido">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div className="min-w-0">
            <h2 ref={titulo} tabIndex={-1} className="titulo text-seccion">
              Tus clases
            </h2>
            <p className="mt-3 text-[16px] leading-[1.6] text-gris">Vuelve a cualquiera para seguir donde te quedaste.</p>
          </div>
          <p className="flex items-center gap-1.5 text-meta font-medium text-gris">
            <Icono nombre="candado" tamano={15} />
            {plural(clases.length, "clase", "clases")} en este navegador
          </p>
        </div>

        <ul
          className={cx(
            // 390: estante que se desliza (asoma la siguiente); desde 640, rejilla de filas parejas.
            // El estante deja 80 px abajo para que no se corte la sombra (y los devuelve con -mb).
            "-mx-5 -mb-14 mt-8 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 pb-20 pt-2 sin-barra",
            "sm:mx-0 sm:mb-0 sm:mt-10 sm:grid sm:auto-rows-fr sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 sm:pt-0",
            // Con 4 clases, 3 columnas dejarían una sola abajo: 2 × 2 en 1024 y una fila de 4 desde 1280.
            clases.length === 4 ? "lg:grid-cols-2 xl:grid-cols-4" : "lg:grid-cols-3 2xl:grid-cols-4",
          )}
        >
          {clases.map((c, i) => (
            <FichaClase
              key={c.id}
              clase={c}
              hoy={hoy}
              indice={i}
              confirmando={porBorrar === c.id}
              onConfirmar={(si) => setPorBorrar(si ? c.id : null)}
              alBorrar={() => (quedanOtras ? titulo.current?.focus() : enfocarNuevaClase())}
            />
          ))}
        </ul>
      </div>
    </Aparecer>
  );
}

/* ---------- Una clase ---------- */

function FichaClase({
  clase: c,
  hoy,
  indice,
  confirmando,
  onConfirmar,
  alBorrar,
}: {
  clase: Clase;
  hoy: string;
  indice: number;
  confirmando: boolean;
  onConfirmar: (si: boolean) => void;
  alBorrar: () => void;
}) {
  const r = resumenClase(c);
  const portada = portadaDe(r);
  const sig = siguienteDe(c, r);
  const agente = AGENTE_DEL_PASO[sig.paso];
  const listos = PASOS.filter((p) => c.pasos[p] === "listo").length;
  const botonBorrar = useRef<HTMLButtonElement>(null);
  const botonNo = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (confirmando) botonNo.current?.focus();
  }, [confirmando]);

  function cancelar() {
    onConfirmar(false);
    botonBorrar.current?.focus();
  }

  function alTeclear(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") {
      e.preventDefault();
      cancelar();
    }
  }

  const estiloFila: ConVariables = { "--retraso": `${Math.min(indice, 7) * 90}ms` };

  return (
    <li className="flex w-[280px] shrink-0 snap-start animate-aparecer sm:w-auto" style={estiloFila}>
      {/* El movimiento al pasar el mouse va en un envoltorio (la fila ya anima `translate`). */}
      <div
        className={cx(
          "group relative flex w-full transition-[translate] duration-300 ease-rebote",
          !confirmando && "hover:-translate-y-1.5 motion-reduce:hover:translate-y-0",
        )}
      >
        <Link
          href={`/clase/${c.id}`}
          // Mientras se confirma el borrado, la confirmación tapa el cuerpo: el enlace sale del orden del foco.
          inert={confirmando}
          className={cx(
            "flex w-full flex-col rounded-tarjeta bg-hoja shadow-flotante transition-shadow duration-300 ease-salida",
            !confirmando && "group-hover:shadow-elevada",
          )}
        >
          {/* Portada */}
          <div
            className="relative flex h-[120px] flex-col justify-between overflow-hidden rounded-t-tarjeta p-4 shadow-[inset_0_-1px_0_rgb(30_26_22/0.08)] sm:h-32"
            style={{ background: fondoPortada(portada), color: portada.texto }}
          >
            <Rotulo color={portada.texto} className="truncate pr-10">
              {r.curso}
            </Rotulo>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                {portada.cifra ? (
                  <p className="cifra whitespace-nowrap text-[60px] leading-[0.84]">
                    {portada.cifra.valor}
                    {/* El espacio va dentro del texto chico (no solo como margen): así el nombre del
                        enlace se lee «20 de 20» y no «20de 20». */}
                    <span className="ml-0.5 text-[19px] font-semibold tracking-normal">{` ${portada.cifra.de}`}</span>
                  </p>
                ) : (
                  <p className="titulo text-[26px] leading-[1.05]">{portada.palabra}</p>
                )}
                {portada.rotulo && (
                  <p className="mt-1.5 truncate text-[13px] font-semibold leading-4">{portada.rotulo}</p>
                )}
              </div>
              <span
                aria-hidden
                className="shrink-0 rounded-full bg-hoja/85 p-[3px] shadow-[0_8px_16px_-8px_rgb(30_26_22/0.5)]"
              >
                <RetratoAgente
                  id={agente}
                  tamano={40}
                  listo={r.fase === "listo"}
                  error={r.fase === "error"}
                />
              </span>
            </div>
          </div>

          {/* Cuerpo */}
          <div className="flex flex-1 flex-col p-[18px]">
            <p className="titulo line-clamp-2 text-[18px] leading-6 text-tinta">{r.titulo}</p>
            <p className="mt-1.5 text-[14px] leading-5 text-gris">{lineaExamen(hoy, c.fechaExamen)}</p>
            <div className="mt-auto pt-5">
              <div aria-hidden className="flex gap-1">
                {PASOS.map((p) => (
                  <span
                    key={p}
                    className="h-1.5 flex-1 rounded-full"
                    style={{
                      background:
                        c.pasos[p] === "listo"
                          ? AGENTES[AGENTE_DEL_PASO[p]].color
                          : c.pasos[p] === "error"
                            ? "var(--color-coral-oscuro)"
                            : "var(--color-papel-3)",
                    }}
                  />
                ))}
              </div>
              <p className="mt-3 flex items-baseline justify-between gap-3 text-[14px] leading-5">
                <span className="min-w-0 truncate font-semibold text-tinta">Siguiente: {sig.texto}</span>
                <span className="shrink-0 text-gris">
                  {listos} de 6<span className="sr-only"> pasos listos</span>
                </span>
              </p>
            </div>
          </div>
        </Link>

        <button
          ref={botonBorrar}
          type="button"
          onClick={() => (confirmando ? cancelar() : onConfirmar(true))}
          aria-label={`Borrar la clase ${r.titulo}`}
          aria-expanded={confirmando}
          className={cx(
            "absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-hoja/90 text-tinta-2 shadow-suave",
            // El contorno de foco cae sobre la portada: en las oscuras va en hoja (≥ 3:1).
            portada.oscuro && "sobre-oscuro",
            "transition-[opacity,background-color,color] duration-200 hover:bg-hoja hover:text-tinta",
            confirmando
              ? "opacity-100"
              : "opacity-0 focus-visible:opacity-100 group-hover:opacity-100 group-focus-within:opacity-100 [@media(hover:none)]:opacity-100",
          )}
        >
          <Icono nombre="basura" tamano={16} />
        </button>

        {confirmando && (
          <div
            role="group"
            aria-label={`Borrar la clase ${r.titulo}`}
            onKeyDown={alTeclear}
            className="absolute inset-x-0 bottom-0 top-[120px] flex flex-col justify-center rounded-b-tarjeta bg-hoja p-[18px] sm:top-32"
          >
            <div className="animate-aparecer">
              <p className="text-[15px] font-semibold leading-snug text-tinta">¿Borrar esta clase de este navegador?</p>
              <p className="mt-1 text-[13px] leading-snug text-gris">Se pierden sus apuntes, simulacros y plan.</p>
              <div className="mt-3.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onConfirmar(false);
                    void borrarClase(c.id).then(alBorrar);
                  }}
                  className="h-10 rounded-full bg-coral-fuerte px-5 text-[14px] font-semibold text-hoja shadow-suave transition-colors hover:bg-coral-oscuro"
                >
                  Borrar
                </button>
                <button
                  ref={botonNo}
                  type="button"
                  onClick={cancelar}
                  className="h-10 rounded-full bg-papel-2 px-5 text-[14px] font-semibold text-tinta transition-colors hover:bg-papel-3"
                >
                  No
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </li>
  );
}
