import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from "react";

export function cx(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(" ");
}

type Variante = "principal" | "secundario" | "suave" | "fantasma" | "acento";
type Tamano = "sm" | "md" | "lg";

const VARIANTES: Record<Variante, string> = {
  principal:
    "bg-tinta text-hoja shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_8px_20px_-8px_rgb(30_26_22/0.55)] hover:-translate-y-px hover:bg-[#2b2520]",
  acento:
    "bg-mostaza text-tinta shadow-[0_1px_0_rgb(255_255_255/0.35)_inset,0_8px_20px_-10px_rgb(180_120_20/0.7)] hover:-translate-y-px hover:bg-[#eaad45]",
  secundario:
    "bg-hoja text-tinta ring-1 ring-linea shadow-suave hover:-translate-y-px hover:ring-[rgb(30_26_22/0.18)]",
  suave: "bg-papel-2 text-tinta hover:bg-papel-3",
  fantasma: "text-tinta-2 hover:bg-papel-2 hover:text-tinta",
};

const TAMANOS: Record<Tamano, string> = {
  sm: "h-9 px-3.5 text-sm gap-1.5 rounded-xl",
  md: "h-11 px-5 text-[15px] gap-2 rounded-xl",
  lg: "h-14 px-7 text-base gap-2.5 rounded-2xl",
};

export function estiloBoton(variante: Variante = "principal", tamano: Tamano = "md"): string {
  return cx(
    "inline-flex items-center justify-center font-semibold whitespace-nowrap select-none",
    "transition duration-150 ease-out active:translate-y-0 disabled:pointer-events-none disabled:opacity-45",
    VARIANTES[variante],
    TAMANOS[tamano],
  );
}

export function Boton({
  variante = "principal",
  tamano = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; tamano?: Tamano }) {
  return <button type={type} className={cx(estiloBoton(variante, tamano), className)} {...props} />;
}

export function Tarjeta({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx("rounded-3xl bg-hoja ring-1 ring-linea shadow-media", className)}
      {...props}
    />
  );
}

export function Chip({
  children,
  color,
  fondo,
  className,
}: {
  children: ReactNode;
  color?: string;
  fondo?: string;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold",
        !fondo && "bg-papel-2 text-tinta-2",
        className,
      )}
      style={fondo ? { background: fondo, color: color ?? "var(--color-tinta)" } : undefined}
    >
      {children}
    </span>
  );
}

export function Barra({
  valor,
  color = "var(--color-tinta)",
  fondo = "var(--color-papel-2)",
  alto = 8,
  className,
}: {
  valor: number; // 0..1
  color?: string;
  fondo?: string;
  alto?: number;
  className?: string;
}) {
  return (
    <div
      className={cx("w-full overflow-hidden rounded-full", className)}
      style={{ background: fondo, height: alto }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(valor * 100)}
    >
      <div
        className="h-full rounded-full transition-[width] duration-500 ease-out"
        style={{ width: `${Math.max(0, Math.min(1, valor)) * 100}%`, background: color }}
      />
    </div>
  );
}

export function Esqueleto({ lineas = 3, className }: { lineas?: number; className?: string }) {
  return (
    <div className={cx("space-y-3", className)} aria-hidden>
      {Array.from({ length: lineas }, (_, i) => (
        <div key={i} className="esqueleto h-3.5" style={{ width: `${92 - ((i * 17) % 35)}%` }} />
      ))}
    </div>
  );
}

export function Escribiendo({ className }: { className?: string }) {
  return (
    <span className={cx("puntos-escribiendo inline-flex items-center gap-1", className)} aria-label="trabajando">
      <span />
      <span />
      <span />
    </span>
  );
}

export function Aviso({
  tipo = "info",
  children,
  className,
}: {
  tipo?: "info" | "error" | "exito";
  children: ReactNode;
  className?: string;
}) {
  const estilos = {
    info: "bg-cielo-suave text-[#1f4f78]",
    error: "bg-coral-suave text-[#8a2f1d]",
    exito: "bg-salvia-suave text-[#22573c]",
  }[tipo];
  return (
    <div className={cx("rounded-2xl px-4 py-3 text-sm leading-relaxed", estilos, className)} role={tipo === "error" ? "alert" : undefined}>
      {children}
    </div>
  );
}

/* Íconos de trazo (24 px, trazo 1.8): un solo estilo en toda la app. */
const ICONOS = {
  flecha: "M5 12h14M13 6l6 6-6 6",
  atras: "M19 12H5M11 18l-6-6 6-6",
  check: "M5 12.5l4.2 4.2L19 7",
  x: "M6 6l12 12M18 6L6 18",
  descargar: "M12 4v11M7 10.5l5 5 5-5M5 20h14",
  reloj: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  calendario: "M7 3v3M17 3v3M4 8.5h16M5.5 5h13A1.5 1.5 0 0 1 20 6.5v12a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5v-12A1.5 1.5 0 0 1 5.5 5z",
  reintentar: "M20 12a8 8 0 1 1-2.34-5.66M20 4v4.5h-4.5",
  basura: "M4 7h16M10 11v6M14 11v6M6 7l1 12.5A1.5 1.5 0 0 0 8.5 21h7a1.5 1.5 0 0 0 1.5-1.5L18 7M9 7V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V7",
  mas: "M12 5v14M5 12h14",
  externo: "M14 4h6v6M20 4l-9 9M18 14v4.5a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10",
  ojo: "M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  chispa: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  abajo: "M6 9l6 6 6-6",
  microfono: "M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3",
  pantalla: "M4 5h16v11H4zM9 20h6M12 16v4",
  candado: "M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z",
} as const;

export type NombreIcono = keyof typeof ICONOS;

export function Icono({ nombre, className, tamano = 18 }: { nombre: NombreIcono; className?: string; tamano?: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={tamano}
      height={tamano}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cx("shrink-0", className)}
      aria-hidden
    >
      <path d={ICONOS[nombre]} />
    </svg>
  );
}
