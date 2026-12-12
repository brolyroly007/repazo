"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import type { Pregunta, Tema } from "@/lib/esquemas";
import type { CorreccionPregunta, DominioTema, Intento } from "@/lib/tipos";
import { RetratoAgente } from "../../RetratoAgente";
import { titularDominio } from "../../estadoClase";
import { Aparecer } from "../../movimiento";
import {
  AnilloAvance,
  Aviso,
  Chip,
  Cifra,
  Icono,
  Marco,
  Pestanas,
  Rotulo,
  Tarjeta,
  cx,
  idPanel,
  idPestana,
  numeroEs,
} from "../../ui";
import { LETRAS } from "./Pregunta";

/*
 * Resultado del simulacro, el momento grande:
 *   1. marco del color de la nota con el anillo y el titular en positivo;
 *   2. «Cuánto dominas cada tema» montado sobre su borde, con las filas flojas resaltadas;
 *   3. «Revisa tus respuestas» con pestañas.
 * También guarda los colores de nivel y de nota que reexporta Examen.tsx.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string>;

export const NIVELES: Record<DominioTema["nivel"], { texto: string; color: string; suave: string; oscuro: string }> = {
  domina: { texto: "Lo dominas", color: "#4FA67A", suave: "#DCF0E4", oscuro: "#22573C" },
  en_progreso: { texto: "A medias", color: "#E5A436", suave: "#FBEED2", oscuro: "#8A5A00" },
  flojo: { texto: "Flojo", color: "#EF6F57", suave: "#FDE3DC", oscuro: "#9C3A26" },
};

/** Color de una nota sobre 20: ≥14 salvia · 11–13 mostaza · ≤10 coral. */
export function colorNota(n: number): { color: string; suave: string; oscuro: string } {
  if (n >= 14) return { color: "#4FA67A", suave: "#DCF0E4", oscuro: "#22573C" };
  if (n >= 11) return { color: "#E5A436", suave: "#FBEED2", oscuro: "#8A5A00" };
  return { color: "#EF6F57", suave: "#FDE3DC", oscuro: "#9C3A26" };
}

/** 92 → «92 %» (con espacio que no se corta). */
export function porcentaje(n: number): string {
  return `${numeroEs(Math.round(n))} %`;
}

/**
 * Los textos de los agentes traen espacios normales: «100 %» o «7:00 p. m.» se partían en dos
 * líneas. Aquí esos espacios pasan a ser de no separación.
 */
export function sinCortes(t: string): string {
  return t
    .replace(/(\d) %/g, "$1 %")
    .replace(/(\d{1,2}:\d{2}) ([ap])\. ?m\./g, "$1 $2. m.");
}

export function nombreTema(temas: Tema[], id: string): string {
  return temas.find((t) => t.id === id)?.nombre ?? "Tema";
}

/** Minutos entre el inicio y la entrega (sin pasar del límite del examen). null si no se sabe. */
function minutosUsados(i: Intento): number | null {
  if (!i.fin) return null;
  const ms = new Date(i.fin).getTime() - new Date(i.inicio).getTime();
  if (!Number.isFinite(ms) || ms <= 0) return null;
  return Math.max(1, Math.min(i.examen.minutos, Math.round(ms / 60_000)));
}

/* ---------- Anillo de la nota ---------- */

/**
 * Anillo de 200 px (148 en un panel de menos de @2xl) que se llena una vez, con la nota al centro.
 * Se escala con CSS en vez de montar dos anillos: así no se repite la animación al cambiar de ancho.
 */
