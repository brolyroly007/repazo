"use client";

import type { ReactNode } from "react";
import {
  entregarReevaluacion,
  entregarSimulacro,
  prepararReevaluacion,
  reintentar,
  ultimoIntento,
} from "@/lib/cliente/conductor";
import { fechaHoraLegible } from "@/lib/fechas";
import type { AgenteId, Clase, Paso } from "@/lib/tipos";
import { RetratoAgente } from "../RetratoAgente";
import { AGENTES } from "../agentes";
import { CabeceraPaso, PasoPendiente, TarjetaDecision, TrabajandoAgente, fraccionDe, ultimoDe } from "../agentes-piezas";
import { resumenClase } from "../estadoClase";
import { AnilloAvance, Aviso, Boton, Chip, Icono, Marco, Rotulo, Tarjeta, cx, plural } from "../ui";
import { RendirExamen, ResultadoExamen } from "./Examen";
import { CierreCiclo } from "./evaluacion/CierreCiclo";
import { PlanPropuesto } from "./evaluacion/PlanPropuesto";
import { BarraNivel, NIVELES, ResultadoSimulacro, nombreTema, porcentaje, sinCortes } from "./evaluacion/ResultadoSimulacro";

/*
 * Pasos 3, 4 y 6: simulacro, diagnóstico y reevaluación.
 * Cada panel es un @container: sus cortes dependen del ancho del panel (604 px a 1024,
 * 796 a 1280, 988 a 1920 y 860 en modo examen), no del ancho de la ventana.
 */

/* ---------- Piezas comunes ---------- */

/** Error de un paso: el título dice el problema, el aviso trae el detalle y va el botón de siempre. */
function PanelError({
  agente,
  rotulo,
  titulo,
  mensaje,
  boton,
  onClick,
}: {
  agente: AgenteId;
  rotulo: string;
  titulo: string;
  mensaje?: string;
  boton: string;
  onClick: () => void;
}) {
  return (
    <CabeceraPaso agentes={[agente]} rotulo={rotulo} titulo={titulo} tono="var(--color-coral-suave)">
      <Tarjeta className="p-5 sm:p-6">
        <Aviso tipo="error">{mensaje || "Algo falló en este paso. Vuelve a intentarlo."}</Aviso>
        <Boton className="mt-4" onClick={onClick}>
          <Icono nombre="reintentar" /> {boton}
        </Boton>
      </Tarjeta>
    </CabeceraPaso>
  );
}

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("@container", className)}>{children}</div>;
}

