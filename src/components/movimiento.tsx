"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import { zona } from "@/lib/cliente/conductor";
import { hoyEn } from "@/lib/fechas";
import { cx, numeroEs } from "./ui";

/* Movimiento de UNA sola vez (SPEC §5.3 y §10): nada se repite en bucle.
   Con <Activity> el estado vive en refs/estado de React: al volver a la ruta no se rearma. */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const CONSULTA_REDUCIDO = "(prefers-reduced-motion: reduce)";

/* ---------- Preferencias del navegador ---------- */

function suscribirReducido(avisar: () => void): () => void {
  const mq = window.matchMedia(CONSULTA_REDUCIDO);
  mq.addEventListener("change", avisar);
  return () => mq.removeEventListener("change", avisar);
}

/** `true` si la persona pidió menos movimiento. `false` en el servidor. */
export function useMovimientoReducido(): boolean {
  return useSyncExternalStore(
    suscribirReducido,
    () => window.matchMedia(CONSULTA_REDUCIDO).matches,
    () => false,
  );
}

const sinSuscripcion = () => () => {};

/** "AAAA-MM-DD" de hoy en la zona del estudiante; "" en el servidor (y en la hidratación). */
export function useHoy(): string {
  return useSyncExternalStore(sinSuscripcion, () => hoyEn(zona()), () => "");
}

/* ---------- Visibilidad ---------- */

/** Umbrales escalonados hasta `umbral`, para notar también los bloques más altos que la pantalla. */
function escalones(umbral: number): number[] {
  const u = Math.max(0, Math.min(1, umbral));
  const lista = [0, 0.05, 0.1, 0.15, 0.25, 0.35, 0.5].filter((x) => x < u);
  return [...lista, u];
}

/** Ya se ve lo suficiente: la fracción pedida del bloque, o esa fracción de la pantalla si es muy alto. */
function seVe(e: IntersectionObserverEntry, umbral: number): boolean {
  if (!e.isIntersecting) return false;
  if (e.intersectionRatio >= umbral - 0.001) return true;
  const alto = e.rootBounds?.height ?? window.innerHeight;
  return e.intersectionRect.height >= alto * umbral;
}

/**
 * Pasa a `true` UNA sola vez, cuando el elemento cruza el umbral
 * (por defecto: la mitad del elemento, dentro del 75 % superior de la pantalla).
 * Con movimiento reducido es `true` de inmediato.
 */
export function useVisto<T extends Element>(
  ref: RefObject<T | null>,
  o?: { umbral?: number; margen?: string },
): boolean {
  const reducido = useMovimientoReducido();
  const [visto, setVisto] = useState(false);
  const umbral = o?.umbral ?? 0.5;
  const margen = o?.margen ?? "0px 0px -25% 0px";

  useEffect(() => {
    if (visto || reducido) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => seVe(e, umbral))) {
          setVisto(true);
          obs.disconnect();
        }
      },
      { rootMargin: margen, threshold: escalones(umbral) },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [ref, umbral, margen, visto, reducido]);

  return visto || reducido;
}

/* ---------- Aparecer ---------- */

type EstadoAparecer = "" | "ya" | "esperando" | "visto";

/**
 * Revela su contenido (sube 24 px) UNA vez, cuando se ve. Lo que ya está en pantalla al
 * cargar se queda quieto. El servidor lo pinta visible (`data-aparecer=""`) y con las
 * animaciones hijas en pausa; así Subrayado, Marcador, barras y sellos esperan al bloque.
 * No envolver el hero (tiene que pintarse ya).
 */
export function Aparecer({
  children,
  as = "div",
  retraso,
  evento,
  id,
  className,
  style,
  "aria-label": ariaLabel,
}: {
  children: ReactNode;
  as?: "div" | "section" | "li" | "article" | "ul" | "ol";
  /** ms antes de revelarse (en filas: 90/120 ms entre una y otra). */
  retraso?: number;
  /** Momento clave: espera a que se vea la mitad del bloque. */
  evento?: boolean;
  id?: string;
  className?: string;
  style?: CSSProperties;
  "aria-label"?: string;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const estado = useRef<EstadoAparecer>("");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const poner = (e: EstadoAparecer) => {
      estado.current = e;
      el.setAttribute("data-aparecer", e);
    };
    // Ya se mostró una vez (p. ej. al volver con <Activity>): no se rearma.
    if (estado.current === "ya" || estado.current === "visto") {
      el.setAttribute("data-aparecer", estado.current);
      return;
    }
    const reducido = window.matchMedia(CONSULTA_REDUCIDO).matches;
    const caja = el.getBoundingClientRect();
    if (reducido || typeof IntersectionObserver === "undefined" || caja.top < window.innerHeight * 0.85) {
      poner("ya");
      return;
    }
    poner("esperando");
    const umbral = evento ? 0.5 : 0.15;
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => seVe(e, umbral))) {
          poner("visto");
          obs.disconnect();
        }
      },
      { rootMargin: evento ? "0px 0px -25% 0px" : "0px 0px -15% 0px", threshold: escalones(umbral) },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [evento]);

  const estilo: CSSProperties | undefined =
    retraso !== undefined ? ({ ...style, "--retraso": `${retraso}ms` } as ConVariables) : style;
  // Para TypeScript basta un tipo: todas las etiquetas posibles son HTMLElement.
  const Etiqueta = as as "div";

  return (
    <Etiqueta
      ref={ref as RefObject<HTMLDivElement | null>}
      id={id}
      className={className}
      style={estilo}
      data-aparecer=""
      aria-label={ariaLabel}
    >
      {children}
    </Etiqueta>
  );
}

