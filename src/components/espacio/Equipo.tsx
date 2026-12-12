"use client";

import { useId, useState } from "react";
import { useAgentesActivos, zona } from "@/lib/cliente/conductor";
import { ahoraEn, horaLegible } from "@/lib/fechas";
import { PASOS, type AgenteId, type Clase, type Paso } from "@/lib/tipos";
import { AGENTES, ORDEN_AGENTES } from "../agentes";
import { LineaMovimiento, TarjetaDecision, fraccionDe, ultimoDe } from "../agentes-piezas";
import type { ResumenClase } from "../estadoClase";
import { ETIQUETA_PASO } from "../estadoClase";
import { RetratoAgente } from "../RetratoAgente";
import { AnilloAvance, Marco, Pestanas, Rotulo, Tarjeta, cx, estiloBoton, idPanel, idPestana, numeroEs, plural } from "../ui";

/*
 * Tu equipo: quién trabaja ahora, qué te toca a ti y lo que decidió cada agente
 * con su porqué. Desde 1024 vive fijo en la columna derecha; debajo, se abre desde la tira.
 */

const VISIBLES_DECISIONES = 6;
const VISIBLES_TODO = 14;

/** «Ir al simulacro», «Ir al plan de repaso»… */
const IR_A: Record<Paso, string> = {
  captura: "Ir a tu clase",
  material: "Ir al material",
  simulacro: "Ir al simulacro",
  diagnostico: "Ir al diagnóstico",
  repaso: "Ir al plan de repaso",
  reevaluacion: "Ir a la reevaluación",
};

function hora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return horaLegible(ahoraEn(zona(), d));
}

type Estado = "trabajando" | "ciclo" | "error" | "teToca" | "espera";

const CHIP: Record<Estado, string> = {
  trabajando: "bg-tinta text-hoja",
  ciclo: "bg-salvia-suave text-salvia-oscuro",
  error: "bg-coral-suave text-coral-oscuro",
  teToca: "bg-mostaza-suave text-mostaza-oscuro",
  espera: "bg-papel-2 text-gris",
};

