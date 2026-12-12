/*
 * Piezas del equipo que comparten los paneles de la clase (E, F, G y H).
 * Sin "use client" y sin hooks: solo arman lo que reciben. Los retratos (cliente) van por RetratoAgente.
 */
import type { ReactNode } from "react";
import type { ActividadAgente, AgenteId, Clase } from "@/lib/tipos";
import { AGENTES } from "./agentes";
import { RetratoAgente } from "./RetratoAgente";
import { AnilloAvance, Boton, Icono, Marco, Rotulo, Tarjeta, cx } from "./ui";

/* ---------- Ayudas ---------- */

/** «Diapositiva 4 de 9» → { hecho: 4, total: 9 }. Si no hay «N de M», null. */
export function fraccionDe(msg?: string | null): { hecho: number; total: number } | null {
  const m = msg?.match(/(\d+)\s+de\s+(\d+)/);
  if (!m) return null;
  const hecho = Number(m[1]);
  const total = Number(m[2]);
  if (!total || hecho > total) return null;
  return { hecho, total };
}

/** El movimiento más reciente de un agente. */
export function ultimoDe(c: Clase, agente: AgenteId): ActividadAgente | undefined {
  for (let i = c.actividad.length - 1; i >= 0; i--) {
    if (c.actividad[i].agente === agente) return c.actividad[i];
  }
  return undefined;
}

/** Los n movimientos más recientes de un agente, del más nuevo al más viejo. */
export function ultimosDe(c: Clase, agente: AgenteId, n: number): ActividadAgente[] {
  const salida: ActividadAgente[] = [];
  for (let i = c.actividad.length - 1; i >= 0 && salida.length < n; i--) {
    if (c.actividad[i].agente === agente) salida.push(c.actividad[i]);
  }
  return salida;
}

/** «100 %» y «7:00 p. m.» sin cortes de línea en medio (los textos de los agentes traen espacio normal). */
function pegar(t: string): string {
  return t.replace(/(\d) %/g, "$1 %").replace(/(\d{1,2}:\d{2}) ([ap])\. ?m\./g, "$1 $2. m.");
}

/** Nombres que siguen con mayúscula aunque vayan después de dos puntos. */
const PROPIOS = new Set(["Google", "Repazo", "Deepgram", "Word", "PowerPoint", "Calendar"]);

/**
 * Lo que sigue a «Por qué:» va en minúscula, como en el resto de la portada
 * («Por qué: en tu simulacro…»). Los modelos lo escriben con mayúscula. Respeta siglas
 * («IA», «PDF») y nombres propios (los agentes, Google…).
 */
export function trasDosPuntos(t: string): string {
  const m = t.match(/^(\s*)([A-ZÁÉÍÓÚÑÜ])([a-záéíóúñü]*)(?![A-Za-zÁÉÍÓÚÑÜáéíóúñü0-9])/);
  if (!m) return t;
  const palabra = m[2] + m[3];
  if (PROPIOS.has(palabra) || Object.values(AGENTES).some((a) => a.nombre === palabra)) return t;
  return m[1] + m[2].toLocaleLowerCase("es") + t.slice(m[1].length + 1);
}

