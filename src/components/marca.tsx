import type { CSSProperties, ReactNode } from "react";
import { cx } from "./ui";

/* Marca y énfasis. Sin "use client": lo importa el servidor. API congelada (SPEC §5.2). */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

export function Logo({ className, tamano = 30 }: { className?: string; tamano?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <svg viewBox="0 0 32 32" width={tamano} height={tamano} aria-hidden className="shrink-0">
        <rect width="32" height="32" rx="9" fill="#1E1A16" />
        <path d="M23.8 11.5A9 9 0 1 0 25 17" stroke="#E5A436" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <path d="M24.7 6.6l-.9 5.2-5.1-1.1" stroke="#E5A436" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M11.9 16.3l2.9 2.9 5.1-5.5" stroke="#FFFDF9" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="titulo text-[22px] font-extrabold leading-none tracking-tight">Repazo</span>
    </span>
  );
}

/** Tres trazos hechos a mano (viewBox 0 0 300 24), para no repetir el mismo en toda la página. */
const TRAZOS = {
  1: "M4 15.5C58 8.2 121 5.6 182 7.4c42 1.2 79 4.5 114 9.4",
  2: "M5 13C70 17 150 6 218 9c30 1.3 55 4 78 7.5",
  3: "M3 16c40-6 92-10 150-9 52 .9 98 3.6 143 1.6",
} as const;

/**
 * Palabra destacada con un subrayado hecho a mano que se dibuja UNA vez y queda dibujado.
 * Una por título y nunca en cursiva. Dentro de un `Aparecer`, espera a que el bloque se vea.
 */
export function Subrayado({
  children,
  color = "#E5A436",
  retraso = 250,
  forma = 1,
  grosor = 8,
  className,
}: {
  children: ReactNode;
  color?: string;
  /** ms antes de empezar a dibujarse. */
  retraso?: number;
  forma?: 1 | 2 | 3;
  grosor?: number;
  className?: string;
}) {
  const estilo: ConVariables = { stroke: color, "--retraso": `${retraso}ms` };
  return (
    <span className={cx("relative inline-block whitespace-nowrap", className)}>
      <span className="relative z-[1]">{children}</span>
      <svg
        aria-hidden
        viewBox="0 0 300 24"
        preserveAspectRatio="none"
        className="pointer-events-none absolute -bottom-[0.1em] left-[-3%] z-0 h-[0.42em] w-[106%] overflow-visible"
      >
        <path
          className="trazo-mano"
          pathLength={1}
          d={TRAZOS[forma] ?? TRAZOS[1]}
          fill="none"
          strokeWidth={grosor}
          strokeLinecap="round"
          style={estilo}
        />
      </svg>
    </span>
  );
}

/**
 * Resaltado mostaza que se pinta UNA vez, para la frase clave de un texto. Sin cursiva.
 * El fondo se calcula sobre la frase entera (box-decoration-break: slice), así se pinta
 * en orden de lectura aunque ocupe varias líneas.
 */
export function Marcador({
  children,
  retraso = 0,
  className,
}: {
  children: ReactNode;
  /** ms antes de empezar a pintarse. */
  retraso?: number;
  className?: string;
}) {
  const estilo: ConVariables = {
    backgroundColor: "transparent",
    backgroundImage: "linear-gradient(var(--color-marcador), var(--color-marcador))",
    backgroundRepeat: "no-repeat",
    backgroundSize: "100% 100%",
    boxDecorationBreak: "slice",
    WebkitBoxDecorationBreak: "slice",
    color: "inherit",
    fontStyle: "normal",
    "--retraso": `${retraso}ms`,
  };
  return (
    <mark className={cx("animate-pintar -mx-[0.12em] rounded-[3px] px-[0.12em]", className)} style={estilo}>
      {children}
    </mark>
  );
}
