"use client";

import { useId, useState, type ComponentType, type CSSProperties } from "react";
import { RetratoAgente } from "@/components/RetratoAgente";
import { TarjetaDecision } from "@/components/agentes-piezas";
import {
  AnilloAvance,
  Cifra,
  Icono,
  Pestanas,
  Tarjeta,
  cx,
  idPanel,
  idPestana,
  numeroEs,
} from "@/components/ui";
import type { AgenteId } from "@/lib/tipos";
import { SemanaMini } from "./SemanaMini";
import { PRUEBA, TEMAS_FLOJOS } from "./datos";

/*
 * Galería del simulacro: 4 vistas del ciclo que se eligen SOLO con las pestañas.
 * Sin avance automático y sin scroll-snap. Hay un tabpanel por pestaña (solo el activo tiene
 * contenido): al cambiar de pestaña, el escenario se monta de nuevo y su evento se repite una
 * vez. Con movimiento reducido, globals.css lo deja quieto.
 * Las tarjetas son HTML real del producto, dibujadas en em: escalan con el escenario.
 * Cada vista lleva arriba, alineado a la izquierda, el retrato del agente que la hace con su
 * título y una línea (es lo que se lee: el escenario es decorativo).
 * Bajo 640 las 4 pestañas van en UNA fila compacta (px-3): suman ~300 px y caben en 334. Igual
 * entre 1024 y 1279, donde la galería va en media columna (~400 px por dentro).
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;
type Vista = "simulacro" | "nota" | "diagnostico" | "plan";

const OPCIONES: { id: Vista; texto: string }[] = [
  { id: "simulacro", texto: "Simulacro" },
  { id: "nota", texto: "Nota" },
  { id: "diagnostico", texto: "Diagnóstico" },
  { id: "plan", texto: "Plan" },
];

const PIES: Record<Vista, { agente: AgenteId; titulo: string; texto: string }> = {
  simulacro: {
    agente: "examinador",
    titulo: "Con reloj, como en el examen",
    texto: "Preguntas de opción múltiple y de desarrollo, con tiempo.",
  },
  nota: { agente: "corrector", titulo: "Tu nota, tema por tema", texto: "Sabes qué dominas y qué no, sin adivinar." },
  diagnostico: {
    agente: "orquestador",
    titulo: "Cada decisión, con su porqué",
    texto: "El Orquestador te explica qué repasar y por qué.",
  },
  plan: {
    agente: "planificador",
    titulo: "Solo lo flojo, antes del examen",
    texto: `${PRUEBA.confirmado.sesiones.length} sesiones de ${PRUEBA.confirmado.minutosSesion} minutos y una reevaluación.`,
  },
};

const r = (ms: number): ConVariables => ({ "--retraso": `${ms}ms` });

/* ---------- Simulacro: barra del examen + una pregunta ---------- */

const OPCIONES_PREGUNTA = [
  "Baja la cantidad demandada de café",
  "La demanda de café se desplaza a la izquierda",
  "La demanda de café se desplaza a la derecha",
  "No pasa nada: el té es otro mercado",
];
const ELEGIDA = 2;
const RESPONDIDAS = 8;
const PREGUNTAS = 13;