export function AnilloNota({
  valor,
  centro,
  color,
  fondo = "var(--color-hoja)",
  colorTexto = "var(--color-tinta)",
  colorDe20 = "var(--color-gris)",
  etiqueta,
  className,
}: {
  /** 0..1 */
  valor: number;
  centro: ReactNode;
  color: string;
  fondo?: string;
  colorTexto?: string;
  colorDe20?: string;
  etiqueta: string;
  className?: string;
}) {
  return (
    <div className={cx("relative size-[148px] shrink-0 @2xl:size-[200px]", className)}>
      <div className="absolute top-0 left-0 origin-top-left scale-[0.74] @2xl:scale-100">
        <AnilloAvance valor={valor} etiqueta={etiqueta} tamano={200} grosor={12} color={color} fondo={fondo}>
          <span className="flex flex-col items-center" style={{ color: colorTexto }}>
            {centro}
            <span className="mt-1.5 text-[16px] leading-none font-medium" style={{ color: colorDe20 }}>
              de 20
            </span>
          </span>
        </AnilloAvance>
      </div>
    </div>
  );
}

/**
 * Cómo se ordenan el anillo, la cabeza (rótulo + titular) y el cuerpo (texto y cifras) del
 * resultado y del cierre del ciclo. Se usa en una rejilla:
 *   · menos de @xl: todo apilado;
 *   · @xl a @2xl (p. ej. 604 px de panel a 1024): el anillo de 148 al lado de la cabeza y el
 *     cuerpo debajo, a todo el ancho; así el anillo no queda solo con la fila vacía a su derecha;
 *   · desde @2xl: el anillo de 200 a la izquierda, centrado, y la cabeza y el cuerpo a su derecha.
 */
export const COMPOSICION_NOTA = {
  /** Sin el espacio entre columnas: lo pone cada uno (el cierre deja lugar al sello). */
  rejilla: "@xl:grid-cols-[auto_minmax(0,1fr)] @xl:items-center",
  anillo: "@xl:mb-0 @2xl:row-span-2",
  cabeza: "@2xl:self-end",
  cuerpo: "@xl:col-span-2 @2xl:col-span-1 @2xl:self-start",
} as const;

/** Tamaño de la cifra dentro del anillo: 88 px (recortado) si es entera; más chica con decimales. */
export function claseCifraAnillo(n: number): string {
  return Number.isInteger(n) ? "cifra text-[88px] leading-[0.92]" : "cifra text-[60px] leading-none";
}

/* ---------- 1. Marco de la nota ---------- */

