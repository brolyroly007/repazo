"use client";

import {
  dominioAntes,
  entregarReevaluacion,
  entregarSimulacro,
  prepararReevaluacion,
  reintentar,
  ultimoIntento,
} from "@/lib/cliente/conductor";
import { fechaHoraLegible, fechaLegible } from "@/lib/fechas";
import type { Clase, Paso } from "@/lib/tipos";
import { AGENTES, Avatar } from "../agentes";
import { Aviso, Boton, Chip, Esqueleto, Icono, cx } from "../ui";
import { NIVELES, Nota, RendirExamen, ResultadoExamen, colorNota } from "./Examen";

function Espera({ agente, titulo, detalle }: { agente: keyof typeof AGENTES; titulo: string; detalle?: string }) {
  return (
    <div className="rounded-3xl bg-hoja p-6 shadow-media ring-1 ring-linea sm:p-8">
      <div className="flex items-center gap-4">
        <Avatar id={agente} tamano={52} activo />
        <div>
          <p className="titulo text-xl font-bold">{titulo}</p>
          {detalle && <p className="text-sm text-gris">{detalle}</p>}
        </div>
      </div>
      <Esqueleto lineas={4} className="mt-6" />
    </div>
  );
}

function Pendiente({ texto, boton, onClick }: { texto: string; boton?: string; onClick?: () => void }) {
  return (
    <div className="flex flex-col items-center rounded-3xl bg-hoja/70 px-6 py-12 text-center ring-1 ring-linea">
      <p className="max-w-md font-semibold text-tinta-2">{texto}</p>
      {boton && onClick && (
        <Boton className="mt-5" onClick={onClick}>
          {boton} <Icono nombre="flecha" />
        </Boton>
      )}
    </div>
  );
}

/* ---------- 3. Simulacro ---------- */