export function Equipo({
  clase,
  teToca,
  onIr,
}: {
  clase: Clase;
  teToca?: ResumenClase["teToca"];
  onIr?: (p: Paso) => void;
}) {
  const activos = useAgentesActivos(clase.id);
  const idBase = useId();
  const [pestana, setPestana] = useState<"decisiones" | "todo" | null>(null);
  const [todasDecisiones, setTodasDecisiones] = useState(false);
  const [todoCompleto, setTodoCompleto] = useState(false);
  // Lo que ya estaba al abrir la clase no destella; lo que llega con la página abierta, sí.
  const [conocidas] = useState(() => new Set(clase.actividad.map((a) => a.id)));

  const movimientos = [...clase.actividad].reverse();
  const decisiones = movimientos.filter((a) => a.tipo === "decision");
  const pasoConError = PASOS.find((p) => clase.pasos[p] === "error");
  // Solo «Listo para el examen» cierra el ciclo. Con «Un refuerzo más» o «Repasar de nuevo»
  // manda lo que te toca (Espacio arma ese aviso si resumenClase no trae uno).
  const cicloCompleto = clase.pasos.reevaluacion === "listo" && clase.ajuste?.siguiente_paso === "listo_para_examen";
  const reevaluacion = [...clase.intentos].reverse().find((i) => i.tipo === "reevaluacion" && i.correccion);
  const simulacro = [...clase.intentos].reverse().find((i) => i.tipo === "simulacro" && i.correccion);

  const estado: Estado = activos.length
    ? "trabajando"
    : cicloCompleto
      ? "ciclo"
      : pasoConError
        ? "error"
        : teToca
          ? "teToca"
          : "espera";
  const textoChip = {
    trabajando: `${numeroEs(activos.length)} trabajando`,
    ciclo: "Ciclo completo",
    error: "Hubo un problema",
    teToca: "Tu turno",
    espera: "En espera",
  }[estado];

  const valor = pestana ?? (decisiones.length ? "decisiones" : "todo");
  const listaDecisiones = todasDecisiones ? decisiones : decisiones.slice(0, VISIBLES_DECISIONES);
  const listaTodo = todoCompleto ? movimientos : movimientos.slice(0, VISIBLES_TODO);

  // Desde 1024, en la columna derecha, fijo a 8 px del riel (que mide 68 px desde 1024). El
  // <aside> mide la fila más 5rem (se mete en el pb-24 de <main>), así el equipo nunca queda
  // debajo del riel al llegar al final de la página.
  // Mide lo que la fila (h-[calc(100%-5rem)]) hasta el tope de la ventana, y nunca menos que lo
  // suyo (min-h-min). La lista va con basis-0: no estira la fila cuando el panel es corto.
  return (
    <Marco
      tono="var(--color-petroleo-suave)"
      className="flex flex-col p-5 lg:sticky lg:top-[140px] lg:h-[calc(100%-5rem)] lg:max-h-[calc(100dvh-156px)] lg:min-h-min"
    >
      {/* 1 · Cabecera */}
      <div className="flex shrink-0 items-center justify-between gap-3">
        <h2 className="titulo text-tarjeta text-tinta">Tu equipo</h2>
        <span
          key={estado}
          className={cx(
            "inline-flex h-7 shrink-0 animate-pop items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold leading-none",
            CHIP[estado],
          )}
        >
          {estado === "trabajando" && <span aria-hidden className="size-1.5 rounded-full bg-mostaza" />}
          {textoChip}
        </span>
      </div>

      {/* 2 · Caja explicativa (nadie trabaja) */}
      {!activos.length && (cicloCompleto || pasoConError || teToca) && (
        <Tarjeta className="mt-4 shrink-0 p-4">
          {cicloCompleto ? (
            <>
              <p className="text-[15px] font-semibold leading-[22px] text-tinta">Ya puedes rendir tu examen.</p>
              {simulacro?.correccion && reevaluacion?.correccion && (
                <p className="mt-1 text-[14px] leading-5 text-tinta-2">
                  De {numeroEs(simulacro.correccion.nota20)} a{" "}
                  <b className="font-semibold text-salvia-oscuro">{numeroEs(reevaluacion.correccion.nota20)}</b> en tu
                  reevaluación.
                </p>
              )}
            </>
          ) : pasoConError ? (
            <>
              <p className="text-[15px] font-semibold leading-[22px] text-tinta">
                Algo falló en «{ETIQUETA_PASO[pasoConError].largo}»
              </p>
              <p className="mt-1 text-[14px] leading-5 text-tinta-2">Ábrelo para ver qué pasó y cómo seguir.</p>
              {onIr && (
                <button type="button" onClick={() => onIr(pasoConError)} className={cx(estiloBoton("suave", "sm"), "mt-3")}>
                  {IR_A[pasoConError]}
                </button>
              )}
            </>
          ) : teToca ? (
            <>
              <p className="text-[15px] font-semibold leading-[22px] text-tinta">{teToca.titulo}</p>
              <p className="mt-1 text-[14px] leading-5 text-tinta-2">{teToca.detalle}</p>
              {onIr && (
                <button type="button" onClick={() => onIr(teToca.paso)} className={cx(estiloBoton("suave", "sm"), "mt-3")}>
                  {IR_A[teToca.paso]}
                </button>
              )}
            </>
          ) : null}
        </Tarjeta>
      )}

      {/* 3 · Los 7 retratos */}
      <ul className="mt-4 grid shrink-0 grid-cols-7 justify-items-center gap-1.5">
        {ORDEN_AGENTES.map((id) => (
          <RetratoFila key={id} id={id} clase={clase} activo={activos.includes(id)} />
        ))}
      </ul>

      {/* 4 · Ahora */}
      {activos.length > 0 && (
        <div className="mt-5 shrink-0">
          <Rotulo color="var(--color-petroleo-oscuro)">Ahora</Rotulo>
          {activos.map((id) => (
            <Ahora key={id} id={id} clase={clase} />
          ))}
        </div>
      )}

      {/* 5 · Decisiones / Todo */}
      {movimientos.length === 0 ? (
        <p className="mt-5 text-[14px] leading-5 text-gris">Aquí verás cada paso y cada decisión del equipo.</p>
      ) : (
        <>
          <Pestanas
            etiqueta="Lo que hizo tu equipo"
            idBase={idBase}
            tamano="sm"
            claro
            className="mt-5 shrink-0 sm:w-full!"
            opciones={[
              { id: "decisiones", texto: "Decisiones", cuenta: decisiones.length },
              { id: "todo", texto: "Todo", cuenta: movimientos.length },
            ]}
            valor={valor}
            onCambio={(id) => setPestana(id === "todo" ? "todo" : "decisiones")}
          />
          {/* El panel de la pestaña que no se ve existe vacío: su aria-controls no queda colgando. */}
          <div
            role="tabpanel"
            hidden
            id={idPanel(idBase, valor === "todo" ? "decisiones" : "todo")}
            aria-labelledby={idPestana(idBase, valor === "todo" ? "decisiones" : "todo")}
          />
          <div
            role="tabpanel"
            id={idPanel(idBase, valor)}
            aria-labelledby={idPestana(idBase, valor)}
            className="barra-fina -mx-2 mt-3 min-h-0 flex-1 overflow-y-auto px-2 pb-2 pt-1 lg:min-h-30 lg:basis-0 lg:pb-6 lg:[mask-image:linear-gradient(to_bottom,#000_calc(100%-24px),transparent)]"
          >
            {valor === "decisiones" ? (
              decisiones.length === 0 ? (
                <p className="text-[14px] leading-5 text-gris">
                  Todavía no hay decisiones. Cuando el equipo decida algo, aquí verás qué y por qué.
                </p>
              ) : (
                <>
                  <ul className="space-y-3">
                    {listaDecisiones.map((d) => (
                      <li key={d.id}>
                        <TarjetaDecision
                          agente={d.agente}
                          que={d.msg}
                          porQue={d.detalle}
                          hora={hora(d.en)}
                          nueva={!conocidas.has(d.id)}
                        />
                      </li>
                    ))}
                  </ul>
                  {decisiones.length > VISIBLES_DECISIONES && (
                    <button
                      type="button"
                      onClick={() => setTodasDecisiones(!todasDecisiones)}
                      aria-expanded={todasDecisiones}
                      className={cx(estiloBoton("fantasma", "sm"), "mt-2 -ml-2")}
                    >
                      {todasDecisiones
                        ? "Ver menos"
                        : decisiones.length === 1
                          ? "Ver la decisión"
                          : `Ver las ${numeroEs(decisiones.length)} decisiones`}
                    </button>
                  )}
                </>
              )
            ) : (
              <>
                <ul className="space-y-3.5">
                  {listaTodo.map((m) => (
                    <li key={m.id}>
                      <LineaMovimiento mov={m} />
                    </li>
                  ))}
                </ul>
                {movimientos.length > VISIBLES_TODO && (
                  <button
                    type="button"
                    onClick={() => setTodoCompleto(!todoCompleto)}
                    aria-expanded={todoCompleto}
                    className={cx(estiloBoton("fantasma", "sm"), "mt-2 -ml-2")}
                  >
                    {todoCompleto
                      ? "Ver menos"
                      : movimientos.length === 1
                        ? "Ver el movimiento"
                        : `Ver los ${plural(movimientos.length, "movimiento", "movimientos")}`}
                  </button>
                )}
              </>
            )}
          </div>
        </>
      )}
    </Marco>
  );
}