function MarcoNota({ intento }: { intento: Intento }) {
  const c = intento.correccion!;
  const tono = colorNota(c.nota20);
  const titular = titularDominio(c.dominio) || "Tu examen ya está corregido.";
  const om = intento.examen.preguntas.filter((p) => p.tipo === "opcion_multiple");
  const omBien = om.filter((p) => c.preguntas.find((x) => x.id === p.id)?.veredicto === "correcta").length;
  const minutos = minutosUsados(intento);
  const enCero = c.dominio.filter((d) => d.porcentaje === 0).length;
  const flojos = c.dominio.filter((d) => d.nivel === "flojo").length;

  return (
    <Marco tono={tono.suave} className={cx("grid p-6 pb-16 sm:p-10 sm:pb-20 @xl:gap-x-8 @2xl:gap-x-10", COMPOSICION_NOTA.rejilla)}>
      <AnilloNota
        valor={c.nota20 / 20}
        etiqueta={`Nota: ${numeroEs(c.nota20)} de 20`}
        color={tono.color}
        centro={<span className={claseCifraAnillo(c.nota20)}>{numeroEs(c.nota20)}</span>}
        className={cx("mb-7 drop-shadow-[0_10px_18px_rgb(74_46_20/0.14)]", COMPOSICION_NOTA.anillo)}
      />
      <div className={cx("min-w-0", COMPOSICION_NOTA.cabeza)}>
        <Rotulo color={tono.oscuro}>{intento.tipo === "simulacro" ? "Paso 3 · Simulacro" : "Paso 6 · Reevaluación"}</Rotulo>
        <h2 className="titulo mt-2 text-panel text-tinta">{titular}</h2>
      </div>
      {/* Este bloque es su propio @container: las cifras van en una fila si caben y si no, en 2 × 2. */}
      <div className={cx("@container/cifras mt-3 min-w-0 @xl:mt-6 @2xl:mt-3", COMPOSICION_NOTA.cuerpo)}>
        {c.resumen && (
          <p className="max-w-[62ch] text-[16px] leading-[26px] text-tinta-2">{sinCortes(c.resumen)}</p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-5 @md/cifras:flex @md/cifras:flex-wrap @md/cifras:gap-x-8">
          <Cifra valor={numeroEs(c.puntaje)} unidad={` de ${numeroEs(c.maximo)}`} etiqueta="puntos" />
          {om.length > 0 && (
            <Cifra valor={omBien} unidad={` de ${om.length}`} etiqueta="opción múltiple" />
          )}
          {minutos !== null && <Cifra valor={minutos} unidad=" min" etiqueta="que usaste" />}
          {enCero > 0 ? (
            <Cifra
              valor={enCero}
              etiqueta={enCero === 1 ? "tema en 0 %" : "temas en 0 %"}
              punto="var(--color-coral)"
              tono="var(--color-coral-oscuro)"
            />
          ) : flojos > 0 ? (
            <Cifra
              valor={flojos}
              etiqueta={flojos === 1 ? "tema flojo" : "temas flojos"}
              punto="var(--color-coral)"
              tono="var(--color-coral-oscuro)"
            />
          ) : null}
        </div>
      </div>
    </Marco>
  );
}

/* ---------- 2. Dominio por tema ---------- */

/** Barra de dominio (0–100) que crece una vez. Un 0 % deja un muñón coral de 6 px. */
export function BarraNivel({
  valor,
  color,
  retraso,
  etiqueta,
  className = "mt-2.5",
}: {
  valor: number;
  color: string;
  retraso: number;
  etiqueta: string;
  className?: string;
}) {
  const v = Math.max(0, Math.min(100, valor));
  const relleno: ConVariables = {
    width: v > 0 ? `max(6px, ${v}%)` : "6px",
    background: v > 0 ? color : "var(--color-coral)",
    "--retraso": `${retraso}ms`,
  };
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v)}
      aria-label={etiqueta}
      className={cx("h-2.5 w-full overflow-hidden rounded-full bg-[rgb(30_26_22/0.08)]", className)}
    >
      <div className="h-full origin-left animate-crecer-x rounded-full" style={relleno} />
    </div>
  );
}

