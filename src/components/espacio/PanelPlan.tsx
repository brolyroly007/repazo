"use client";

import { useState, useSyncExternalStore } from "react";
import { armarRepaso, marcarSesionHecha, reintentar, ultimoIntento } from "@/lib/cliente/conductor";
import { datosParaDeska, descargarAgenda } from "@/lib/cliente/exportar";
import { conectarGoogle, googleDisponible, tokenGoogle } from "@/lib/cliente/google";
import type { Pregunta } from "@/lib/esquemas";
import { aInstante, duracionLegible, fechaLegible, horaLegible } from "@/lib/fechas";
import type { Agenda, Clase, EventoAgenda, Paso } from "@/lib/tipos";
import { Avatar } from "../agentes";
import { Aviso, Boton, Chip, Esqueleto, Icono, cx } from "../ui";

const LETRAS = ["A", "B", "C", "D", "E", "F"];

function utc(local: string, zona: string): string {
  return new Date(aInstante(local, zona)).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function enlaceGoogle(e: EventoAgenda, zona: string, detalle: string): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.tipo === "sesion" ? `Repazo · ${e.titulo}` : "Repazo · Reevaluación",
    dates: `${utc(e.inicio, zona)}/${utc(e.fin, zona)}`,
    details: detalle,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

function minutos(e: EventoAgenda): number {
  return Math.round((new Date(`${e.fin}:00Z`).getTime() - new Date(`${e.inicio}:00Z`).getTime()) / 60000);
}

const sinSuscripcion = () => () => {};

function mayuscula(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function AgendaVista({ clase, agenda, onIr }: { clase: Clase; agenda: Agenda; onIr: (p: Paso) => void }) {
  const temas = clase.analisis?.temas ?? [];
  const nombre = (id: string) => temas.find((t) => t.id === id)?.nombre ?? id;
  const [conectando, setConectando] = useState(false);
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState("");
  const conectado = useSyncExternalStore(sinSuscripcion, () => !!tokenGoogle(), () => false);
  const enlace = typeof window !== "undefined" ? `${location.origin}/clase/${clase.id}` : "";

  const dias = new Map<string, EventoAgenda[]>();
  for (const e of [...agenda.eventos].sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    const d = e.inicio.slice(0, 10);
    dias.set(d, [...(dias.get(d) ?? []), e]);
  }
  const hechas = agenda.eventos.filter((e) => e.hecha).length;

  async function llevarADeska() {
    setError("");
    try {
      await navigator.clipboard.writeText(datosParaDeska(clase));
      setCopiado(true);
      setTimeout(() => setCopiado(false), 4000);
    } catch {
      setError("No se pudo copiar. Permite el acceso al portapapeles e inténtalo otra vez.");
    }
  }

  async function llevarAGoogle() {
    setError("");
    setConectando(true);
    try {
      await conectarGoogle();
      await armarRepaso(clase.id, { reagendar: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo conectar con Google Calendar.");
    } finally {
      setConectando(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-hoja shadow-media ring-1 ring-linea">
      <div className="flex flex-col gap-4 bg-rosa-suave px-6 py-6 sm:flex-row sm:items-start sm:px-8">
        <Avatar id="planificador" tamano={56} className="ring-4 ring-hoja/60" />
        <div className="flex-1">
          <p className="text-sm font-semibold uppercase tracking-wider text-[#93325A]">Tu plan hasta el examen</p>
          <p className="mt-1 leading-relaxed text-tinta">{agenda.resumen}</p>
          <p className="mt-2 text-sm text-tinta-2">
            Examen: {fechaLegible(clase.fechaExamen)} · {hechas} de {agenda.eventos.length} hechas
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 border-b border-linea px-6 py-4 sm:px-8">
        {agenda.conGoogle ? (
          <span className="inline-flex items-center gap-2 rounded-xl bg-salvia-suave px-3 py-2 text-sm font-semibold text-[#22573C]">
            <Icono nombre="check" tamano={16} /> Ya está en tu Google Calendar
          </span>
        ) : googleDisponible ? (
          <Boton tamano="sm" onClick={() => void llevarAGoogle()} disabled={conectando || clase.pasos.repaso === "en_curso"}>
            <Icono nombre="calendario" tamano={16} />
            {conectando || clase.pasos.repaso === "en_curso" ? "Agendando…" : conectado ? "Agendar en Google Calendar" : "Conectar Google Calendar"}
          </Boton>
        ) : null}
        <Boton tamano="sm" variante="secundario" onClick={() => descargarAgenda(clase)}>
          <Icono nombre="descargar" tamano={16} /> Archivo para tu calendario (.ics)
        </Boton>
        <Boton tamano="sm" variante="secundario" onClick={() => void llevarADeska()}>
          <Icono nombre="externo" tamano={16} /> {copiado ? "Copiado: pégalo en el panel" : "Llevar a Deska"}
        </Boton>
      </div>
      {error && (
        <Aviso tipo="error" className="mx-6 mt-4 sm:mx-8">
          {error}
        </Aviso>
      )}

      <ol className="divide-y divide-linea">
        {[...dias.entries()].map(([dia, eventos]) => (
          <li key={dia} className="grid gap-3 px-6 py-5 sm:grid-cols-[150px_1fr] sm:px-8">
            <p className="titulo text-[15px] font-bold text-tinta-2">{mayuscula(fechaLegible(dia))}</p>
            <ul className="space-y-3">
              {eventos.map((e) => {
                const reev = e.tipo === "reevaluacion";
                const detalle = `Temas: ${e.tema_ids.map(nombre).join(", ")}${e.objetivo ? `\nObjetivo: ${e.objetivo}` : ""}\nÁbrelo aquí: ${enlace}`;
                return (
                  <li
                    key={e.id}
                    className={cx(
                      "rounded-2xl p-4 ring-1 transition",
                      reev ? "bg-lavanda-suave/70 ring-[#cfc6f5]" : "bg-papel/60 ring-linea",
                      e.hecha && "opacity-60",
                    )}
                  >
                    <div className="flex items-start gap-3">
                      {!reev && (
                        <button
                          type="button"
                          onClick={() => marcarSesionHecha(clase.id, e.id, !e.hecha)}
                          className={cx(
                            "mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-lg ring-2 transition",
                            e.hecha ? "bg-salvia text-hoja ring-salvia" : "bg-hoja text-transparent ring-[#d6cbb9] hover:ring-salvia",
                          )}
                          aria-label={e.hecha ? "Marcar como pendiente" : "Marcar como hecha"}
                        >
                          <Icono nombre="check" tamano={14} />
                        </button>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-semibold text-gris">
                          {horaLegible(e.inicio)} · {duracionLegible(minutos(e) * 60)}
                        </p>
                        <p className={cx("font-semibold leading-snug", e.hecha && "line-through")}>
                          {reev ? "Reevaluación" : e.titulo}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {e.tema_ids.map((t) => (
                            <Chip key={t} fondo="#FFFDF9">
                              {nombre(t)}
                            </Chip>
                          ))}
                        </div>
                        {e.objetivo && <p className="mt-2 text-sm leading-snug text-tinta-2">{e.objetivo}</p>}
                        <div className="mt-3 flex flex-wrap gap-2">
                          {reev && !e.hecha && (
                            <Boton tamano="sm" onClick={() => onIr("reevaluacion")}>
                              Hacer la reevaluación
                            </Boton>
                          )}
                          {e.enlace ? (
                            <a href={e.enlace} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-[#93325A] hover:bg-rosa-suave">
                              Ver en Google Calendar <Icono nombre="externo" tamano={14} />
                            </a>
                          ) : (
                            <a
                              href={enlaceGoogle(e, agenda.zona, detalle)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-[#93325A] hover:bg-rosa-suave"
                            >
                              Añadir a Google Calendar <Icono nombre="externo" tamano={14} />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </div>
  );
}

function PreguntaPractica({ p, n, nombreTema }: { p: Pregunta; n: number; nombreTema: string }) {
  const [elegida, setElegida] = useState<number | null>(null);
  const [texto, setTexto] = useState("");
  const [ver, setVer] = useState(false);
  const mostrada = p.tipo === "opcion_multiple" ? elegida !== null : ver;
  return (
    <li className="rounded-2xl bg-hoja p-5 ring-1 ring-linea">
      <div className="flex items-center gap-2 text-xs">
        <span className="font-bold text-gris">Práctica {n}</span>
        <Chip>{nombreTema}</Chip>
      </div>
      <p className="mt-2 font-medium leading-relaxed">{p.enunciado}</p>
      {p.tipo === "opcion_multiple" ? (
        <div className="mt-3 grid gap-2">
          {p.opciones.map((o, j) => {
            const correcta = j === p.correcta;
            const esta = elegida === j;
            return (
              <button
                key={j}
                type="button"
                disabled={elegida !== null}
                onClick={() => setElegida(j)}
                className={cx(
                  "flex items-start gap-3 rounded-xl px-3.5 py-2.5 text-left text-[15px] leading-snug ring-1 transition",
                  elegida === null && "bg-papel/50 ring-linea hover:bg-papel-2/70",
                  elegida !== null && correcta && "bg-salvia-suave ring-salvia",
                  elegida !== null && esta && !correcta && "bg-coral-suave ring-coral",
                  elegida !== null && !esta && !correcta && "bg-papel/30 ring-linea opacity-60",
                )}
              >
                <span className="font-bold text-gris">{LETRAS[j]}</span>
                <span>{o}</span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="mt-3">
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={3}
            placeholder="Respóndela con tus palabras y luego compárala…"
            className="w-full resize-y rounded-xl bg-papel/50 p-3 text-[15px] ring-1 ring-linea outline-none focus:bg-hoja focus:ring-2 focus:ring-lavanda"
          />
          {!ver && (
            <Boton tamano="sm" variante="secundario" className="mt-2" onClick={() => setVer(true)}>
              <Icono nombre="ojo" tamano={15} /> Ver la respuesta
            </Boton>
          )}
        </div>
      )}
      {mostrada && (
        <div className="mt-3 rounded-xl bg-papel-2/70 p-3.5 text-sm leading-relaxed">
          {p.tipo === "desarrollo" && (
            <p>
              <span className="font-semibold">Respuesta esperada: </span>
              {p.respuesta_modelo}
            </p>
          )}
          {p.tipo === "desarrollo" && p.criterios.length > 0 && (
            <ul className="mt-2 space-y-1">
              {p.criterios.map((c, i) => (
                <li key={i} className="flex gap-2">
                  <Icono nombre="check" tamano={15} className="mt-0.5 text-salvia" /> {c}
                </li>
              ))}
            </ul>
          )}
          <p className={p.tipo === "desarrollo" ? "mt-2 text-gris" : ""}>
            <span className="font-semibold text-tinta">Por qué: </span>
            {p.explicacion}
          </p>
        </div>
      )}
    </li>
  );
}

export function PanelPlan({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const temas = clase.analisis?.temas ?? [];
  const nombre = (id: string) => temas.find((t) => t.id === id)?.nombre ?? id;
  const sim = ultimoIntento(clase, "simulacro");
  const estado = clase.pasos.repaso;

  if (!sim?.correccion || !clase.diagnostico) {
    return (
      <div className="flex flex-col items-center rounded-3xl bg-hoja/70 px-6 py-12 text-center ring-1 ring-linea">
        <p className="max-w-md font-semibold text-tinta-2">Tu plan se arma con lo que falles en el simulacro: así repasas solo lo que hace falta.</p>
        <Boton className="mt-5" onClick={() => onIr(sim ? "diagnostico" : "simulacro")}>
          {sim ? "Ver mi diagnóstico" : "Ir al simulacro"} <Icono nombre="flecha" />
        </Boton>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {estado === "error" && (
        <div className="space-y-3">
          <Aviso tipo="error">{clase.errores.repaso ?? "Una parte de tu plan no se pudo preparar."}</Aviso>
          <Boton variante="secundario" onClick={() => void reintentar(clase.id, "repaso")}>
            <Icono nombre="reintentar" /> Reintentar lo que faltó
          </Boton>
        </div>
      )}

      {clase.agenda ? (
        <AgendaVista clase={clase} agenda={clase.agenda} onIr={onIr} />
      ) : estado === "en_curso" ? (
        <div className="rounded-3xl bg-hoja p-6 shadow-media ring-1 ring-linea sm:p-8">
          <div className="flex items-center gap-4">
            <Avatar id="planificador" tamano={52} activo />
            <div>
              <p className="titulo text-xl font-bold">El Planificador está buscando tus horas libres</p>
              <p className="text-sm text-gris">Agenda sesiones cortas antes del examen, nunca encima de otra cosa.</p>
            </div>
          </div>
          <Esqueleto lineas={4} className="mt-6" />
        </div>
      ) : null}

      {(clase.repaso || (estado === "en_curso" && clase.diagnostico.temas_a_repasar.length > 0)) && (
        <section>
          <h3 className="titulo text-2xl font-bold">Explicado de otra forma</h3>
          <p className="mt-1 text-tinta-2">El Redactor volvió a explicar solo lo que fallaste, con ejemplos nuevos.</p>
          {clase.repaso ? (
            <div className="mt-5 space-y-4">
              {clase.repaso.temas.map((t) => (
                <article key={t.tema_id} className="rounded-3xl bg-hoja p-6 shadow-suave ring-1 ring-linea sm:p-7">
                  <p className="text-sm font-bold uppercase tracking-wider text-[#8A5A00]">{nombre(t.tema_id)}</p>
                  <div className="mt-3 space-y-3 leading-relaxed text-tinta-2">
                    {t.explicacion.split(/\n\s*\n/).map((p, i) => (
                      <p key={i}>{p.trim()}</p>
                    ))}
                  </div>
                  <div className="mt-4 flex gap-3 rounded-2xl bg-mostaza-suave p-4">
                    <Icono nombre="chispa" className="mt-0.5 text-[#8A5A00]" />
                    <p className="leading-relaxed">
                      <span className="font-semibold">Piénsalo así: </span>
                      {t.analogia}
                    </p>
                  </div>
                  <div className="mt-4 space-y-3">
                    {t.ejemplos.map((e, i) => (
                      <details key={i} className="group rounded-2xl bg-papel/70 ring-1 ring-linea">
                        <summary className="flex cursor-pointer list-none items-start justify-between gap-3 p-4">
                          <span className="leading-relaxed">
                            <span className="font-semibold">Ejemplo {i + 1}: </span>
                            {e.planteamiento}
                          </span>
                          <span className="shrink-0 text-sm font-semibold text-[#8A5A00] group-open:hidden">Ver solución</span>
                        </summary>
                        <p className="whitespace-pre-line border-t border-linea px-4 py-3 leading-relaxed text-tinta-2">{e.solucion}</p>
                      </details>
                    ))}
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-gris">
                    <span className="font-semibold text-tinta-2">Consejo: </span>
                    {t.consejo}
                  </p>
                </article>
              ))}
            </div>
          ) : (
            <div className="mt-5 rounded-3xl bg-hoja p-6 ring-1 ring-linea">
              <div className="flex items-center gap-3">
                <Avatar id="redactor" tamano={40} activo />
                <p className="font-semibold">El Redactor está escribiendo tus explicaciones…</p>
              </div>
              <Esqueleto lineas={4} className="mt-5" />
            </div>
          )}
        </section>
      )}

      {(clase.practica?.length || (estado === "en_curso" && clase.diagnostico.temas_a_repasar.length > 0)) && (
        <section>
          <h3 className="titulo text-2xl font-bold">Practica antes de tu reevaluación</h3>
          <p className="mt-1 text-tinta-2">Preguntas nuevas de tus temas flojos. Ves la respuesta al instante.</p>
          {clase.practica?.length ? (
            <ol className="mt-5 space-y-3">
              {clase.practica.map((p, i) => (
                <PreguntaPractica key={p.id} p={p} n={i + 1} nombreTema={nombre(p.tema_id)} />
              ))}
            </ol>
          ) : (
            <div className="mt-5 rounded-3xl bg-hoja p-6 ring-1 ring-linea">
              <div className="flex items-center gap-3">
                <Avatar id="examinador" tamano={40} activo />
                <p className="font-semibold">El Examinador está creando tu práctica…</p>
              </div>
              <Esqueleto lineas={3} className="mt-5" />
            </div>
          )}
        </section>
      )}

      {clase.agenda && (
        <div className="flex justify-end">
          <Boton tamano="lg" onClick={() => onIr("reevaluacion")}>
            Ir a mi reevaluación <Icono nombre="flecha" />
          </Boton>
        </div>
      )}
    </div>
  );
}