/* ---------- Piezas ---------- */

function RetratoFila({ id, clase, activo }: { id: AgenteId; clase: Clase; activo: boolean }) {
  const a = AGENTES[id];
  const ultimo = ultimoDe(clase, id);
  const frac = activo ? fraccionDe(ultimo?.msg) : null;
  const error = !activo && ultimo?.tipo === "error";
  const estado = activo ? "trabajando" : error ? "tuvo un problema" : ultimo ? "listo" : "sin empezar";
  const comun = {
    id,
    encuadre: "busto" as const,
    activo,
    progreso: frac ? frac.hecho / frac.total : null,
    listo: !activo && !error && !!ultimo,
    error,
    apagado: !activo && !ultimo,
  };
  return (
    <li title={`${a.nombre}: ${estado}`} className="grid place-items-center">
      {/* 36 px bajo 640 y entre 1024 y 1279 (columnas angostas), 40 px en lo demás */}
      <span className="inline-flex sm:hidden lg:inline-flex xl:hidden">
        <RetratoAgente {...comun} tamano={36} />
      </span>
      <span className="hidden sm:inline-flex lg:hidden xl:inline-flex">
        <RetratoAgente {...comun} tamano={40} />
      </span>
      <span className="sr-only">
        {a.nombre}: {estado}
      </span>
    </li>
  );
}

function Ahora({ id, clase }: { id: AgenteId; clase: Clase }) {
  const a = AGENTES[id];
  const msg = ultimoDe(clase, id)?.msg;
  const frac = fraccionDe(msg);
  return (
    <Tarjeta className="mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-3.5 p-4">
      <RetratoAgente id={id} tamano={44} activo progreso={frac ? frac.hecho / frac.total : null} className="mt-0.5" />
      {/* El chip solo va si cabe junto al nombre (columna ≥ 12rem): así las tarjetas de «Ahora»
          miden lo mismo y nunca hay un chip que baja a otra línea en una y en la otra no. */}
      <div className="@container min-w-0">
        <p className="flex items-center gap-2">
          <span className="truncate text-[15px] font-semibold leading-6" style={{ color: a.oscuro }}>
            {a.nombre}
          </span>
          <span
            className="hidden h-6 shrink-0 items-center rounded-full px-2.5 text-[12px] font-semibold leading-none @min-[12rem]:inline-flex"
            style={{ background: a.suave, color: a.oscuro }}
          >
            Trabajando
          </span>
        </p>
        <div aria-live="polite">
          {msg && (
            <p key={msg} className="mt-1 animate-aparecer text-[15px] leading-[22px] text-tinta-2">
              {msg}
            </p>
          )}
        </div>
      </div>
      {frac ? (
        <AnilloAvance
          valor={frac.hecho / frac.total}
          etiqueta={`${frac.hecho} de ${frac.total}`}
          tamano={44}
          grosor={4}
          color={a.color}
          fondo="var(--color-papel-2)"
        >
          <span className="cifra text-[13px] tracking-[-0.02em] text-tinta">
            {frac.hecho}/{frac.total}
          </span>
        </AnilloAvance>
      ) : (
        <span />
      )}
    </Tarjeta>
  );
}
