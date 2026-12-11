"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Examen, Pregunta, Tema } from "@/lib/esquemas";
import type { Correccion, CorreccionPregunta, DominioTema, Intento, RespuestaPregunta } from "@/lib/tipos";
import { Avatar } from "../agentes";
import { Aviso, Barra, Boton, Chip, Icono, cx } from "../ui";

const LETRAS = ["A", "B", "C", "D", "E", "F"];

export const NIVELES: Record<DominioTema["nivel"], { texto: string; color: string; suave: string; oscuro: string }> = {
  domina: { texto: "Lo dominas", color: "#4FA67A", suave: "#DCF0E4", oscuro: "#22573C" },
  en_progreso: { texto: "En progreso", color: "#E5A436", suave: "#FBEED2", oscuro: "#8A5A00" },
  flojo: { texto: "Flojo", color: "#EF6F57", suave: "#FDE3DC", oscuro: "#9C3A26" },
};

export function colorNota(n: number): { color: string; suave: string } {
  if (n >= 14) return { color: "#4FA67A", suave: "#DCF0E4" };
  if (n >= 11) return { color: "#E5A436", suave: "#FBEED2" };
  return { color: "#EF6F57", suave: "#FDE3DC" };
}

function nombreTema(temas: Tema[], id: string): string {
  return temas.find((t) => t.id === id)?.nombre ?? "Tema";
}

function clave(claseId: string, tipo: string, examen: Examen): string {
  return `repazo:borrador:${claseId}:${tipo}:${examen.preguntas.map((p) => p.id).join(",")}`;
}