export function PanelSimulacro({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const temas = clase.analisis?.temas ?? [];
  const intento = ultimoIntento(clase, "simulacro");

  if (!intento) {
    if (!clase.examen) {
      if (clase.pasos.simulacro === "error") {
        return (
          <div className="space-y-3">
            <Aviso tipo="error">{clase.errores.simulacro ?? "No se pudo armar tu simulacro."}</Aviso>
            <Boton onClick={() => void reintentar(clase.id, "simulacro")}>
              <Icono nombre="reintentar" /> Reintentar
            </Boton>
          </div>
        );
      }
      if (clase.pasos.captura !== "listo") return <Pendiente texto="Tu simulacro aparecerá cuando el equipo termine de leer tu clase." />;
      return <Espera agente="examinador" titulo="El Examinador está armando tu simulacro" detalle="Preguntas de todos los temas, con el peso que les dio tu profe." />;
    }
    return (
      <RendirExamen
        claseId={clase.id}
        tipo="simulacro"
        examen={clase.examen}
        temas={temas}
        alEntregar={(respuestas, inicio) => {
          window.scrollTo({ top: 0, behavior: "smooth" });
          void entregarSimulacro(clase.id, respuestas, inicio);
        }}
      />
    );
  }

  if (!intento.correccion) {
    if (clase.pasos.simulacro === "error") {
      return (
        <div className="space-y-3">
          <Aviso tipo="error">{clase.errores.simulacro ?? "No se pudo corregir tu simulacro."}</Aviso>
          <Boton onClick={() => void reintentar(clase.id, "simulacro")}>
            <Icono nombre="reintentar" /> Volver a corregir
          </Boton>
        </div>
      );
    }
    return <Espera agente="corrector" titulo="El Corrector está revisando tus respuestas" detalle="La opción múltiple ya está; ahora lee tus respuestas de desarrollo." />;
  }

  return (
    <div className="space-y-6">
      <ResultadoExamen intento={intento} temas={temas} />
      <div className="flex justify-end">
        <Boton tamano="lg" onClick={() => onIr("diagnostico")}>
          Ver qué voy a repasar <Icono nombre="flecha" />
        </Boton>
      </div>
    </div>
  );
}

/* ---------- 4. Diagnóstico ---------- */

export function PanelDiagnostico({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const temas = clase.analisis?.temas ?? [];
  const intento = ultimoIntento(clase, "simulacro");
  const d = clase.diagnostico;

  if (!intento?.correccion) {
    return <Pendiente texto="Primero haz tu simulacro: con tus respuestas el equipo sabe qué repasar." boton="Ir al simulacro" onClick={() => onIr("simulacro")} />;
  }
  if (!d) {
    if (clase.pasos.diagnostico === "error") {
      return (
        <div className="space-y-3">
          <Aviso tipo="error">{clase.errores.diagnostico}</Aviso>
          <Boton onClick={() => void reintentar(clase.id, "diagnostico")}>
            <Icono nombre="reintentar" /> Reintentar
          </Boton>
        </div>
      );
    }
    return <Espera agente="orquestador" titulo="El Orquestador está decidiendo qué repasar" detalle="Mira tus errores, la fecha del examen y lo que más pesa en la clase." />;
  }

  const nombre = (id: string) => temas.find((t) => t.id === id)?.nombre ?? id;
  const repasar = new Set(d.temas_a_repasar.map((t) => t.tema_id));
  const dominados = intento.correccion.dominio.filter((x) => !repasar.has(x.tema_id));

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl bg-hoja shadow-media ring-1 ring-linea">
        <div className="flex gap-4 bg-petroleo px-6 py-6 text-hoja sm:px-8">
          <Avatar id="orquestador" tamano={52} className="ring-4 ring-white/20" />
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-[#a9d6cf]">Diagnóstico</p>
            <p className="titulo mt-1 text-xl font-bold leading-snug sm:text-2xl">{d.mensaje_estudiante}</p>
          </div>
        </div>
        <div className="grid gap-6 px-6 py-6 sm:px-8 md:grid-cols-2">
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-[#9C3A26]">Vas a repasar</p>
            {d.temas_a_repasar.length === 0 ? (
              <p className="mt-2 text-sm text-gris">Nada urgente: dominas todos los temas.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {d.temas_a_repasar.map((t) => {
                  const dom = intento.correccion!.dominio.find((x) => x.tema_id === t.tema_id);
                  const n = dom ? NIVELES[dom.nivel] : NIVELES.flojo;
                  return (
                    <li key={t.tema_id} className="rounded-2xl p-4" style={{ background: n.suave }}>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold">{nombre(t.tema_id)}</p>
                        <span className="text-sm font-bold tabular-nums" style={{ color: n.oscuro }}>
                          {dom ? `${Math.round(dom.porcentaje)}%` : ""}
                        </span>
                      </div>
                      <p className="mt-1 text-sm leading-snug text-tinta-2">{t.motivo}</p>
                      {t.prioridad === "alta" && (
                        <Chip fondo="#FFFDF9" color="#9C3A26" className="mt-2">
                          Prioridad alta
                        </Chip>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div>
            <p className="text-sm font-bold uppercase tracking-wider text-[#22573C]">Ya lo dominas</p>
            {dominados.length === 0 ? (
              <p className="mt-2 text-sm text-gris">Todavía ningún tema: vamos por todos.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {dominados.map((x) => (
                  <li key={x.tema_id} className="flex items-center justify-between gap-2 rounded-2xl bg-salvia-suave/80 px-4 py-3">
                    <span className="font-medium">{nombre(x.tema_id)}</span>
                    <span className="text-sm font-bold tabular-nums text-[#22573C]">{Math.round(x.porcentaje)}%</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-6 text-sm font-bold uppercase tracking-wider text-gris">Plan propuesto</p>
            <ul className="mt-2 space-y-1.5 text-sm text-tinta-2">
              {d.sesiones.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-semibold text-tinta">{i + 1}.</span>
                  <span>
                    {s.titulo} <span className="text-gris">· {s.duracion_min} min</span>
                  </span>
                </li>
              ))}
              <li className="flex gap-2">
                <span className="font-semibold text-tinta">{d.sesiones.length + 1}.</span>
                <span>
                  Reevaluación de {d.reevaluacion.numero_preguntas} preguntas{" "}
                  <span className="text-gris">· {fechaLegible(d.reevaluacion.fecha)}</span>
                </span>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {d.decisiones.length > 0 && (
        <div className="rounded-3xl bg-hoja p-6 shadow-suave ring-1 ring-linea sm:p-8">
          <p className="titulo text-lg font-bold">Por qué lo decidió así</p>
          <ul className="mt-4 space-y-4">
            {d.decisiones.map((x, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-petroleo-suave text-sm font-bold text-[#0F4541]">
                  {i + 1}
                </span>
                <div>
                  <p className="font-semibold leading-snug">{x.que}</p>
                  <p className="mt-0.5 text-sm leading-relaxed text-gris">{x.por_que}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex justify-end">
        <Boton tamano="lg" onClick={() => onIr("repaso")}>
          Ver mi plan de repaso <Icono nombre="flecha" />
        </Boton>
      </div>
    </div>
  );
}

/* ---------- 6. Reevaluación ---------- */

export function PanelReevaluacion({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const temas = clase.analisis?.temas ?? [];
  const nombre = (id: string) => temas.find((t) => t.id === id)?.nombre ?? id;
  const sim = ultimoIntento(clase, "simulacro");
  const reev = ultimoIntento(clase, "reevaluacion");
  const estado = clase.pasos.reevaluacion;
  const agendada = clase.agenda?.eventos
    .filter((e) => e.tipo === "reevaluacion")
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .at(-1);

  if (!sim?.correccion || !clase.diagnostico) {
    return <Pendiente texto="La reevaluación llega después de tu simulacro y tu plan de repaso." boton="Ir al simulacro" onClick={() => onIr("simulacro")} />;
  }

  if (clase.examenReevaluacion) {
    return (
      <RendirExamen
        claseId={clase.id}
        tipo="reevaluacion"
        examen={clase.examenReevaluacion}
        temas={temas}
        alEntregar={(respuestas, inicio) => {
          window.scrollTo({ top: 0, behavior: "smooth" });
          void entregarReevaluacion(clase.id, respuestas, inicio);
        }}
      />
    );
  }

  const esperandoAjuste = reev && !clase.ajuste;
  if (estado === "en_curso") {
    return esperandoAjuste ? (
      <Espera agente="corrector" titulo="Corrigiendo y comparando con tu simulacro" detalle="Después, el Orquestador decide si ya estás listo o te falta un refuerzo." />
    ) : (
      <Espera agente="examinador" titulo="El Examinador está armando preguntas nuevas" detalle="Solo de los temas que repasaste, distintas a las que ya viste." />
    );
  }

  const tarjetaEmpezar = (titulo: string, texto: string) => (
    <div className="overflow-hidden rounded-3xl bg-hoja shadow-media ring-1 ring-linea">
      <div className="flex flex-col gap-5 px-6 py-7 sm:flex-row sm:items-center sm:px-8">
        <div className="flex -space-x-3">
          <Avatar id="examinador" tamano={56} className="ring-4 ring-hoja" />
          <Avatar id="corrector" tamano={56} className="ring-4 ring-hoja" />
        </div>
        <div className="flex-1">
          <p className="titulo text-xl font-bold sm:text-2xl">{titulo}</p>
          <p className="mt-1 leading-relaxed text-tinta-2">{texto}</p>
        </div>
      </div>
      {estado === "error" && (
        <Aviso tipo="error" className="mx-6 mb-4 sm:mx-8">
          {clase.errores.reevaluacion}
        </Aviso>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t border-linea bg-papel/50 px-6 py-4 sm:px-8">
        <Boton onClick={() => void (esperandoAjuste ? reintentar(clase.id, "reevaluacion") : prepararReevaluacion(clase.id))}>
          {esperandoAjuste ? "Terminar de corregir" : "Hacer mi reevaluación ahora"} <Icono nombre="flecha" />
        </Boton>
        {agendada && !esperandoAjuste && (
          <span className="text-sm text-gris">Agendada para el {fechaHoraLegible(agendada.inicio)}</span>
        )}
      </div>
    </div>
  );

  if (!reev || !clase.ajuste) {
    return tarjetaEmpezar(
      "Mide si de verdad mejoraste",
      "Son preguntas nuevas, solo de los temas que repasaste. Hazla después de tus sesiones de repaso; si ya repasaste, puedes hacerla ahora.",
    );
  }

  const ajuste = clase.ajuste;
  const despues = reev.correccion?.dominio ?? [];
  const antes = dominioAntes(clase, reev);
  const siguiente = {
    listo_para_examen: { texto: "Listo para el examen", fondo: "#DCF0E4", color: "#22573C" },
    un_refuerzo_mas: { texto: "Un refuerzo más", fondo: "#FBEED2", color: "#8A5A00" },
    repasar_de_nuevo: { texto: "Repasar de nuevo", fondo: "#FDE3DC", color: "#9C3A26" },
  }[ajuste.siguiente_paso];

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-3xl bg-hoja shadow-media ring-1 ring-linea">
        <div className="flex flex-col gap-5 px-6 py-7 sm:flex-row sm:items-center sm:px-8">
          {reev.correccion && <Nota correccion={reev.correccion} />}
          <div className="flex-1">
            <Chip fondo={siguiente.fondo} color={siguiente.color}>
              {siguiente.texto}
            </Chip>
            <p className="titulo mt-2 text-2xl font-bold sm:text-3xl">{ajuste.veredicto}</p>
            <p className="mt-2 leading-relaxed text-tinta-2">{ajuste.mensaje_estudiante}</p>
          </div>
        </div>
        <div className="border-t border-linea px-6 py-6 sm:px-8">
          <p className="titulo text-lg font-bold">Antes y después</p>
          <ul className="mt-4 space-y-5">
            {despues.map((d) => {
              const a = antes.find((x) => x.tema_id === d.tema_id);
              const t = ajuste.temas.find((x) => x.tema_id === d.tema_id);
              const delta = a ? Math.round(d.porcentaje - a.porcentaje) : null;
              const n = NIVELES[d.nivel];
              return (
                <li key={d.tema_id}>
                  <div className="flex items-center justify-between gap-3">
                    <p className="font-semibold">{nombre(d.tema_id)}</p>
                    {delta !== null && (
                      <span className={cx("text-sm font-bold tabular-nums", delta > 0 ? "text-[#22573C]" : delta < 0 ? "text-[#9C3A26]" : "text-gris")}>
                        {delta > 0 ? `+${delta}` : delta} puntos
                      </span>
                    )}
                  </div>
                  <div className="mt-2 grid grid-cols-[64px_1fr_40px] items-center gap-x-3 gap-y-1.5 text-xs">
                    <span className="text-gris">Antes</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#F1E9DB]">
                      <div className="h-full rounded-full bg-[#c9bda9]" style={{ width: `${a?.porcentaje ?? 0}%` }} />
                    </div>
                    <span className="text-right tabular-nums text-gris">{a ? `${Math.round(a.porcentaje)}%` : "—"}</span>
                    <span className="font-semibold">Ahora</span>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#F1E9DB]">
                      <div className="barra-llena h-full rounded-full" style={{ width: `${d.porcentaje}%`, background: n.color }} />
                    </div>
                    <span className="text-right font-bold tabular-nums">{Math.round(d.porcentaje)}%</span>
                  </div>
                  {t?.comentario && <p className="mt-1.5 text-sm leading-snug text-gris">{t.comentario}</p>}
                </li>
              );
            })}
          </ul>
        </div>
        {ajuste.decisiones.length > 0 && (
          <div className="border-t border-linea bg-petroleo-suave/60 px-6 py-5 sm:px-8">
            <div className="flex items-center gap-2">
              <Avatar id="orquestador" tamano={28} />
              <p className="text-sm font-bold text-[#0F4541]">Lo que decidió el Orquestador</p>
            </div>
            <ul className="mt-3 space-y-2.5">
              {ajuste.decisiones.map((x, i) => (
                <li key={i} className="text-sm leading-relaxed">
                  <span className="font-semibold">{x.que}</span> <span className="text-tinta-2">— {x.por_que}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {ajuste.siguiente_paso !== "listo_para_examen" && (
        <div className="flex flex-col gap-4 rounded-3xl bg-rosa-suave p-6 sm:flex-row sm:items-center sm:p-7">
          <Avatar id="planificador" tamano={48} />
          <div className="flex-1">
            <p className="font-semibold">El Planificador agregó un refuerzo a tu plan</p>
            <p className="text-sm text-tinta-2">Solo de lo que sigue flojo. Cuando lo hagas, vuelve a evaluarte.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Boton variante="secundario" onClick={() => onIr("repaso")}>
              Ver mi plan
            </Boton>
            <Boton onClick={() => void prepararReevaluacion(clase.id)}>Otra reevaluación</Boton>
          </div>
        </div>
      )}

      <details className="group rounded-3xl bg-hoja shadow-suave ring-1 ring-linea">
        <summary className="flex cursor-pointer list-none items-center justify-between p-6">
          <span className="flex items-center gap-3">
            {reev.correccion && (
              <span className="titulo rounded-xl px-2.5 py-1 text-sm font-bold" style={{ background: colorNota(reev.correccion.nota20).suave }}>
                {reev.correccion.nota20}/20
              </span>
            )}
            <span className="titulo text-lg font-bold">Ver la corrección de tu reevaluación</span>
          </span>
          <Icono nombre="abajo" className="transition group-open:rotate-180" />
        </summary>
        <div className="border-t border-linea p-4 sm:p-6">
          <ResultadoExamen intento={reev} temas={temas} />
        </div>
      </details>
    </div>
  );
}
