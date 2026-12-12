import Link from "next/link";
import type { ReactNode } from "react";
import { Icono, cx } from "@/components/ui";

/* Piezas comunes de la landing. Sin "use client": las usa también el servidor. */

/** Ancho de las secciones (1280) con su margen lateral. */
export const CONTENEDOR = "mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-10";

/** Títulos con serifa (Literata, peso normal), como en las referencias editoriales. */
export const SERIFA = "font-lectura font-normal tracking-[-0.025em]";

/** Rótulo chico sobre un título («Simulacro», «Funciones»…). */
export function Antetitulo({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("font-lectura text-[13px] leading-5 text-tinta-2", className)}>{children}</p>;
}

type Tono = "oscuro" | "claro" | "borde" | "petroleo";

const TONOS: Record<Tono, string> = {
  oscuro: "bg-tinta text-hoja hover:bg-[#2f2924]",
  petroleo: "bg-petroleo text-hoja hover:bg-petroleo-oscuro",
  claro: "bg-hoja text-tinta hover:bg-white",
  borde: "border border-tinta/25 bg-transparent text-tinta hover:border-tinta/60",
};

/** Botón-enlace en píldora. `flecha` agrega → al final. */
export function Pildora({
  href,
  children,
  tono = "oscuro",
  grande = false,
  flecha = false,
  className,
}: {
  href: string;
  children: ReactNode;
  tono?: Tono;
  grande?: boolean;
  flecha?: boolean;
  className?: string;
}) {
  const clases = cx(
    "inline-flex items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap",
    "transition-[background-color,border-color,translate] duration-200 hover:-translate-y-px motion-reduce:hover:translate-y-0",
    grande ? "h-12 px-6 text-[15px]" : "h-10 px-[18px] text-[14px]",
    TONOS[tono],
    className,
  );
  const contenido = (
    <>
      {children}
      {flecha && <Icono nombre="flecha" tamano={16} />}
    </>
  );
  return href.startsWith("#") ? (
    <a href={href} className={clases}>
      {contenido}
    </a>
  ) : (
    <Link href={href} className={clases}>
      {contenido}
    </Link>
  );
}

/** Ventana de la app dibujada: tres puntos arriba y fondo de papel. */
export function Ventana({
  children,
  className,
  grises = false,
  derecha,
}: {
  children: ReactNode;
  className?: string;
  /** Puntos grises (ventanas dentro de tarjetas) en vez de los tres colores. */
  grises?: boolean;
  /** Algo a la derecha de los puntos (por ejemplo, un botón «Compartir»). */
  derecha?: ReactNode;
}) {
  const puntos = grises ? ["#d9d4ca", "#d9d4ca", "#d9d4ca"] : ["#ee6a5f", "#f5bd4f", "#61c454"];
  return (
    <div
      className={cx(
        "overflow-hidden rounded-[14px] border border-[rgb(30_26_22/0.08)] bg-[#faf8f3]",
        "shadow-[0_1px_2px_rgb(30_26_22/0.06),0_30px_60px_-24px_rgb(30_26_22/0.35)]",
        className,
      )}
    >
      <div className="flex h-10 items-center gap-[7px] px-4">
        {puntos.map((c, i) => (
          <span key={i} className="size-[10px] rounded-full" style={{ background: c }} />
        ))}
        {derecha && <div className="ml-auto">{derecha}</div>}
      </div>
      {children}
    </div>
  );
}

/** Chip chico de la ventana («Hoy», «Examen jue 17»…). */
export function ChipVentana({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        "inline-flex h-6 items-center gap-1.5 rounded-full border border-[rgb(30_26_22/0.12)] px-2.5 text-[11.5px] text-tinta-2",
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Fila de título + texto en dos columnas (secciones de funciones). */
export function FilaTitulo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid gap-3 border-t border-[rgb(30_26_22/0.12)] pt-5 md:grid-cols-[1fr_minmax(0,400px)] md:gap-10">
      <h3 className={cx(SERIFA, "text-[22px] leading-[1.2] md:text-[24px]")}>{titulo}</h3>
      <p className="text-[15px] leading-[1.55] text-tinta-2">{children}</p>
    </div>
  );
}