export function DominioPorTema({ dominio, temas }: { dominio: DominioTema[]; temas: Tema[] }) {
  return (
    <ul className="space-y-1">
      {dominio.map((d, i) => {
        const n = NIVELES[d.nivel];
        const flojo = d.nivel === "flojo";
        const nombre = nombreTema(temas, d.tema_id);
        return (
          <li key={d.tema_id} className={cx("-mx-3 rounded-caja px-3 py-3", flojo && "bg-coral-suave/60")}>
            <div className="flex items-start justify-between gap-3">
              <p className="min-w-0 text-[16px] leading-6 font-semibold text-tinta">{nombre}</p>
              <div className="flex shrink-0 items-center gap-2.5">
                <span className={cx("cifra text-[18px]", flojo ? "text-coral-oscuro" : "text-tinta")}>
                  {porcentaje(d.porcentaje)}
                </span>
                <Chip fondo={flojo ? "var(--color-hoja)" : n.suave} color={n.oscuro}>
                  {n.texto}
                </Chip>
              </div>
            </div>
            <BarraNivel
              valor={d.porcentaje}
              color={n.color}
              retraso={150 + i * 70}
              etiqueta={`${nombre}: ${porcentaje(d.porcentaje)}`}
            />
            {d.diagnostico && <p className="mt-2 text-[14px] leading-5 text-gris">{sinCortes(d.diagnostico)}</p>}
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- 3. Revisión de respuestas ---------- */

const VEREDICTOS: Record<CorreccionPregunta["veredicto"], { texto: string; suave: string; oscuro: string }> = {
  correcta: { texto: "Correcta", suave: "#DCF0E4", oscuro: "#22573C" },
  parcial: { texto: "A medias", suave: "#FBEED2", oscuro: "#8A5A00" },
  incorrecta: { texto: "Incorrecta", suave: "#FDE3DC", oscuro: "#9C3A26" },
  sin_responder: { texto: "Sin responder", suave: "#F4EDE0", oscuro: "#3A332C" },
};

function Caja({ tono, children }: { tono: "coral" | "salvia" | "papel"; children: ReactNode }) {
  const fondo = { coral: "bg-coral-suave", salvia: "bg-salvia-suave", papel: "bg-papel-2" }[tono];
  return <div className={cx("rounded-caja p-3 text-[15px] leading-[22px] text-tinta", fondo)}>{children}</div>;
}

function TarjetaRevision({
  p,
  i,
  cp,
  elegida,
  texto,
  tema,
}: {
  p: Pregunta;
  i: number;
  cp?: CorreccionPregunta;
  elegida?: number;
  texto?: string;
  tema: string;
}) {
  const v = VEREDICTOS[cp?.veredicto ?? "sin_responder"];
  const acerto = p.tipo === "opcion_multiple" && elegida !== undefined && elegida === p.correcta;
  return (
    <Tarjeta className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2">
        <Rotulo as="span">Pregunta {i + 1}</Rotulo>
        <Chip fondo={v.suave} color={v.oscuro}>
          {v.texto}
        </Chip>
        <span className="text-meta text-gris">
          {numeroEs(cp?.puntaje ?? 0)} de {numeroEs(p.puntos)} · {tema}
        </span>
      </div>
      <p className="mt-3 whitespace-pre-line text-[17px] leading-[27px] font-semibold text-tinta">{p.enunciado}</p>

      {p.tipo === "opcion_multiple" ? (
        <div className="mt-4 space-y-2">
          {elegida === undefined ? (
            <Caja tono="papel">No la respondiste.</Caja>
          ) : acerto ? (
            <Caja tono="salvia">
              <span className="inline-flex items-start gap-2">
                <Icono nombre="check" tamano={18} className="mt-0.5 text-salvia-oscuro" />
                <span>
                  <b className="font-semibold">Elegiste {LETRAS[elegida]}:</b> {p.opciones[elegida]}
                </span>
              </span>
            </Caja>
          ) : (
            <Caja tono="coral">
              <b className="font-semibold">Elegiste {LETRAS[elegida]}:</b> {p.opciones[elegida]}
            </Caja>
          )}
          {!acerto && p.correcta >= 0 && (
            <Caja tono="salvia">
              <b className="font-semibold">Correcta {LETRAS[p.correcta]}:</b> {p.opciones[p.correcta]}
            </Caja>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-2">
          <div className="rounded-caja bg-papel-2 p-4">
            <p className="text-rotulo text-gris uppercase">Tu respuesta</p>
            <p className="lectura mt-1 text-[16px] whitespace-pre-line text-tinta">{texto?.trim() || "No la respondiste."}</p>
          </div>
          <div className="rounded-caja bg-salvia-suave p-4">
            <p className="text-rotulo text-salvia-oscuro uppercase">Respuesta esperada</p>
            <p className="lectura mt-1 text-[16px] text-tinta">{p.respuesta_modelo}</p>
          </div>
        </div>
      )}

      {cp?.comentario ? (
        <div className="mt-4 flex items-start gap-3">
          <RetratoAgente id="corrector" tamano={28} etiqueta="Corrector" className="mt-px" />
          <p className="min-w-0 text-[15px] leading-[22px] text-tinta-2">{sinCortes(cp.comentario)}</p>
        </div>
      ) : (
        cp?.veredicto !== "correcta" &&
        p.explicacion && (
          <p className="mt-4 text-[15px] leading-[22px] text-tinta-2">
            <b className="font-semibold text-tinta">Por qué:</b> {sinCortes(p.explicacion)}
          </p>
        )
      )}
    </Tarjeta>
  );
}

export function RevisionRespuestas({
  intento,
  temas,
  superficie = true,
}: {
  intento: Intento;
  temas: Tema[];
  /** Con su propia superficie pizarra (por defecto). Sin ella, cuando ya va dentro de un bloque de color. */
  superficie?: boolean;
}) {
  const base = useId();
  const c = intento.correccion;
  const filas = intento.examen.preguntas.map((p, i) => ({ p, i, cp: c?.preguntas.find((x) => x.id === p.id) }));
  const fallas = filas.filter((f) => f.cp?.veredicto !== "correcta");
  const [vista, setVista] = useState<"fallas" | "todas">(fallas.length ? "fallas" : "todas");
  const lista = vista === "fallas" ? fallas : filas;
  const otra = vista === "fallas" ? "todas" : "fallas";

  return (
    <section
      aria-labelledby={`${base}-titulo`}
      className={cx(superficie && "rounded-marco bg-pizarra-suave/55 p-3 sm:p-5")}
    >
      <div className={cx("flex flex-wrap items-center justify-between gap-3", superficie && "px-2 pt-2 sm:px-1 sm:pt-0")}>
        <h3 id={`${base}-titulo`} className="titulo text-tarjeta text-tinta">
          Revisa tus respuestas
        </h3>
        <Pestanas
          etiqueta="Qué preguntas ver"
          idBase={base}
          claro
          tamano="sm"
          opciones={[
            { id: "fallas", texto: "Las que fallé", cuenta: fallas.length },
            { id: "todas", texto: "Todas", cuenta: filas.length },
          ]}
          valor={vista}
          onCambio={(v) => setVista(v === "todas" ? "todas" : "fallas")}
        />
      </div>
      <div role="tabpanel" id={idPanel(base, vista)} aria-labelledby={idPestana(base, vista)} className="mt-4">
        {lista.length === 0 ? (
          <Aviso tipo="exito">No fallaste ninguna pregunta.</Aviso>
        ) : (
          <ol className="space-y-3 sm:space-y-4">
            {lista.map(({ p, i, cp }) => (
              <li key={p.id}>
                <TarjetaRevision
                  p={p}
                  i={i}
                  cp={cp}
                  elegida={intento.respuestas[p.id]?.opcion}
                  texto={intento.respuestas[p.id]?.texto}
                  tema={nombreTema(temas, p.tema_id)}
                />
              </li>
            ))}
          </ol>
        )}
      </div>
      {/* El panel de la otra pestaña existe vacío y oculto: así su aria-controls apunta a algo. */}
      <div role="tabpanel" id={idPanel(base, otra)} aria-labelledby={idPestana(base, otra)} hidden />
    </section>
  );
}

/* ---------- Todo junto ---------- */

export function ResultadoSimulacro({
  intento,
  temas,
  accion,
}: {
  intento: Intento;
  temas: Tema[];
  /** Botón del final («Ver mi diagnóstico →»). */
  accion?: ReactNode;
}) {
  const c = intento.correccion;
  if (!c) return null;
  return (
    <div className="space-y-8">
      <div>
        <MarcoNota intento={intento} />
        <div className="relative z-10 -mt-10 px-2 sm:px-4">
          <Aparecer>
            <Tarjeta className="p-5 sm:p-7">
              <h3 className="titulo text-tarjeta text-tinta">Cuánto dominas cada tema</h3>
              <div className="mt-3">
                <DominioPorTema dominio={c.dominio} temas={temas} />
              </div>
            </Tarjeta>
          </Aparecer>
        </div>
      </div>
      <RevisionRespuestas intento={intento} temas={temas} />
      {accion && <div className="flex justify-end">{accion}</div>}
    </div>
  );
}