function VistaSimulacro() {
  return (
    <Tarjeta className="w-full max-w-[32em] overflow-hidden">
      <div className="sobre-oscuro bg-pizarra-oscuro px-[1.1em] pt-[0.75em] pb-[0.9em] text-hoja">
        <div className="flex items-center justify-between gap-[1em]">
          <p className="text-[0.8125em] leading-tight font-semibold text-pizarra-suave">
            Simulacro · {RESPONDIDAS} de {PREGUNTAS} respondidas
          </p>
          <p className="flex items-center gap-[0.3em] text-hoja">
            <Icono nombre="reloj" tamano={16} className="text-pizarra-suave" />
            <span className="cifra text-[1.75em]">17:59</span>
          </p>
        </div>
        <div className="mt-[0.65em] flex gap-[0.25em]" aria-hidden>
          {Array.from({ length: PREGUNTAS }, (_, i) => (
            <span
              key={i}
              className={cx("h-[0.4em] flex-1 rounded-full", i < RESPONDIDAS ? "bg-pizarra-suave" : "bg-hoja/15")}
            />
          ))}
        </div>
      </div>
      <div className="px-[1.1em] pt-[0.95em] pb-[1.1em]">
        <p className="text-[0.8125em] font-medium text-gris">Pregunta 4 · 1 punto</p>
        <p className="mt-[0.3em] text-[1.125em] leading-[1.4] font-semibold text-tinta">
          Sube el precio del té. Si café y té son sustitutos, ¿qué ocurre en el mercado del café?
        </p>
        <ul className="mt-[0.75em] space-y-[0.4em]">
          {OPCIONES_PREGUNTA.map((o, i) => {
            const elegida = i === ELEGIDA;
            return (
              <li
                key={o}
                className={cx(elegida && "animate-pop")}
                style={elegida ? r(600) : undefined}
              >
                <span
                  className={cx(
                    "flex items-center gap-[0.6em] rounded-full py-[0.3em] pr-[0.9em] pl-[0.3em] text-[0.875em] leading-[1.3]",
                    elegida
                      ? "bg-pizarra-suave font-semibold text-tinta ring-2 ring-pizarra"
                      : "bg-papel-2 text-tinta-2",
                  )}
                >
                  <span
                    className={cx(
                      "grid size-[1.75em] shrink-0 place-items-center rounded-full text-[0.85em] font-bold",
                      elegida ? "bg-pizarra text-hoja" : "bg-hoja text-tinta-2 shadow-[0_1px_2px_rgb(74_46_20/0.08)]",
                    )}
                  >
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span className="min-w-0">{o}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Tarjeta>
  );
}

/* ---------- Nota: anillo 14/20 + los 2 temas en 0 % ---------- */

function VistaNota() {
  const { notaSimulacro, temasFlojos } = PRUEBA.confirmado;
  return (
    <Tarjeta className="grid w-full max-w-[31em] items-center gap-[1.4em] p-[1.4em] @md:grid-cols-[auto_minmax(0,1fr)] @md:p-[1.6em]">
      <AnilloAvance
        valor={notaSimulacro / 20}
        tamano={132}
        grosor={11}
        color="var(--color-salvia)"
        etiqueta={`Nota del simulacro: ${notaSimulacro} de 20`}
        className="justify-self-center"
      >
        <span className="cifra text-[44px] text-tinta">{notaSimulacro}</span>
        <span className="mt-1 text-[13px] font-medium text-gris">de 20</span>
      </AnilloAvance>
      <div className="min-w-0">
        <Cifra
          valor={temasFlojos}
          etiqueta={`temas en 0 %`}
          punto="var(--color-coral)"
          tono="var(--color-coral-oscuro)"
        />
        <ul className="mt-[0.9em] space-y-[0.45em]">
          {TEMAS_FLOJOS.map((t, i) => (
            <li
              key={t.corto}
              className="flex animate-pop items-center justify-between gap-[0.8em] rounded-caja bg-coral-suave px-[0.85em] py-[0.55em]"
              style={r(500 + i * 90)}
            >
              <span className="min-w-0 text-[0.875em] leading-[1.3] font-semibold text-tinta">{t.nombre}</span>
              <span className="cifra shrink-0 text-[1.05em] text-coral-oscuro">
                {numeroEs(t.simulacro)}
                {" "}%
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Tarjeta>
  );
}

/* ---------- Diagnóstico: bloque petróleo + 2 decisiones que se desapilan ---------- */

function VistaDiagnostico() {
  const { temasFlojos, minutosSesion } = PRUEBA.confirmado;
  const sesiones = PRUEBA.confirmado.sesiones.length;
  const decisiones = [
    { que: `Repasas solo tus ${temasFlojos} temas flojos.`, porQue: "Los demás ya estaban dominados." },
    {
      que: `Haces ${sesiones} sesiones de ${minutosSesion} minutos en la noche.`,
      porQue: "Es la duración y la franja que elegiste.",
    },
  ];
  return (
    <div className="w-full max-w-[34em]">
      <div
        className="sobre-oscuro rounded-tarjeta bg-petroleo px-[1.25em] pt-[1.15em] pb-[2.4em] text-hoja shadow-flotante"
        style={{
          backgroundImage: "radial-gradient(60% 90% at 100% 0%, rgb(255 255 255 / 0.10), transparent 70%)",
        }}
      >
        <div className="flex items-center gap-[0.75em]">
          <RetratoAgente id="orquestador" tamano={44} className="ring-2 ring-[rgb(214_235_232/0.45)]" />
          <p className="text-rotulo text-petroleo-suave uppercase">Diagnóstico</p>
        </div>
        <p className="mt-[0.75em] text-[1.125em] leading-[1.45] font-semibold text-hoja">
          Repasas solo los {temasFlojos} temas que fallaste, en tres sesiones cortas antes del examen.
        </p>
      </div>
      <div className="relative -mt-[1.6em] grid gap-[0.6em] px-[0.6em] @md:grid-cols-2 @md:px-[0.9em]">
        {decisiones.map((d, i) => (
          <div key={d.que} className="animate-desapilar" style={{ ...r(250 + i * 140), "--desde-y": "-40%" } as ConVariables}>
            <TarjetaDecision agente="orquestador" tamano="compacta" que={d.que} porQue={d.porQue} className="h-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- Plan: la semana en miniatura ---------- */

function VistaPlan() {
  return (
    <Tarjeta className="w-full max-w-[38em] p-[0.9em] @md:p-[1em]">
      <p className="mb-[0.7em] flex items-center justify-between gap-[1em] text-[0.8125em] leading-tight">
        <span className="font-bold tracking-[0.08em] text-rosa-oscuro uppercase">Tu semana</span>
        <span className="font-medium text-gris">Examen · {PRUEBA.porConfirmar.examen.dia}</span>
      </p>
      <SemanaMini />
    </Tarjeta>
  );
}

const VISTAS: Record<Vista, ComponentType> = {
  simulacro: VistaSimulacro,
  nota: VistaNota,
  diagnostico: VistaDiagnostico,
  plan: VistaPlan,
};

export function GaleriaPasos() {
  const idBase = useId();
  const [vista, setVista] = useState<Vista>("simulacro");

  return (
    <div>
      <div className="flex justify-center sm:justify-start">
        <Pestanas
          etiqueta="Vistas del ciclo"
          idBase={idBase}
          opciones={OPCIONES}
          valor={vista}
          onCambio={(id) => setVista(id as Vista)}
          claro
          className="shadow-[0_1px_2px_rgb(74_46_20/0.06)] max-sm:auto-cols-auto max-sm:[&>button]:px-3 lg:max-xl:auto-cols-auto lg:max-xl:[&>button]:px-3"
        />
      </div>

      {/* Un tabpanel por pestaña (los inactivos, `hidden` y vacíos): así cada aria-controls
          apunta a un elemento que existe. Solo el activo tiene contenido; al cambiar de pestaña
          se monta de nuevo y su evento se repite una vez. */}
      {OPCIONES.map(({ id }) => {
        const activa = id === vista;
        const Escena = VISTAS[id];
        const pie = PIES[id];
        return (
          <div
            key={id}
            role="tabpanel"
            id={idPanel(idBase, id)}
            aria-labelledby={idPestana(idBase, id)}
            tabIndex={0}
            hidden={!activa}
            className="mt-4 rounded-tarjeta sm:mt-5"
          >
            {activa && (
              <>
                {/* Quién hace esta parte y qué ves: es lo que se lee de la vista. */}
                <div className="flex animate-aparecer items-center gap-3 px-1">
                  <RetratoAgente id={pie.agente} tamano={40} />
                  <div className="min-w-0">
                    <p className="titulo text-[18px] leading-6 text-tinta sm:text-[20px] sm:leading-7">{pie.titulo}</p>
                    <p className="text-[14px] leading-5 text-tinta-2 sm:text-[15px] sm:leading-6">{pie.texto}</p>
                  </div>
                </div>
                {/* El escenario es el contenedor; el tamaño de letra (cqw) va en su hijo. Es un
                    recorte del producto (decorativo). Su alto es el de la vista más alta (bajo 640,
                    el diagnóstico mide 333 px; desde 640, el simulacro llega a 0,5 del ancho; entre 1024 y 1279, en
                    media columna, la letra queda en 13 px y la vista más alta pide 344 px), así
                    no queda pizarra vacía arriba y abajo ni cambia el alto al pasar de pestaña. */}
                <div aria-hidden className="@container mt-3 grid min-h-[352px] sm:mt-4 sm:aspect-[624/350] sm:min-h-auto lg:max-xl:min-h-[344px]">
                  <div className="grid place-items-center" style={{ fontSize: "clamp(13px, 2.5cqw, 16px)" }}>
                    <Escena />
                  </div>
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
