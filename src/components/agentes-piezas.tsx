/*
 * Piezas del equipo que comparten los paneles de la clase (E, F, G y H).
 * Sin "use client" y sin hooks: solo arman lo que reciben. Los retratos (cliente) van por RetratoAgente.
 */
import type { ReactNode } from "react";
import type { ActividadAgente, AgenteId, Clase } from "@/lib/tipos";
import { AGENTES } from "./agentes";
import { RetratoAgente } from "./RetratoAgente";
import { AnilloAvance, Marco, Rotulo, Tarjeta, cx } from "./ui";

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
            <div className="flex shrink-0 items-start">
              <RetratoDoble agente={agentes[0]} chico={56} grande={72} encuadre="busto" className="relative" />
              {segundo && (
                <RetratoDoble
                  agente={segundo}
                  chico={56}
                  grande={72}
                  encuadre="busto"
                  className="relative -ml-4 mt-3"
                  claseRetrato="ring-4 ring-hoja"
                />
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
            <b className="font-semibold text-tinta">Por qué:</b> {pegar(porQue)}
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