function Siguiente({ texto, onClick }: { texto: string; onClick: () => void }) {
  return (
    <div className="flex justify-end">
      <Boton tamano="lg" onClick={onClick}>
        {texto} <Icono nombre="flecha" />
      </Boton>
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
          <Panel>
            <PanelError
              agente="examinador"
              rotulo="Paso 3 · Simulacro"
              titulo="No se pudo armar tu simulacro"
              mensaje={clase.errores.simulacro}
              boton="Reintentar"
              onClick={() => void reintentar(clase.id, "simulacro")}
            />
          </Panel>
        );
      }
      if (clase.pasos.simulacro === "en_curso" || clase.pasos.material === "en_curso") {
        const mov = ultimoDe(clase, "examinador");
        const encargo = clase.analisis?.encargo_examinador;
        const om = encargo?.preguntas.reduce((s, x) => s + x.opcion_multiple, 0) ?? 0;
        const des = encargo?.preguntas.reduce((s, x) => s + x.desarrollo, 0) ?? 0;
        const frac = fraccionDe(mov?.msg);
        const entregables = encargo
          ? [
              ...(om > 0
                ? [{ texto: plural(om, "pregunta de opción múltiple", "preguntas de opción múltiple"), listo: !!frac && frac.hecho > om }]
                : []),
              ...(des > 0 ? [{ texto: plural(des, "pregunta de desarrollo", "preguntas de desarrollo"), listo: false }] : []),
              { texto: `Límite de ${encargo.minutos} minutos`, listo: false },
            ]
          : undefined;
        return (
          <Panel>
            <TrabajandoAgente
              agente="examinador"
              titulo="El Examinador está armando tu simulacro"
              detalle={mov?.msg ?? "Preguntas de todos los temas, con el peso que les dio tu profe."}
              entregables={entregables}
            />
          </Panel>
        );
      }
      return (
        <Panel>
          <PasoPendiente
            agente="examinador"
            anticipo="examen"
            rotulo="Paso 3 · Simulacro"
            titulo="Tu simulacro llega cuando el equipo lea tu clase"
            detalle="El Examinador arma preguntas de todos los temas, con el peso que les dio tu profe."
            boton={clase.pasos.captura !== "listo" ? "Ver mi clase" : "Ver mi material"}
            onClick={() => onIr(clase.pasos.captura !== "listo" ? "captura" : "material")}
          />
        </Panel>
      );
    }
    return (
      <Panel>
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
      </Panel>
    );
  }

  if (!intento.correccion) {
    if (clase.pasos.simulacro === "error") {
      return (
        <Panel>
          <PanelError
            agente="corrector"
            rotulo="Paso 3 · Simulacro"
            titulo="No se pudo corregir tu simulacro"
            mensaje={clase.errores.simulacro}
            boton="Volver a corregir"
            onClick={() => void reintentar(clase.id, "simulacro")}
          />
        </Panel>
      );
    }
    const desde = intento.fin ?? intento.inicio;
    const movs = clase.actividad.filter((a) => a.agente === "corrector" && a.en >= desde);
    const dijo = (re: RegExp) => movs.some((a) => re.test(a.msg));
    return (
      <Panel>
        <TrabajandoAgente
          agente="corrector"
          titulo="El Corrector está revisando tus respuestas"
          detalle={movs.at(-1)?.msg ?? "Empieza por la opción múltiple y luego lee tus respuestas de desarrollo."}
          entregables={[
            { texto: "Opción múltiple", listo: dijo(/opci[oó]n m[uú]ltiple/i) },
            { texto: "Respuestas de desarrollo", listo: dijo(/\bnota\b/i) },
            { texto: "Dominio por tema", listo: false },
          ]}
        />
      </Panel>
    );
  }

  return (
    <Panel>
      <ResultadoSimulacro
        intento={intento}
        temas={temas}
        accion={
          <Boton tamano="lg" onClick={() => onIr("diagnostico")}>
            Ver mi diagnóstico <Icono nombre="flecha" />
          </Boton>
        }
      />
    </Panel>
  );
}

/* ---------- 4. Diagnóstico ---------- */