function reloj(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function respondida(p: Pregunta, r?: RespuestaPregunta): boolean {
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
  const [confirmar, setConfirmar] = useState(false);
  const entregado = useRef(false);

  const fin = inicio ? new Date(inicio).getTime() + examen.minutos * 60_000 : 0;
  const restante = fin - ahora;
  const total = examen.preguntas.length;
  const hechas = examen.preguntas.filter((p) => respondida(p, respuestas[p.id])).length;
  const om = examen.preguntas.filter((p) => p.tipo === "opcion_multiple").length;

  useEffect(() => {
    if (!inicio) return;
    const t = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(t);
  }, [inicio]);

  useEffect(() => {
    if (!inicio) return;
    try {
      localStorage.setItem(llave, JSON.stringify({ inicio, respuestas }));
    } catch {
      /* sin espacio: seguimos sin borrador */
    }
  }, [inicio, respuestas, llave]);

  const entregar = useMemo(
    () => () => {
      if (entregado.current || !inicio) return;
      entregado.current = true;
      try {
        localStorage.removeItem(llave);
      } catch {
        /* nada */
      }
      alEntregar(respuestas, inicio);
    },
    [alEntregar, inicio, llave, respuestas],
  );

  useEffect(() => {
    if (inicio && restante <= 0) entregar();
  }, [inicio, restante, entregar]);

  if (!inicio) {
    const temasIds = [...new Set(examen.preguntas.map((p) => p.tema_id))];
    return (
      <div className="overflow-hidden rounded-3xl bg-hoja shadow-media ring-1 ring-linea">
        <div className="flex flex-col gap-6 bg-lavanda-suave px-6 py-7 sm:flex-row sm:items-center sm:px-8">
          <Avatar id="examinador" tamano={72} />
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#4E3FA6]">
              {tipo === "simulacro" ? "Simulacro" : "Reevaluación"}
            </p>
            <h3 className="titulo mt-1 text-2xl font-bold sm:text-3xl">{examen.titulo}</h3>
            <p className="mt-2 max-w-xl text-tinta-2">{examen.instrucciones}</p>
          </div>
        </div>
        <div className="px-6 py-6 sm:px-8">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-papel-2/70 p-3">
              <p className="titulo text-2xl font-bold">{total}</p>
              <p className="text-xs text-gris">preguntas</p>
            </div>
            <div className="rounded-2xl bg-papel-2/70 p-3">
              <p className="titulo text-2xl font-bold">{examen.minutos}</p>
              <p className="text-xs text-gris">minutos</p>
            </div>
            <div className="rounded-2xl bg-papel-2/70 p-3">
              <p className="titulo text-2xl font-bold">{total - om}</p>
              <p className="text-xs text-gris">de desarrollo</p>
            </div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            {temasIds.map((id) => (
              <Chip key={id}>{nombreTema(temas, id)}</Chip>
            ))}
          </div>
          <p className="mt-5 text-sm text-gris">
            El tiempo corre desde que empiezas, aunque cierres la página. Al terminar el tiempo se entrega solo.
          </p>
          <Boton
            tamano="lg"
            className="mt-6"
            onClick={() => {
              const ya = new Date().toISOString();
              setAhora(Date.now());
              setInicio(ya);
            }}
          >
            <Icono nombre="reloj" /> Empezar ahora
          </Boton>
        </div>
      </div>
    );
  }

  const poco = restante < 60_000;
  return (
    <div>
      <div className="sticky top-[72px] z-20 -mx-1 mb-5 rounded-2xl bg-hoja/90 px-4 py-3 shadow-media ring-1 ring-linea backdrop-blur-md sm:top-20">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <span
            className={cx("titulo inline-flex items-center gap-2 text-2xl font-bold tabular-nums", poco ? "text-[#c2412b]" : "text-tinta")}
            aria-live="polite"
          >
            <Icono nombre="reloj" tamano={20} /> {reloj(restante)}
          </span>
          <div className="min-w-[140px] flex-1">
            <p className="text-xs font-semibold text-gris">
              {hechas} de {total} respondidas
            </p>
            <Barra valor={hechas / total} color="#8C7AE6" fondo="#E9E5FB" alto={6} className="mt-1" />
          </div>
          <Boton onClick={() => (hechas < total ? setConfirmar(true) : entregar())}>Entregar</Boton>
        </div>
        {confirmar && (
          <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl bg-coral-suave px-3 py-2.5 text-sm">
            <span className="font-medium text-[#8a2f1d]">
              Te {total - hechas === 1 ? "falta 1 pregunta" : `faltan ${total - hechas} preguntas`}. ¿Entregar igual?
            </span>
            <div className="ml-auto flex gap-2">
              <Boton tamano="sm" variante="secundario" onClick={() => setConfirmar(false)}>
                Seguir respondiendo
              </Boton>
              <Boton tamano="sm" onClick={entregar}>
                Entregar
              </Boton>
            </div>
          </div>
        )}
      </div>

      <ol className="space-y-4">
        {examen.preguntas.map((p, i) => {
          const r = respuestas[p.id];
          return (
            <li key={p.id} id={`pregunta-${p.id}`} className="rounded-3xl bg-hoja p-5 shadow-suave ring-1 ring-linea sm:p-6">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-tinta text-[13px] font-bold text-hoja">{i + 1}</span>
                <Chip>{nombreTema(temas, p.tema_id)}</Chip>
                <span className="text-gris">
                  {p.puntos} {p.puntos === 1 ? "punto" : "puntos"}
                </span>
              </div>
              <p className="mt-3 whitespace-pre-line text-[16px] font-medium leading-relaxed">{p.enunciado}</p>
              {p.tipo === "opcion_multiple" ? (
                <div className="mt-4 grid gap-2" role="radiogroup">
                  {p.opciones.map((o, j) => {
                    const elegida = r?.opcion === j;
                    return (
                      <button
                        key={j}
                        type="button"
                        role="radio"
                        aria-checked={elegida}
                        onClick={() => setRespuestas((x) => ({ ...x, [p.id]: { opcion: j } }))}
                        className={cx(
                          "flex items-start gap-3 rounded-2xl px-4 py-3 text-left text-[15px] leading-snug ring-1 transition",
                          elegida ? "bg-lavanda-suave ring-2 ring-lavanda" : "bg-papel/50 ring-linea hover:bg-papel-2/70",
                        )}
                      >
                        <span
                          className={cx(
                            "grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold",
                            elegida ? "bg-lavanda text-hoja" : "bg-hoja text-gris ring-1 ring-linea",
                          )}
                        >
                          {LETRAS[j]}
                        </span>
                        <span className="pt-0.5">{o}</span>
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4">
                  <textarea
                    value={r?.texto ?? ""}
                    onChange={(e) => setRespuestas((x) => ({ ...x, [p.id]: { texto: e.target.value } }))}
                    rows={5}
                    placeholder="Escribe tu respuesta con tus palabras…"
                    className="w-full resize-y rounded-2xl bg-papel/50 p-4 text-[15px] leading-relaxed ring-1 ring-linea outline-none placeholder:text-gris-2 focus:bg-hoja focus:ring-2 focus:ring-lavanda"
                  />
                  <p className="mt-1 text-xs text-gris">Se corrige por ideas, no palabra por palabra.</p>
                </div>
              )}
            </li>
          );
        })}
      </ol>

      <div className="mt-6 flex justify-end">
        <Boton tamano="lg" onClick={() => (hechas < total ? setConfirmar(true) : entregar())}>
          Entregar {tipo === "simulacro" ? "simulacro" : "reevaluación"}
        </Boton>
      </div>
    </div>
  );
}

/* ---------- Resultado ---------- */

const VEREDICTOS: Record<CorreccionPregunta["veredicto"], { texto: string; color: string; suave: string }> = {
  correcta: { texto: "Correcta", color: "#22573C", suave: "#DCF0E4" },
  parcial: { texto: "A medias", color: "#8A5A00", suave: "#FBEED2" },
  incorrecta: { texto: "Incorrecta", color: "#9C3A26", suave: "#FDE3DC" },
  sin_responder: { texto: "Sin responder", color: "#6F665B", suave: "#F4EDE0" },
};

export function DominioPorTema({ dominio, temas }: { dominio: DominioTema[]; temas: Tema[] }) {
  return (
    <ul className="space-y-4">
      {dominio.map((d) => {
        const n = NIVELES[d.nivel];
        return (
          <li key={d.tema_id}>
            <div className="flex items-center justify-between gap-3">
              <p className="font-semibold">{nombreTema(temas, d.tema_id)}</p>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold tabular-nums">{Math.round(d.porcentaje)}%</span>
                <Chip fondo={n.suave} color={n.oscuro}>
                  {n.texto}
                </Chip>
              </div>
            </div>
            <Barra valor={d.porcentaje / 100} color={n.color} fondo="#F1E9DB" alto={10} className="mt-2" />
            {d.diagnostico && <p className="mt-1.5 text-sm leading-snug text-gris">{d.diagnostico}</p>}
          </li>
        );
      })}
    </ul>
  );
}

function Revision({ intento, temas }: { intento: Intento; temas: Tema[] }) {
  const [soloFallas, setSoloFallas] = useState(true);
  const c = intento.correccion!;
  const lista = intento.examen.preguntas
    .map((p, i) => ({ p, i, cp: c.preguntas.find((x) => x.id === p.id) }))
    .filter(({ cp }) => !soloFallas || cp?.veredicto !== "correcta");

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h4 className="titulo text-xl font-bold">Revisa tus respuestas</h4>
        <div className="flex gap-1 rounded-xl bg-papel-2/80 p-1 text-sm font-semibold">
          {[true, false].map((v) => (
            <button
              key={String(v)}
              type="button"
              onClick={() => setSoloFallas(v)}
              className={cx("h-8 rounded-lg px-3 transition", soloFallas === v ? "bg-hoja shadow-suave" : "text-gris")}
            >
              {v ? "Las que fallé" : "Todas"}
            </button>
          ))}
        </div>
      </div>
      {lista.length === 0 && (
        <Aviso tipo="exito" className="mt-4">
          No fallaste ninguna. ¡Bien!
        </Aviso>
      )}
      <ol className="mt-4 space-y-3">
        {lista.map(({ p, i, cp }) => {
          const r = intento.respuestas[p.id];
          const v = VEREDICTOS[cp?.veredicto ?? "sin_responder"];
          return (
            <li key={p.id} className="rounded-2xl bg-hoja p-5 ring-1 ring-linea">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-gris">Pregunta {i + 1}</span>
                <Chip fondo={v.suave} color={v.color}>
                  {v.texto}
                </Chip>
                <span className="text-gris">
                  {cp?.puntaje ?? 0} de {p.puntos} · {nombreTema(temas, p.tema_id)}
                </span>
              </div>
              <p className="mt-2 font-medium leading-relaxed">{p.enunciado}</p>
              {p.tipo === "opcion_multiple" ? (
                <div className="mt-3 space-y-1.5 text-sm">
                  {r?.opcion !== undefined && r.opcion !== p.correcta && (
                    <p className="rounded-xl bg-coral-suave/70 px-3 py-2">
                      <span className="font-semibold">Elegiste {LETRAS[r.opcion]}:</span> {p.opciones[r.opcion]}
                    </p>
                  )}
                  <p className="rounded-xl bg-salvia-suave/80 px-3 py-2">
                    <span className="font-semibold">Correcta {LETRAS[p.correcta]}:</span> {p.opciones[p.correcta]}
                  </p>
                </div>
              ) : (
                <div className="mt-3 space-y-1.5 text-sm">
                  <p className="whitespace-pre-line rounded-xl bg-papel-2/70 px-3 py-2">
                    <span className="font-semibold">Tu respuesta:</span> {r?.texto?.trim() || "—"}
                  </p>
                  <p className="rounded-xl bg-salvia-suave/80 px-3 py-2">
                    <span className="font-semibold">Respuesta esperada:</span> {p.respuesta_modelo}
                  </p>
                </div>
              )}
              {cp?.comentario && (
                <div className="mt-3 flex gap-2.5">
                  <Avatar id="corrector" tamano={26} />
                  <p className="text-sm leading-relaxed text-tinta-2">{cp.comentario}</p>
                </div>
              )}
              {cp?.veredicto !== "correcta" && !cp?.comentario && p.explicacion && (
                <p className="mt-2 text-sm leading-relaxed text-gris">
                  <span className="font-semibold text-tinta-2">Por qué: </span>
                  {p.explicacion}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function Nota({ correccion, tamano = "grande" }: { correccion: Correccion; tamano?: "grande" | "chica" }) {
  const { color, suave } = colorNota(correccion.nota20);
  return (
    <div
      className={cx("grid shrink-0 place-items-center rounded-3xl text-center", tamano === "grande" ? "h-28 w-28" : "h-16 w-16 rounded-2xl")}
      style={{ background: suave, boxShadow: `inset 0 0 0 2px ${color}` }}
    >
      <div>
        <span className={cx("titulo font-extrabold leading-none", tamano === "grande" ? "text-5xl" : "text-2xl")} style={{ color: "#1E1A16" }}>
          {correccion.nota20}
        </span>
        <span className={cx("block font-semibold text-gris", tamano === "grande" ? "text-sm" : "text-[10px]")}>de 20</span>
      </div>
    </div>
  );
}

/** El titular del resultado: cuántos temas toca reforzar, que es lo que decide el plan. */
function titularResultado(c: Correccion, tipo: Intento["tipo"]): string {
  const flojos = c.dominio.filter((d) => d.nivel !== "domina").length;
  if (tipo === "reevaluacion") {
    if (flojos === 0) return "Ya dominas lo que repasaste";
    return flojos === 1 ? "1 tema todavía por reforzar" : `${flojos} temas todavía por reforzar`;
  }
  if (flojos === 0) return "Dominas todos los temas";
  return flojos === 1 ? "1 tema por reforzar" : `${flojos} temas por reforzar`;
}

export function ResultadoExamen({ intento, temas }: { intento: Intento; temas: Tema[] }) {
  const c = intento.correccion;
  if (!c) return null;
  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-hoja p-6 shadow-media ring-1 ring-linea sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <Nota correccion={c} />
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-gris">
              {intento.tipo === "simulacro" ? "Tu simulacro" : "Tu reevaluación"}
            </p>
            <p className="titulo mt-1 text-2xl font-bold">{titularResultado(c, intento.tipo)}</p>
            {c.maximo !== 20 && (
              <p className="mt-0.5 text-sm font-semibold text-gris">
                {c.puntaje.toLocaleString("es-PE")} de {c.maximo} puntos
              </p>
            )}
            <p className="mt-2 max-w-xl leading-relaxed text-tinta-2">{c.resumen}</p>
          </div>
        </div>
        <div className="my-6 h-px bg-linea" />
        <h4 className="titulo mb-4 text-xl font-bold">Cuánto dominas cada tema</h4>
        <DominioPorTema dominio={c.dominio} temas={temas} />
      </div>
      <Revision intento={intento} temas={temas} />
    </div>
  );
}