/* ---------- Contador ---------- */

const salidaCubica = (t: number) => 1 - Math.pow(1 - t, 3);

/**
 * Cifra que sube de `desde` a `hasta` UNA vez, cuando se ve (curva 1 − (1 − t)³).
 * Con movimiento reducido muestra `hasta` directo. El lector de pantalla siempre oye `hasta`.
 */
export function Contador({
  desde,
  hasta,
  ms = 700,
  retraso = 0,
  decimales = 0,
  className,
}: {
  desde: number;
  hasta: number;
  ms?: number;
  retraso?: number;
  decimales?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const visto = useVisto(ref);
  const reducido = useMovimientoReducido();
  const [valor, setValor] = useState(desde);
  const [terminado, setTerminado] = useState(false);

  useEffect(() => {
    if (!visto || reducido || terminado) return;
    let cuadro = 0;
    let inicio = -1;
    const paso = (ahora: number) => {
      if (inicio < 0) inicio = ahora + Math.max(0, retraso);
      const t = ms <= 0 ? 1 : Math.max(0, Math.min(1, (ahora - inicio) / ms));
      setValor(desde + (hasta - desde) * salidaCubica(t));
      if (t < 1) cuadro = requestAnimationFrame(paso);
      else setTerminado(true);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [visto, reducido, terminado, desde, hasta, ms, retraso]);

  const mostrado = reducido || terminado ? hasta : valor;
  return (
    <span ref={ref} className={cx("tabular-nums", className)}>
      <span aria-hidden>{numeroEs(mostrado, decimales)}</span>
      <span className="sr-only">{numeroEs(hasta, decimales)}</span>
    </span>
  );
}

/* ---------- Sello ---------- */

/**
 * Sello circular que se estampa UNA vez (decorativo, aria-hidden).
 * Texto que se usa: «LISTO PARA EL EXAMEN · REPAZO · ».
 */
export function Sello({
  texto,
  centro,
  color = "currentColor",
  fondo = "transparent",
  tamano = 120,
  giro = -8,
  retraso = 0,
  className,
}: {
  texto: string;
  centro?: string;
  color?: string;
  fondo?: string;
  tamano?: number;
  giro?: number;
  retraso?: number;
  className?: string;
}) {
  const idCirculo = `sello-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const estilo: ConVariables = { rotate: `${giro}deg`, "--retraso": `${retraso}ms` };
  // Circunferencia del camino de r = 44: el texto se reparte parejo en toda la vuelta.
  const vuelta = 2 * Math.PI * 44;
  return (
    <svg
      aria-hidden
      viewBox="0 0 120 120"
      width={tamano}
      height={tamano}
      className={cx("shrink-0 animate-sello overflow-visible", className)}
      style={estilo}
    >
      <defs>
        <path id={idCirculo} d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0" fill="none" />
      </defs>
      <circle cx="60" cy="60" r="56" strokeWidth="3" style={{ stroke: color, fill: fondo }} />
      <circle cx="60" cy="60" r="34" fill="none" strokeWidth="1.5" strokeDasharray="2 3" style={{ stroke: color }} />
      <text
        style={{
          fill: color,
          fontFamily: "var(--font-display)",
          fontWeight: 700,
          fontSize: 10.5,
          letterSpacing: 2.2,
        }}
      >
        <textPath href={`#${idCirculo}`} textLength={vuelta - 2} lengthAdjust="spacing">
          {texto.toLocaleUpperCase("es")}
        </textPath>
      </text>
      {centro ? (
        <text
          x="60"
          y="60"
          textAnchor="middle"
          dominantBaseline="central"
          className="cifra"
          style={{ fill: color, fontSize: 30 }}
        >
          {centro}
        </text>
      ) : (
        <path
          d="M47 61l9 9 18-20"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: color }}
        />
      )}
    </svg>
  );
}