export function PanelDiagnostico({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const temas = clase.analisis?.temas ?? [];
  const intento = ultimoIntento(clase, "simulacro");
  const d = clase.diagnostico;

  if (!intento?.correccion) {
    return (
      <Panel>
        <PasoPendiente
          agente="corrector"
          anticipo="diagnostico"
          rotulo="Paso 4 · Diagnóstico"
          titulo="Primero haz tu simulacro"
          detalle="Con tu nota sabremos qué repasar."
          boton="Ir al simulacro"
          onClick={() => onIr("simulacro")}
          temas={temas.map((t) => t.nombre)}
        />
      </Panel>
    );
  }
  if (!d) {
    if (clase.pasos.diagnostico === "error") {
      return (
        <Panel>
          <PanelError
            agente="orquestador"
            rotulo="Paso 4 · Diagnóstico"
            titulo="No se pudo armar tu diagnóstico"
            mensaje={clase.errores.diagnostico}
            boton="Reintentar"
            onClick={() => void reintentar(clase.id, "diagnostico")}
          />
        </Panel>
      );
    }
    return (
      <Panel>
        <TrabajandoAgente
          agente="orquestador"
          titulo="El Orquestador está decidiendo qué repasar"
          detalle={ultimoDe(clase, "orquestador")?.msg ?? "Mira tus errores, la fecha del examen y lo que más pesa en la clase."}
          entregables={[
            { texto: "Temas a repasar", listo: false },
            { texto: "Sesiones", listo: false },
            { texto: "Fecha de reevaluación", listo: false },
          ]}
        />
      </Panel>
    );
  }

  const dominio = intento.correccion.dominio;
  const idsRepasar = new Set(d.temas_a_repasar.map((t) => t.tema_id));
  const fuera = dominio.filter((x) => !idsRepasar.has(x.tema_id));
  const tituloFuera = `${fuera.every((x) => x.nivel === "domina") ? "Ya dominas" : "Fuera del repaso"} · ${plural(fuera.length, "tema", "temas")}`;

  return (
    <Panel className="space-y-8">
      <div>
        {/* Bloque sólido petróleo con el mensaje del Orquestador */}
        <div
          className="sobre-oscuro relative rounded-marco bg-petroleo p-6 pb-14 text-hoja shadow-flotante sm:p-10 sm:pb-16"
          style={{
            backgroundImage:
              "radial-gradient(55% 80% at 100% 0%, rgb(79 166 122 / .32), transparent 70%), radial-gradient(60% 70% at 0% 100%, rgb(15 69 65 / .6), transparent 70%)",
          }}
        >
          <div className="flex flex-col items-start gap-4 @md:flex-row @md:gap-6">
            <div className="shrink-0 rotate-[-3deg]">
              <span className="sm:hidden">
                <RetratoAgente id="orquestador" forma="cuadro" tamano={64} encuadre="busto" />
              </span>
              <span className="hidden sm:block">
                <RetratoAgente id="orquestador" forma="cuadro" tamano={88} encuadre="entero" />
              </span>
            </div>
            <div className="min-w-0">
              <Rotulo as="h2" color="var(--color-petroleo-suave)">
                Paso 4 · Diagnóstico
              </Rotulo>
              <p className="titulo mt-2 text-[22px] leading-[30px] text-hoja sm:text-[28px] sm:leading-9">
                {sinCortes(d.mensaje_estudiante)}
              </p>
            </div>
          </div>
          {/* Los rótulos de las columnas van sobre el bloque, alineados con las tarjetas de abajo */}
          <div className="-mx-4 mt-8 grid gap-5 sm:-mx-6 @3xl:grid-cols-[1.25fr_1fr]">
            <Rotulo as="h3" color="var(--color-petroleo-suave)" className="px-6">
              Vas a repasar · {plural(d.temas_a_repasar.length, "tema", "temas")}
            </Rotulo>
            {fuera.length > 0 && (
              <Rotulo as="h3" color="var(--color-petroleo-suave)" className="hidden px-5 @3xl:block">
                {tituloFuera}
              </Rotulo>
            )}
          </div>
        </div>

        {/*
          Sobre su borde: lo flojo grande y lo dominado chico. Las dos columnas terminan a la
          misma altura: la rejilla estira las dos y cada una reparte su alto entre sus filas.
        */}
        <div className="relative z-10 -mt-10 grid gap-5 px-2 sm:px-4 @3xl:grid-cols-[1.25fr_1fr]">
          {d.temas_a_repasar.length === 0 ? (
            <Tarjeta className="p-6">
              <p className="text-[16px] leading-6 text-tinta-2">Nada urgente: dominas todos los temas.</p>
            </Tarjeta>
          ) : (
            <ul className="flex flex-col gap-4">
              {d.temas_a_repasar.map((t) => {
                const dom = dominio.find((x) => x.tema_id === t.tema_id);
                const n = NIVELES[dom?.nivel ?? "flojo"];
                const alta = t.prioridad === "alta";
                return (
                  <li key={t.tema_id} className="grid flex-1">
                    <Tarjeta className="p-6">
                      <div className="flex items-start justify-between gap-4">
                        {dom && (
                          <p className="cifra text-cifra-l" style={{ color: n.oscuro }}>
                            {porcentaje(dom.porcentaje)}
                            <span className="sr-only"> en el simulacro</span>
                          </p>
                        )}
                        <Chip
                          fondo={alta ? "var(--color-coral-suave)" : "var(--color-mostaza-suave)"}
                          color={alta ? "var(--color-coral-oscuro)" : "var(--color-mostaza-oscuro)"}
                          className="mt-1"
                        >
                          {alta ? "Prioridad alta" : "Prioridad media"}
                        </Chip>
                      </div>
                      <h4 className="mt-3 text-[20px] leading-7 font-semibold text-tinta">{nombreTema(temas, t.tema_id)}</h4>
                      <p className="mt-1.5 text-[16px] leading-6 text-tinta-2">{sinCortes(t.motivo)}</p>
                    </Tarjeta>
                  </li>
                );
              })}
            </ul>
          )}

          {fuera.length > 0 && (
            <div className="flex flex-col">
              <Rotulo as="h3" color="var(--color-salvia-oscuro)" className="mt-3 mb-3 px-1 @3xl:hidden">
                {tituloFuera}
              </Rotulo>
              <Tarjeta className="flex flex-1 flex-col px-5 py-3">
                <ul className="flex flex-1 flex-col divide-y divide-[rgb(30_26_22/0.09)]">
                  {fuera.map((x) => {
                    const n = NIVELES[x.nivel];
                    return (
                      <li key={x.tema_id} className="flex flex-1 items-center gap-3 py-2.5">
                        <AnilloAvance
                          valor={x.porcentaje / 100}
                          etiqueta={porcentaje(x.porcentaje)}
                          tamano={28}
                          grosor={4}
                          color={n.color}
                          fondo="var(--color-papel-3)"
                        />
                        <span className="min-w-0 flex-1 text-[15px] leading-[22px] text-tinta">
                          {nombreTema(temas, x.tema_id)}
                        </span>
                        <span className="cifra shrink-0 text-[16px]" style={{ color: n.oscuro }}>
                          {porcentaje(x.porcentaje)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </Tarjeta>
            </div>
          )}
        </div>
      </div>

      <PlanPropuesto diagnostico={d} />

      {d.decisiones.length > 0 && (
        <Marco as="section" tono="var(--color-petroleo-suave)" className="p-5 sm:p-7" aria-label="Por qué lo decidió así">
          <div className="flex items-center gap-3">
            <RetratoAgente id="orquestador" tamano={32} />
            <h3 className="titulo text-tarjeta text-tinta">Por qué lo decidió así</h3>
          </div>
          <ol className="mt-5 grid gap-3 sm:gap-4 @3xl:grid-cols-2">
            {d.decisiones.map((x, i) => (
              <li key={i} className="grid">
                <TarjetaDecision agente="orquestador" que={sinCortes(x.que)} porQue={sinCortes(x.por_que)} numero={i + 1} />
              </li>
            ))}
          </ol>
        </Marco>
      )}

      <Siguiente texto="Ver mi plan de repaso" onClick={() => onIr("repaso")} />
    </Panel>
  );
}

/* ---------- 6. Reevaluación ---------- */

/**
 * Los temas que va a medir la reevaluación. Es la misma regla que `temasAReevaluar` del
 * conductor: lo que el último ajuste no dio por dominado; si no hay ajuste, lo que el
 * diagnóstico mandó repasar (o lo de las sesiones) y, en último caso, los 2 primeros temas.
 */
function temasAMedir(clase: Clase): string[] {
  const deAjuste = clase.ajuste?.temas.filter((t) => t.estado !== "dominado").map((t) => t.tema_id);
  if (deAjuste?.length) return deAjuste;
  const dominio = ultimoIntento(clase, "simulacro")?.correccion?.dominio ?? [];
  const pedidos = new Set(clase.diagnostico?.temas_a_repasar.map((t) => t.tema_id) ?? []);
  const flojos = dominio.filter((x) => pedidos.has(x.tema_id));
  if (flojos.length) return flojos.map((x) => x.tema_id);
  const deSesiones = new Set(clase.diagnostico?.sesiones.flatMap((s) => s.tema_ids) ?? []);
  const deLasSesiones = dominio.filter((x) => deSesiones.has(x.tema_id));
  if (deLasSesiones.length) return deLasSesiones.map((x) => x.tema_id);
  return clase.analisis?.temas.slice(0, 2).map((t) => t.id) ?? [];
}

export function PanelReevaluacion({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const temas = clase.analisis?.temas ?? [];
  const sim = ultimoIntento(clase, "simulacro");
  const reev = ultimoIntento(clase, "reevaluacion");
  const estado = clase.pasos.reevaluacion;
  const agendada = clase.agenda?.eventos
    .filter((e) => e.tipo === "reevaluacion")
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .at(-1);

  if (!sim?.correccion || !clase.diagnostico) {
    const faltaSimulacro = !sim?.correccion;
    return (
      <Panel>
        <PasoPendiente
          agente="orquestador"
          anticipo="reevaluacion"
          rotulo="Paso 6 · Reevaluación"
          titulo="La reevaluación llega después de tu plan de repaso"
          detalle="Con preguntas nuevas de tus temas flojos, para ver si de verdad mejoraste."
          boton={faltaSimulacro ? "Ir al simulacro" : "Ver mi diagnóstico"}
          onClick={() => onIr(faltaSimulacro ? "simulacro" : "diagnostico")}
        />
      </Panel>
    );
  }

  if (clase.examenReevaluacion) {
    return (
      <Panel>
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
      </Panel>
    );
  }

  const esperandoAjuste = !!reev && !clase.ajuste;
  const aMedir = temasAMedir(clase);

  if (estado === "en_curso") {
    return (
      <Panel>
        {esperandoAjuste ? (
          <TrabajandoAgente
            agente="corrector"
            titulo="El Corrector está comparando con tu simulacro"
            detalle={ultimoDe(clase, "corrector")?.msg ?? "Después, el Orquestador decide qué sigue hasta tu examen."}
            entregables={[
              { texto: "Tu nota nueva", listo: !!reev?.correccion },
              { texto: "Antes y después, tema por tema", listo: false },
              { texto: "Lo que sigue hasta el examen", listo: false },
            ]}
          />
        ) : (
          <TrabajandoAgente
            agente="examinador"
            titulo="El Examinador está preparando preguntas nuevas"
            detalle={ultimoDe(clase, "examinador")?.msg ?? "Solo de los temas que repasaste, distintas a las que ya viste."}
            entregables={aMedir.map((id) => ({ texto: `Preguntas de ${nombreTema(temas, id)}`, listo: false }))}
          />
        )}
      </Panel>
    );
  }

  if (!reev || !clase.ajuste) {
    const r = resumenClase(clase);
    const conError = estado === "error";
    const titulo = esperandoAjuste
      ? "Falta terminar de corregir tu reevaluación"
      : conError
        ? "No se pudo preparar tu reevaluación"
        : "Mide si de verdad mejoraste";
    const boton = esperandoAjuste ? "Terminar de corregir" : conError ? "Reintentar" : "Hacer mi reevaluación ahora";
    const accion = () =>
      void (esperandoAjuste || conError ? reintentar(clase.id, "reevaluacion") : prepararReevaluacion(clase.id));
    return (
      <Panel>
        <CabeceraPaso
          agentes={["examinador", "corrector"]}
          tono={esperandoAjuste || conError ? "var(--color-coral-suave)" : "var(--color-pizarra-suave)"}
          rotulo="Paso 6 · Reevaluación"
          titulo={titulo}
          bajada={
            <>
              <p>Preguntas nuevas solo de tus temas flojos, comparadas tema por tema con tu simulacro.</p>
              {agendada && !esperandoAjuste && (
                <p className="mt-2 flex items-start gap-2 font-medium text-tinta">
                  <Icono nombre="calendario" tamano={16} className="mt-[5px]" />
                  <span>Agendada para el {sinCortes(fechaHoraLegible(agendada.inicio))}</span>
                </p>
              )}
            </>
          }
        >
          <Tarjeta className="p-5 sm:p-7">
            {(esperandoAjuste || conError) && (
              <Aviso tipo="error" className="mb-5">
                {clase.errores.reevaluacion ||
                  (esperandoAjuste
                    ? "Tu reevaluación ya se entregó, pero la corrección no terminó."
                    : "Algo falló al preparar tus preguntas.")}
              </Aviso>
            )}
            {aMedir.length > 0 && (
              <>
                <Rotulo color={AGENTES.examinador.oscuro}>Vas a medir</Rotulo>
                <ul className="mt-3 divide-y divide-[rgb(30_26_22/0.09)]">
                  {aMedir.map((id) => {
                    const dom = sim.correccion!.dominio.find((x) => x.tema_id === id);
                    const n = NIVELES[dom?.nivel ?? "flojo"];
                    return (
                      <li key={id} className="flex items-center gap-5 py-3.5 first:pt-0">
                        <div className="min-w-0 flex-1">
                          <p className="text-[16px] leading-6 font-semibold text-tinta">{nombreTema(temas, id)}</p>
                          {dom && (
                            <BarraNivel
                              valor={dom.porcentaje}
                              color={n.color}
                              retraso={200}
                              etiqueta={`${nombreTema(temas, id)}: ${porcentaje(dom.porcentaje)} en tu simulacro`}
                              className="mt-2"
                            />
                          )}
                        </div>
                        {dom && (
                          <span className="shrink-0 text-right">
                            <span className="cifra block text-[22px]" style={{ color: n.oscuro }}>
                              {porcentaje(dom.porcentaje)}
                            </span>
                            <span className="text-meta text-gris">en tu simulacro</span>
                          </span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
              <Boton tamano="lg" onClick={accion}>
                {conError || esperandoAjuste ? <Icono nombre="reintentar" /> : null}
                {boton}
                {!conError && !esperandoAjuste ? <Icono nombre="flecha" /> : null}
              </Boton>
              {r.sesiones && !esperandoAjuste && (
                <p className="text-[15px] leading-[22px] text-tinta-2">
                  {r.sesiones.hechas >= r.sesiones.total
                    ? `Ya hiciste tus ${plural(r.sesiones.total, "sesión", "sesiones")} de repaso.`
                    : `Llevas ${r.sesiones.hechas} de ${plural(r.sesiones.total, "sesión", "sesiones")}. Si ya repasaste, puedes hacerla ahora.`}
                </p>
              )}
            </div>
          </Tarjeta>
        </CabeceraPaso>
      </Panel>
    );
  }

  return (
    <Panel className="space-y-8">
      {/* «Otra reevaluación» falló: el resultado anterior sigue abajo, pero se avisa y se puede reintentar. */}
      {estado === "error" && (
        <Tarjeta className="p-5 sm:p-6">
          <Aviso tipo="error" titulo="No se pudo preparar tu nueva reevaluación">
            {clase.errores.reevaluacion || "Algo falló al preparar tus preguntas."}
          </Aviso>
          <Boton className="mt-4" onClick={() => void reintentar(clase.id, "reevaluacion")}>
            <Icono nombre="reintentar" /> Reintentar
          </Boton>
        </Tarjeta>
      )}
      <CierreCiclo
        clase={clase}
        reev={reev}
        onIr={onIr}
        otraReevaluacion={
          <Boton onClick={() => void prepararReevaluacion(clase.id)}>Otra reevaluación</Boton>
        }
        correccion={<ResultadoExamen intento={reev} temas={temas} />}
      />
    </Panel>
  );
}
