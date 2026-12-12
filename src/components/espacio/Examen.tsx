"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Examen, Pregunta as TipoPregunta, Tema } from "@/lib/esquemas";
import type { Correccion, Intento, RespuestaPregunta } from "@/lib/tipos";
import { useMovimientoReducido } from "../movimiento";
import { AnilloAvance, Boton, Tarjeta, cx, numeroEs } from "../ui";
import { AntesDeEmpezar } from "./evaluacion/AntesDeEmpezar";
import { BarraExamen } from "./evaluacion/BarraExamen";
import { Pregunta } from "./evaluacion/Pregunta";
import {
  DominioPorTema,
  NIVELES,
  ResultadoSimulacro,
  RevisionRespuestas,
  colorNota,
  nombreTema,
  sinCortes,
} from "./evaluacion/ResultadoSimulacro";

/*
 * Rendir un examen con tiempo y mostrar su resultado (SPEC §9.3).
 * Conserva sus exports y firmas: NIVELES, colorNota, Nota, RendirExamen, DominioPorTema y
 * ResultadoExamen. Las piezas viven en ./evaluacion.
 */

export { DominioPorTema, NIVELES, colorNota };

function clave(claseId: string, tipo: string, examen: Examen): string {
  return `repazo:borrador:${claseId}:${tipo}:${examen.preguntas.map((p) => p.id).join(",")}`;
}

function respondida(p: TipoPregunta, r?: RespuestaPregunta): boolean {
  if (!r) return false;
  return p.tipo === "opcion_multiple" ? r.opcion !== undefined : !!r.texto?.trim();
}

/* ---------- Rendir un examen con tiempo ---------- */