/** «7:42 p. m.» en la hora del navegador. */
function horaDe(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const h = d.getHours();
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? "a. m." : "p. m."}`;
}

/** Retrato que cambia de tamaño bajo 640 px (dos tamaños exactos, para que el anillo y el recorte cuadren). */
function RetratoDoble({
  agente,
  chico,
  grande,
  className,
  claseRetrato,
  ...resto
}: {
  agente: AgenteId;
  chico: number;
  grande: number;
  className?: string;
  claseRetrato?: string;
  activo?: boolean;
  progreso?: number | null;
  encuadre?: "auto" | "entero" | "busto" | "cara";
}) {
  return (
    <>
      <span className={cx("inline-flex sm:hidden", className)}>
        <RetratoAgente id={agente} forma="cuadro" tamano={chico} className={claseRetrato} {...resto} />
      </span>
      <span className={cx("hidden sm:inline-flex", className)}>
        <RetratoAgente id={agente} forma="cuadro" tamano={grande} className={claseRetrato} {...resto} />
      </span>
    </>
  );
}

/* ---------- Cabecera de un paso ---------- */

/**
 * Marco teñido con el retrato del agente, rótulo, título y cifras. Lo que va en `children`
 * se monta sobre su borde inferior (tarjetas blancas encima del color).
 */
export function CabeceraPaso({
  agentes,
  rotulo,
  titulo,
  bajada,
  cifras,
  acciones,
  tono,
  children,
}: {
  agentes: AgenteId[];
  rotulo: string;
  titulo: ReactNode;
  bajada?: ReactNode;
  cifras?: ReactNode;
  acciones?: ReactNode;
  tono?: string;
  children?: ReactNode;
}) {
  const principal = AGENTES[agentes[0]];
  const segundo = agentes[1];
  return (
    <div>
      <Marco diagonal tono={tono ?? principal.suave} className="p-5 pb-14 sm:p-8 sm:pb-16">
        <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between md:gap-8">
          <div className="flex min-w-0 flex-col items-start gap-4 sm:flex-row sm:gap-5">
            {/* Con dos agentes ninguno tapa la cara del otro: bajo 640 el segundo es una insignia
                de 32 px en la esquina de abajo del primero (tapa menos del 15 %, y nunca la cara);
                desde 640 van lado a lado. */}
            <div className={cx("flex shrink-0 items-start gap-2", segundo && "mb-2 sm:mb-0")}>
              <span className="relative inline-flex">
                <RetratoDoble agente={agentes[0]} chico={56} grande={72} encuadre="busto" />
                {segundo && (
                  <span className="absolute -right-4 -bottom-3 inline-flex sm:hidden">
                    <RetratoAgente
                      id={segundo}
                      forma="cuadro"
                      tamano={32}
                      encuadre="cara"
                      className="ring-[3px] ring-hoja"
                    />
                  </span>
                )}
              </span>
              {segundo && (
                <span className="hidden sm:inline-flex">
                  <RetratoAgente id={segundo} forma="cuadro" tamano={72} encuadre="busto" />
                </span>
              )}
            </div>
            <div className="min-w-0 pt-0.5">
              <Rotulo color={principal.oscuro}>{rotulo}</Rotulo>
              <h2 className="titulo mt-1.5 text-panel text-tinta">{titulo}</h2>
              {bajada && <div className="mt-2 max-w-[62ch] text-[16px] leading-[26px] text-tinta-2">{bajada}</div>}
              {cifras && <div className="mt-5">{cifras}</div>}
            </div>
          </div>
          {acciones && <div className="flex shrink-0 flex-wrap items-center gap-3 md:justify-end">{acciones}</div>}
        </div>
      </Marco>
      {children && <div className="relative z-10 -mt-10 space-y-5 px-2 sm:px-4">{children}</div>}
    </div>
  );
}

/* ---------- Un agente trabajando ---------- */

/**
 * La espera: retrato con su anillo de avance, lo último que hizo y la lista de lo que va a
 * entregar. Reemplaza a los esqueletos y a los puntos que saltan: lo vivo son los datos que llegan.
 */
export function TrabajandoAgente({
  agente,
  titulo,
  detalle,
  entregables,
  movimientos,
  className,
}: {
  agente: AgenteId;
  titulo: string;
  detalle?: string | null;
  entregables?: { texto: string; listo: boolean }[];
  movimientos?: ActividadAgente[];
  className?: string;
}) {
  const a = AGENTES[agente];
  const frac = fraccionDe(detalle);
  const avance = frac ? frac.hecho / frac.total : null;
  const recientes = movimientos?.length
    ? [...movimientos].sort((x, y) => y.en.localeCompare(x.en)).slice(0, 3)
    : [];
  const anillo = (tamano: number, grosor: number, letra: string) =>
    frac && (
      <AnilloAvance
        valor={frac.hecho / frac.total}
        etiqueta={`${frac.hecho} de ${frac.total}`}
        tamano={tamano}
        grosor={grosor}
        color={a.color}
        fondo="var(--color-hoja)"
      >
        <span className={cx("cifra text-tinta", letra)}>
          {frac.hecho}/{frac.total}
        </span>
      </AnilloAvance>
    );

  return (
    <Marco
      tono={a.suave}
      className={cx(
        "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-5 p-6 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:p-8",
        className,
      )}
    >
      <div className="flex flex-col items-center gap-3">
        <RetratoDoble agente={agente} chico={72} grande={96} activo progreso={avance} encuadre="entero" />
        {frac && <div className="sm:hidden">{anillo(48, 5, "text-[13px]")}</div>}
      </div>

      <div className="min-w-0">
        <p className="flex items-center gap-2 text-rotulo uppercase" style={{ color: a.oscuro }}>
          <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: a.color }} />
          Trabajando ahora
        </p>
        <h3 className="titulo mt-1.5 text-tarjeta text-tinta sm:text-[22px] sm:leading-[28px]">{titulo}</h3>
        <div aria-live="polite" className="mt-1.5 min-h-[22px]">
          {detalle && (
            <p key={detalle} className="animate-aparecer text-[15px] leading-[22px] text-tinta-2">
              {pegar(detalle)}
            </p>
          )}
        </div>

        {entregables && entregables.length > 0 && (
          <ul className="mt-4 space-y-2">
            {entregables.map((e) => (
              <li key={e.texto} className="flex items-center gap-2.5 text-[15px] leading-[22px]">
                <span
                  aria-hidden
                  className="grid size-[18px] shrink-0 place-items-center rounded-full"
                  style={
                    e.listo
                      ? { background: a.color }
                      : { boxShadow: "inset 0 0 0 1.5px var(--color-linea-2)", background: "rgb(255 253 249 / .6)" }
                  }
                >
                  {e.listo && (
                    <svg viewBox="0 0 16 16" width={12} height={12} className="animate-pop">
                      <path
                        d="M3.6 8.4l2.8 2.8 6-6.4"
                        fill="none"
                        stroke={a.sobreColor}
                        strokeWidth={2.4}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </span>
                <span className={e.listo ? "font-medium text-tinta" : "text-tinta-2"}>{e.texto}</span>
                <span className="sr-only">{e.listo ? ": listo" : ": en preparación"}</span>
              </li>
            ))}
          </ul>
        )}

        {recientes.length > 0 && (
          <ul className="mt-4 space-y-3">
            {recientes.map((m) => (
              <li key={m.id}>
                <LineaMovimiento mov={m} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {frac && <div className="hidden sm:block">{anillo(64, 6, "text-[17px]")}</div>}
    </Marco>
  );
}

/* ---------- Un paso que todavía no toca ---------- */

const DIAS_SEMANA = ["L", "M", "M", "J", "V", "S", "D"];

/** Lo que dice el anticipo (es lo único de la tarjeta que se lee; el resto es dibujo). */
const AQUI_VERAS = {
  examen: "Aquí verás tus preguntas, con tiempo.",
  diagnostico: "Aquí verás cuánto dominas cada tema.",
  plan: "Aquí verás tus sesiones de la semana.",
  reevaluacion: "Aquí verás tu nota nueva y cuánto subiste.",
} as const;

type Anticipo = keyof typeof AQUI_VERAS;

/** Filas de temas vacías: con sus nombres si ya se conocen, si no, líneas quietas. */
function FilasTemas({ temas }: { temas: string[] }) {
  const filas = temas.length ? temas.slice(0, 7) : ["", "", "", "", ""];
  return (
    <ul className="space-y-2.5">
      {filas.map((t, i) => (
        <li key={i}>
          {t ? (
            <p className="truncate text-[13px] leading-4 text-gris">{t}</p>
          ) : (
            <div className="esqueleto h-2.5" style={{ width: `${72 - ((i * 13) % 30)}%` }} />
          )}
          <div className="mt-1.5 h-2 rounded-full bg-papel-2 shadow-[inset_0_1px_1px_rgb(74_46_20/0.08)]" />
        </li>
      ))}
    </ul>
  );
}

/** Anillo vacío con una raya en el centro: la nota que todavía no hay. */
function AnilloVacio({ antes }: { antes?: boolean }) {
  return (
    <div className="flex items-center gap-4">
      <AnilloAvance valor={0} etiqueta="Todavía sin nota" tamano={64} grosor={7} animar={false}>
        <span className="cifra text-[18px] text-gris-2">—</span>
      </AnilloAvance>
      <div className="min-w-0 flex-1">
        <p className="cifra text-cifra-s text-gris-2">{antes ? "— → —" : "—/20"}</p>
        <div className="esqueleto mt-2 h-2.5 w-24" />
      </div>
    </div>
  );
}

function DibujoAnticipo({ anticipo, temas }: { anticipo: Anticipo; temas: string[] }) {
  if (anticipo === "plan") {
    return (
      <div className="grid grid-cols-7 gap-1.5">
        {DIAS_SEMANA.map((d, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <span className="text-[11px] font-semibold leading-4 text-gris">{d}</span>
            <span className="h-14 w-full rounded-lg border-[1.5px] border-dashed border-linea-2 bg-papel/60 sm:h-16" />
          </div>
        ))}
        <div className="esqueleto col-span-4 mt-2 h-2.5" />
        <div className="esqueleto col-span-2 mt-2 h-2.5" />
      </div>
    );
  }
  if (anticipo === "examen") {
    return (
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="esqueleto h-2.5 w-20" />
          <span className="text-[15px] font-semibold leading-none tabular-nums text-gris-2">--:--</span>
        </div>
        <div className="esqueleto mt-4 h-3" />
        <div className="esqueleto mt-2 h-3 w-3/4" />
        <ul className="mt-4 space-y-2">
          {["A", "B", "C", "D"].map((l) => (
            <li key={l} className="flex h-9 items-center gap-2.5 rounded-caja bg-papel-2/70 px-2.5">
              <span className="grid size-5 place-items-center rounded-full bg-hoja text-[11px] font-semibold text-gris">
                {l}
              </span>
              <span className="esqueleto h-2 flex-1 bg-papel-3/70" />
            </li>
          ))}
        </ul>
      </div>
    );
  }
  return (
    <div>
      <AnilloVacio antes={anticipo === "reevaluacion"} />
      <div className="mt-5">
        <FilasTemas temas={temas} />
      </div>
    </div>
  );
}

/**
 * Un paso que todavía no toca (simulacro, diagnóstico, plan o reevaluación): el marco con el tono
 * del agente que lo hará, su retrato a color, un título del mismo tamaño en todos los pasos, un
 * anticipo QUIETO de lo que aparecerá (anillo vacío, filas de temas, semana vacía) sobre una hoja
 * blanca y UN botón principal hacia el paso que falta. Llena el alto de la columna desde 1024.
 */
export function PasoPendiente({
  agente,
  titulo,
  detalle,
  rotulo,
  boton,
  onClick,
  anticipo = "diagnostico",
  temas = [],
  className,
}: {
  agente: AgenteId;
  titulo: string;
  detalle?: string;
  /** Por defecto: «Lo prepara el <agente>». */
  rotulo?: string;
  boton?: string;
  onClick?: () => void;
  anticipo?: Anticipo;
  /** Nombres de los temas de la clase (si ya se conocen) para las filas del anticipo. */
  temas?: string[];
  className?: string;
}) {
  const a = AGENTES[agente];
  return (
    <Marco
      tono={a.suave}
      className={cx("@container flex flex-col justify-center p-6 sm:p-10 lg:min-h-[34rem]", className)}
    >
      <div className="mx-auto grid w-full max-w-[50rem] items-center gap-8 @2xl:grid-cols-[minmax(0,1fr)_minmax(0,320px)] @2xl:gap-12">
        <div className="flex min-w-0 flex-col items-start">
          <RetratoDoble agente={agente} chico={64} grande={80} encuadre="busto" />
          <Rotulo color={a.oscuro} className="mt-5">
            {rotulo ?? `Lo prepara el ${a.nombre}`}
          </Rotulo>
          <h2 className="titulo mt-1.5 max-w-[22ch] text-panel text-tinta">{titulo}</h2>
          {detalle && <p className="mt-2 max-w-[46ch] text-[16px] leading-[26px] text-tinta-2">{detalle}</p>}
          {boton && onClick && (
            <Boton variante="principal" className="mt-6" onClick={onClick}>
              {boton} <Icono nombre="flecha" />
            </Boton>
          )}
        </div>

        {/* Dos hojas: la de atrás asoma girada; la de adelante trae el anticipo. */}
        <div className="relative w-full max-w-[360px] @2xl:max-w-none">
          <div
            aria-hidden
            className="absolute inset-0 translate-x-2 translate-y-2 -rotate-2 rounded-tarjeta bg-hoja/60 shadow-suave"
          />
          <Tarjeta className="relative p-5 sm:p-6 @2xl:rotate-1">
            <p className="text-[13px] font-semibold leading-5" style={{ color: a.oscuro }}>
              {AQUI_VERAS[anticipo]}
            </p>
            <div aria-hidden className="mt-4">
              <DibujoAnticipo anticipo={anticipo} temas={temas} />
            </div>
          </Tarjeta>
        </div>
      </div>
    </Marco>
  );
}

/* ---------- Una decisión ---------- */

const TAMANOS_DECISION = {
  normal: { que: "text-[16px] leading-6", porQue: "text-[15px] leading-[22px]", caja: "p-4 sm:p-[18px]" },
  grande: { que: "text-[20px] leading-7", porQue: "text-[15px] leading-[22px]", caja: "p-4 sm:p-[18px]" },
  compacta: { que: "text-[14px] leading-5", porQue: "text-[13px] leading-[19px]", caja: "p-3.5" },
} as const;

/** Una decisión de un agente con su porqué. */
export function TarjetaDecision({
  agente,
  que,
  porQue,
  hora,
  numero,
  nueva,
  tamano = "normal",
  className,
}: {
  agente: AgenteId;
  que: string;
  porQue?: string;
  hora?: string;
  numero?: number;
  nueva?: boolean;
  tamano?: "normal" | "grande" | "compacta";
  className?: string;
}) {
  const a = AGENTES[agente];
  const t = TAMANOS_DECISION[tamano];
  return (
    <Tarjeta
      className={cx(
        t.caja,
        numero !== undefined && "grid grid-cols-[40px_minmax(0,1fr)]",
        nueva && "animate-destello",
        className,
      )}
    >
      {numero !== undefined && (
        <span aria-hidden className="cifra pt-0.5 text-[20px] text-gris-2">
          {String(numero).padStart(2, "0")}.
        </span>
      )}
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <RetratoAgente id={agente} tamano={tamano === "compacta" ? 22 : 24} />
          <p className="min-w-0 flex-1 truncate text-[13px] font-semibold leading-4" style={{ color: a.oscuro }}>
            El {a.nombre} decidió
          </p>
          {hora && <span className="shrink-0 text-[12px] leading-4 text-gris-2">{hora}</span>}
        </div>
        <p className={cx("mt-2 font-semibold text-tinta", t.que)}>{pegar(que)}</p>
        {porQue && (
          <p className={cx("mt-1 text-tinta-2", t.porQue)}>
            <b className="font-semibold text-tinta">Por qué:</b> {pegar(trasDosPuntos(porQue))}
          </p>
        )}
      </div>
    </Tarjeta>
  );
}

/* ---------- Un movimiento de la bitácora ---------- */

/** Una línea de lo que hizo un agente. Las decisiones se dibujan como TarjetaDecision compacta. */
export function LineaMovimiento({ mov }: { mov: ActividadAgente }) {
  const a = AGENTES[mov.agente];
  const hora = horaDe(mov.en);
  if (mov.tipo === "decision") {
    return <TarjetaDecision agente={mov.agente} que={mov.msg} porQue={mov.detalle} hora={hora} tamano="compacta" />;
  }
  const esError = mov.tipo === "error";
  return (
    <div className="flex items-start gap-2.5">
      <RetratoAgente id={mov.agente} tamano={22} className="mt-px" />
      <div className="min-w-0 flex-1">
        <p className="flex items-baseline gap-2">
          <span className="min-w-0 truncate text-[13px] font-semibold leading-5" style={{ color: a.oscuro }}>
            {a.nombre}
          </span>
          {hora && (
            <time dateTime={mov.en} className="shrink-0 text-[12px] leading-5 text-gris">
              {hora}
            </time>
          )}
        </p>
        <p className={cx("text-[14px] leading-5", esError ? "text-coral-oscuro" : "text-tinta-2")}>
          {esError && <b className="font-semibold">Tuvo un problema: </b>}
          {pegar(mov.msg)}
        </p>
        {mov.tipo === "herramienta" && mov.detalle && (
          <span className="mt-1.5 inline-flex h-6 max-w-full items-center truncate rounded-full bg-papel-2 px-2.5 text-[12px] font-medium text-tinta-2">
            {mov.detalle}
          </span>
        )}
      </div>
    </div>
  );
}