export function RendirExamen({
  claseId,
  tipo,
  examen,
  temas,
  alEntregar,
}: {
  claseId: string;
  tipo: "simulacro" | "reevaluacion";
  examen: Examen;
  temas: Tema[];
  alEntregar: (respuestas: Record<string, RespuestaPregunta>, inicio: string) => void;
}) {
  const llave = clave(claseId, tipo, examen);
  const base = useId();
  const reducido = useMovimientoReducido();
  const [borrador] = useState<{ inicio: string; respuestas: Record<string, RespuestaPregunta> } | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const g = localStorage.getItem(llave);
      return g ? JSON.parse(g) : null;
    } catch {
      return null;
    }
  });
  const [inicio, setInicio] = useState<string | null>(borrador?.inicio ?? null);
  const [respuestas, setRespuestas] = useState<Record<string, RespuestaPregunta>>(borrador?.respuestas ?? {});
  const [ahora, setAhora] = useState(() => Date.now());
  const [confirmar, setConfirmar] = useState<null | "barra" | "final">(null);
  const entregado = useRef(false);

  const fin = inicio ? new Date(inicio).getTime() + examen.minutos * 60_000 : 0;
  const restante = fin - ahora;
  const total = examen.preguntas.length;
  const respondidas = examen.preguntas.map((p) => respondida(p, respuestas[p.id]));
  const hechas = respondidas.filter(Boolean).length;
  const faltan = total - hechas;

  useEffect(() => {
    if (!inicio) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [inicio]);

  useEffect(() => {
    if (!inicio || entregado.current) return;
    try {
      localStorage.setItem(llave, JSON.stringify({ inicio, respuestas }));
    } catch {
      /* sin espacio: seguimos sin borrador */
    }
  }, [inicio, respuestas, llave]);

  const entregar = useCallback(() => {
    if (entregado.current || !inicio) return;
    entregado.current = true;
    setConfirmar(null);
    try {
      localStorage.removeItem(llave);
    } catch {
      /* nada */
    }
    alEntregar(respuestas, inicio);
  }, [alEntregar, inicio, llave, respuestas]);

  // Se acabó el tiempo: se entrega solo (lo avisa la pantalla de inicio).
  useEffect(() => {
    if (inicio && restante <= 0) entregar();
  }, [inicio, restante, entregar]);

  if (!inicio) {
    return (
      <AntesDeEmpezar
        tipo={tipo}
        examen={examen}
        temas={temas}
        onEmpezar={() => {
          setAhora(Date.now());
          setInicio(new Date().toISOString());
        }}
      />
    );
  }

  const idPregunta = (i: number) => `${base}-p${i + 1}`;
  const irA = (i: number) => {
    const el = document.getElementById(idPregunta(i));
    if (!el) return;
    el.scrollIntoView({ behavior: reducido ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  };
  const pedirEntrega = (desde: "barra" | "final") => (faltan > 0 ? setConfirmar(desde) : entregar());

  const cajaConfirmar = (
    <div className="mt-3 rounded-caja bg-coral-suave p-4 text-tinta shadow-[inset_0_1px_0_rgb(255_255_255/0.55)]">
      <p role="alert" className="text-[15px] leading-[22px] font-semibold text-coral-oscuro">
        {faltan === 1 ? "Te falta 1 pregunta." : `Te faltan ${faltan} preguntas.`} ¿Entregar igual?
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Boton variante="secundario" tamano="sm" onClick={() => setConfirmar(null)}>
          Seguir respondiendo
        </Boton>
        <Boton tamano="sm" onClick={entregar}>
          Entregar igual
        </Boton>
      </div>
    </div>
  );

  return (
    <div data-rindiendo="" className="space-y-4 sm:space-y-5">
      <BarraExamen
        tipo={tipo}
        hechas={hechas}
        total={total}
        restanteMs={restante}
        respondidas={respondidas}
        onIrA={irA}
        onEntregar={() => pedirEntrega("barra")}
        confirmacion={confirmar === "barra" ? cajaConfirmar : null}
      />

      <ol aria-label="Preguntas" className="space-y-4 rounded-marco bg-pizarra-suave p-3 shadow-[inset_0_1px_0_rgb(255_255_255/0.5)] sm:p-5">
        {examen.preguntas.map((p, i) => (
          <li key={p.id}>
            <Pregunta
              id={idPregunta(i)}
              pregunta={p}
              numero={i + 1}
              total={total}
              tema={nombreTema(temas, p.tema_id)}
              respuesta={respuestas[p.id]}
              onResponder={(r) => setRespuestas((x) => ({ ...x, [p.id]: r }))}
            />
          </li>
        ))}
      </ol>

      <div className="flex flex-col items-end gap-3">
        {confirmar === "final" && <div className="w-full max-w-[520px]">{cajaConfirmar}</div>}
        <div className="flex w-full flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-5">
          <p className="text-center text-[15px] leading-[22px] text-tinta-2 sm:text-right">
            {faltan === 0 ? (
              "Respondiste todas las preguntas."
            ) : (
              <>
                Respondiste <b className="font-semibold text-tinta">{hechas} de {total}</b>.
              </>
            )}
          </p>
          <Boton tamano="lg" onClick={() => pedirEntrega("final")}>
            Entregar {tipo === "simulacro" ? "simulacro" : "reevaluación"}
          </Boton>
        </div>
      </div>
    </div>
  );
}

/* ---------- Resultado ---------- */

/** La nota en un anillo chico (112 o 64 px) del color de la nota. */
export function Nota({ correccion, tamano = "grande" }: { correccion: Correccion; tamano?: "grande" | "chica" }) {
  const grande = tamano === "grande";
  const { color } = colorNota(correccion.nota20);
  return (
    <AnilloAvance
      valor={correccion.nota20 / 20}
      etiqueta={`Nota: ${numeroEs(correccion.nota20)} de 20`}
      tamano={grande ? 112 : 64}
      grosor={grande ? 9 : 6}
      color={color}
      fondo="var(--color-papel-3)"
    >
      <span className="flex flex-col items-center">
        <span className={cx("cifra text-tinta", grande ? "text-[44px]" : "text-[24px]")}>
          {numeroEs(correccion.nota20)}
        </span>
        {grande && <span className="mt-1 text-[13px] leading-none font-medium text-gris">de 20</span>}
      </span>
    </AnilloAvance>
  );
}

/**
 * El resultado de un examen corregido. El del simulacro es el momento grande (marco con el
 * anillo); el de la reevaluación va dentro del cierre del ciclo, así que muestra solo el
 * dominio por tema y la revisión.
 */
export function ResultadoExamen({ intento, temas }: { intento: Intento; temas: Tema[] }) {
  const c = intento.correccion;
  if (!c) return null;
  if (intento.tipo === "simulacro") return <ResultadoSimulacro intento={intento} temas={temas} />;
  return (
    <div className="space-y-5">
      <Tarjeta className="p-5 sm:p-7">
        <h3 className="titulo text-tarjeta text-tinta">Cuánto dominas cada tema</h3>
        <p className="mt-1 text-[15px] leading-[22px] text-tinta-2">{sinCortes(c.resumen)}</p>
        <div className="mt-3">
          <DominioPorTema dominio={c.dominio} temas={temas} />
        </div>
      </Tarjeta>
      <RevisionRespuestas intento={intento} temas={temas} superficie={false} />
    </div>
  );
}
