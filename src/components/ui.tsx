import type {
  ButtonHTMLAttributes,
  CSSProperties,
  HTMLAttributes,
  KeyboardEvent,
  ReactNode,
} from "react";

/* Piezas de interfaz compartidas. Sin "use client" y sin hooks: las importa el servidor.
   API congelada: solo se agrega, nunca se quita ni se renombra. */

/** Estilo en línea que acepta variables CSS (`--tono`, `--retraso`, `--sobre`…). */
type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

export function cx(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(" ");
}

/* ---------- Números en español ---------- */

/** 13.5 → "13,5"; 14 → "14". `decimales` es el máximo (por defecto 1); no deja ceros al final. */
export function numeroEs(n: number, decimales = 1): string {
  if (!Number.isFinite(n)) return "—";
  const d = Math.max(0, Math.min(6, Math.floor(decimales)));
  let s = n.toFixed(d);
  if (s.includes(".")) s = s.replace(/0+$/, "").replace(/\.$/, "");
  if (s === "-0") s = "0";
  return s.replace(".", ",");
}

/** (1, "decisión", "decisiones") → "1 decisión"; (3, …) → "3 decisiones". */
export function plural(n: number, uno: string, varios: string): string {
  return `${numeroEs(n)} ${n === 1 ? uno : varios}`;
}

/* ---------- Botones ---------- */

export type Variante = "principal" | "secundario" | "suave" | "fantasma" | "acento" | "claro";
export type Tamano = "sm" | "md" | "lg";

const VARIANTES: Record<Variante, string> = {
  principal:
    "bg-tinta text-hoja shadow-boton hover:-translate-y-px hover:bg-[#2b2520] active:translate-y-0",
  secundario:
    "bg-hoja text-tinta shadow-suave hover:-translate-y-px hover:shadow-flotante active:translate-y-0",
  suave: "bg-papel-2 text-tinta hover:bg-papel-3",
  fantasma: "bg-transparent text-tinta-2 hover:bg-papel-2 hover:text-tinta",
  acento:
    "bg-mostaza text-tinta shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_2px_4px_rgb(138_90_0/0.18),0_10px_22px_-10px_rgb(138_90_0/0.6)] hover:-translate-y-px hover:bg-[#eaad45] active:translate-y-0",
  claro: "bg-hoja text-tinta shadow-boton hover:-translate-y-px hover:bg-white active:translate-y-0",
};

const TAMANOS: Record<Tamano, string> = {
  sm: "h-9 px-4 text-[14px] gap-1.5",
  md: "h-11 px-5 text-[15px] gap-2",
  lg: "h-14 px-7 text-[16px] gap-2.5",
};

export function estiloBoton(variante: Variante = "principal", tamano: Tamano = "md"): string {
  return cx(
    "inline-flex items-center justify-center rounded-full font-semibold leading-none whitespace-nowrap select-none",
    "transition-[translate,background-color,box-shadow,color] duration-200 ease-salida motion-reduce:hover:translate-y-0",
    "disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45",
    VARIANTES[variante] ?? VARIANTES.principal,
    TAMANOS[tamano] ?? TAMANOS.md,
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

/* ---------- Superficies ---------- */

/** Hoja blanca que flota. Siempre encima de un marco o de un bloque de color (regla 2). */
export function Tarjeta({
  className,
  style,
  giro,
  ...props
}: HTMLAttributes<HTMLDivElement> & { giro?: number }) {
  return (
    <div
      className={cx("rounded-tarjeta bg-hoja shadow-flotante", className)}
      style={giro !== undefined ? { rotate: `${giro}deg`, ...style } : style}
      {...props}
    />
  );
}

/** Marco de color que se funde hacia el papel. No pone padding: lo pone quien lo usa. */
export function Marco({
  tono,
  diagonal,
  as: Etiqueta = "div",
  className,
  style,
  ...props
}: HTMLAttributes<HTMLElement> & {
  tono?: string;
  diagonal?: boolean;
  as?: "div" | "section" | "article" | "header";
}) {
  const estilo: ConVariables = { "--tono": tono ?? "var(--color-mostaza-suave)", ...style };
  return (
    <Etiqueta
      className={cx(diagonal ? "marco-diagonal" : "marco", className)}
      style={estilo}
      {...props}
    />
  );
}

/** Rótulo en mayúsculas (12/700, +0.08em). Con un agente, se usa su oscuro. */
export function Rotulo({
  children,
  color,
  as: Etiqueta = "p",
  className,
}: {
  children: ReactNode;
  color?: string;
  as?: "p" | "span" | "h2" | "h3";
  className?: string;
}) {
  return (
    <Etiqueta
      className={cx("text-rotulo uppercase", !color && "text-gris", className)}
      style={color ? { color } : undefined}
    >
      {children}
    </Etiqueta>
  );
}

/* ---------- Cifras ---------- */

const TAM_CIFRA = {
  s: "text-cifra-s",
  m: "text-cifra-m",
  l: "text-cifra-l",
  xl: "text-cifra-xl",
} as const;

/**
 * Una cifra con su etiqueta debajo. Sin ícono y sin caja.
 * Con `antes`: «14 → 20» (el 20 aparece con un pop) y, para lector de pantalla, «de 14 a 20».
 * En `claro` (sobre un bloque oscuro) el texto secundario usa `--sobre`
 * (por defecto sobre-tinta-2; p. ej. #d6ebe8 sobre petróleo o #e1e7ee sobre pizarra).
 */
export function Cifra({
  valor,
  etiqueta,
  unidad,
  antes,
  nota,
  punto,
  tamano = "m",
  tono,
  claro,
  className,
}: {
  valor: ReactNode;
  etiqueta: string;
  unidad?: string;
  antes?: ReactNode;
  nota?: ReactNode;
  punto?: string;
  tamano?: "s" | "m" | "l" | "xl";
  tono?: string;
  claro?: boolean;
  className?: string;
}) {
  const secundario = claro ? "text-[color:var(--sobre,var(--color-sobre-tinta-2))]" : "text-gris";
  const conAntes = antes !== undefined && antes !== null && antes !== false;
  return (
    <div className={cx("flex min-w-0 flex-col items-start", className)}>
      <p
        className={cx("cifra whitespace-nowrap", TAM_CIFRA[tamano] ?? TAM_CIFRA.m)}
        style={{ color: tono ?? (claro ? "var(--color-hoja)" : "var(--color-tinta)") }}
      >
        {conAntes ? (
          <>
            <span aria-hidden>
              <span
                className={cx(
                  "text-[0.6em]",
                  claro ? "text-[color:var(--sobre,var(--color-sobre-tinta-2))]" : "text-gris-2",
                )}
              >
                {antes}
              </span>{" "}
              <span className="relative -top-[0.08em] text-[0.45em] font-semibold opacity-70">→</span>{" "}
              <span className="inline-block animate-pop [--retraso:350ms]">{valor}</span>
              {unidad && <span className={cx("ml-0.5 text-[0.42em] font-semibold", secundario)}>{unidad}</span>}
            </span>
            <span className="sr-only">
              de {antes} a {valor}
              {/* «/20» se lee mal en voz alta: «de 14 a 20 sobre 20» */}
              {unidad ? ` ${unidad.trim().replace(/^\//, "sobre ")}` : ""}
            </span>
          </>
        ) : (
          <>
            {valor}
            {unidad && <span className={cx("ml-0.5 text-[0.42em] font-semibold", secundario)}>{unidad}</span>}
          </>
        )}
      </p>
      <p className={cx("mt-2 flex items-center gap-1.5 text-meta font-medium", secundario)}>
        {punto && (
          <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ background: punto }} />
        )}
        {etiqueta}
      </p>
      {nota && <p className={cx("mt-0.5 text-meta", secundario)}>{nota}</p>}
    </div>
  );
}

/** Fila de cifras sin divisores: 2 columnas en el celular, en línea desde 640. */
export function FilaCifras({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("grid grid-cols-2 gap-x-6 gap-y-5 sm:flex sm:flex-wrap sm:gap-x-10", className)}>
      {children}
    </div>
  );
}

/* ---------- Pestañas ---------- */

export const idPanel = (idBase: string, id: string): string => `${idBase}-panel-${id}`;
export const idPestana = (idBase: string, id: string): string => `${idBase}-tab-${id}`;

/** ← → Inicio Fin: mueven el foco a la pestaña hermana y la eligen (sin hooks). */
function moverPestana(e: KeyboardEvent<HTMLButtonElement>, ids: string[], onCambio: (id: string) => void) {
  const teclas = ["ArrowLeft", "ArrowRight", "Home", "End"];
  if (!teclas.includes(e.key)) return;
  const lista = e.currentTarget.parentElement;
  if (!lista) return;
  const pestanas = Array.from(lista.querySelectorAll<HTMLButtonElement>(':scope > [role="tab"]'));
  const actual = pestanas.indexOf(e.currentTarget);
  if (actual < 0 || pestanas.length === 0) return;
  e.preventDefault();
  const ultimo = pestanas.length - 1;
  const siguiente =
    e.key === "Home"
      ? 0
      : e.key === "End"
        ? ultimo
        : e.key === "ArrowRight"
          ? (actual + 1) % pestanas.length
          : (actual - 1 + pestanas.length) % pestanas.length;
  pestanas[siguiente]?.focus();
  const id = ids[siguiente];
  if (id !== undefined) onCambio(id);
}

/**
 * Pestañas accesibles (tablist). El nombre accesible de cada pestaña es EXACTAMENTE su
 * texto (el script de capturas busca «Resumen», «Apuntes por tema» y «Diapositivas»):
 * la cuenta y la marca van con aria-hidden.
 */
export function Pestanas({
  etiqueta,
  idBase,
  opciones,
  valor,
  onCambio,
  tamano = "md",
  claro,
  className,
}: {
  etiqueta: string;
  idBase: string;
  opciones: { id: string; texto: string; corto?: string; cuenta?: number; marca?: "trabajando" | "error" }[];
  valor: string;
  onCambio: (id: string) => void;
  tamano?: "sm" | "md";
  claro?: boolean;
  className?: string;
}) {
  const ids = opciones.map((o) => o.id);
  return (
    <div
      role="tablist"
      aria-label={etiqueta}
      className={cx(
        "inline-grid w-full max-w-full grid-flow-col auto-cols-[minmax(0,1fr)] gap-0.5 rounded-full p-1 sm:w-auto sm:auto-cols-fr",
        claro ? "bg-hoja/70" : "bg-papel-2 shadow-[inset_0_1px_2px_rgb(74_46_20/0.08)]",
        className,
      )}
    >
      {opciones.map((o) => {
        const activa = o.id === valor;
        return (
          <button
            key={o.id}
            type="button"
            role="tab"
            id={idPestana(idBase, o.id)}
            aria-selected={activa}
            aria-controls={idPanel(idBase, o.id)}
            tabIndex={activa ? 0 : -1}
            onClick={() => onCambio(o.id)}
            onKeyDown={(e) => moverPestana(e, ids, onCambio)}
            className={cx(
              "inline-flex min-w-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4",
              "text-[13px] sm:text-[14px] transition-[background-color,color,box-shadow] duration-200 ease-salida",
              tamano === "sm" ? "h-8" : "h-10",
              activa
                ? "bg-hoja font-semibold text-tinta shadow-suave"
                : "font-medium text-tinta-2 hover:bg-hoja/60 hover:text-tinta",
            )}
          >
            {o.marca && (
              <span
                aria-hidden
                className="size-1.5 shrink-0 rounded-full"
                style={{ background: o.marca === "error" ? "var(--color-coral)" : "var(--color-mostaza)" }}
              />
            )}
            {o.corto ? (
              <>
                <span className="truncate sm:hidden">{o.corto}</span>
                <span className="hidden truncate sm:inline">{o.texto}</span>
              </>
            ) : (
              <span className="truncate">{o.texto}</span>
            )}
            {o.cuenta !== undefined && (
              <span aria-hidden className="text-[13px] font-medium text-gris-2 tabular-nums">
                {o.cuenta}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Avance ---------- */

/** Anillo de avance (0..1) que se llena una vez. `children` va al centro. */
export function AnilloAvance({
  valor,
  etiqueta,
  tamano = 56,
  grosor = 6,
  color = "var(--color-tinta)",
  fondo = "var(--color-papel-3)",
  animar = true,
  children,
  className,
}: {
  valor: number;
  etiqueta: string;
  tamano?: number;
  grosor?: number;
  color?: string;
  fondo?: string;
  animar?: boolean;
  children?: ReactNode;
  className?: string;
}) {
  const v = Math.max(0, Math.min(1, Number.isFinite(valor) ? valor : 0));
  const r = (tamano - grosor) / 2;
  const c = tamano / 2;
  return (
    <div
      role="img"
      aria-label={etiqueta}
      className={cx("relative inline-grid shrink-0 place-items-center", className)}
      style={{ width: tamano, height: tamano }}
    >
      <svg
        viewBox={`0 0 ${tamano} ${tamano}`}
        width={tamano}
        height={tamano}
        aria-hidden
        className="-rotate-90 [grid-area:1/1]"
      >
        <circle cx={c} cy={c} r={r} fill="none" strokeWidth={grosor} style={{ stroke: fondo }} />
        {v > 0.001 && (
          <circle
            cx={c}
            cy={c}
            r={r}
            fill="none"
            strokeWidth={grosor}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            className={animar ? "animate-anillo" : undefined}
            style={{
              stroke: color,
              strokeDashoffset: 1 - v,
              transition: "stroke-dashoffset 600ms var(--ease-salida)",
            }}
          />
        )}
      </svg>
      {children !== undefined && children !== null && (
        <div className="relative grid place-items-center text-center leading-none [grid-area:1/1]">
          {children}
        </div>
      )}
    </div>
  );
}

/**
 * Barra de dos tonos: «antes» quieto (previo) y lo «subido» que crece una vez.
 * `antes` y `ahora` van de 0 a 1. Si `antes` es 0, un muñón coral muestra que venía de cero.
 */
export function BarraDoble({
  antes,
  ahora,
  etiqueta,
  colorAntes = "var(--color-previo)",
  colorAhora = "var(--color-salvia)",
  alto = 10,
  retraso = 300,
  className,
}: {
  antes: number;
  ahora: number;
  etiqueta: string;
  colorAntes?: string;
  colorAhora?: string;
  alto?: number;
  retraso?: number;
  className?: string;
}) {
  const a = Math.max(0, Math.min(1, antes));
  const h = Math.max(0, Math.min(1, ahora));
  const base = Math.min(a, h);
  const estiloSubido: ConVariables = {
    left: `${base * 100}%`,
    width: `${(h - base) * 100}%`,
    background: colorAhora,
    "--retraso": `${retraso}ms`,
  };
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(h * 100)}
      aria-label={etiqueta}
      className={cx("relative w-full overflow-hidden rounded-full bg-papel-3", className)}
      style={{ height: alto }}
    >
      {base > 0 && (
        <div className="absolute inset-y-0 left-0" style={{ width: `${base * 100}%`, background: colorAntes }} />
      )}
      {h < a && (
        <div
          className="absolute inset-y-0 opacity-60"
          style={{ left: `${h * 100}%`, width: `${(a - h) * 100}%`, background: "var(--color-coral-suave)" }}
        />
      )}
      {h > base && (
        <div className="absolute inset-y-0 origin-left animate-crecer-x rounded-r-full" style={estiloSubido} />
      )}
      {a === 0 && (
        <div
          aria-hidden
          className="absolute inset-y-0 left-0 w-1.5 rounded-l-full bg-coral"
        />
      )}
    </div>
  );
}

export function Barra({
  valor,
  color = "var(--color-tinta)",
  fondo = "var(--color-papel-2)",
  alto = 8,
  animada,
  retraso,
  etiqueta,
  className,
}: {
  valor: number; // 0..1
  color?: string;
  fondo?: string;
  alto?: number;
  /** El relleno crece una vez (crecer-x). */
  animada?: boolean;
  /** ms antes de crecer (solo con `animada`). */
  retraso?: number;
  /** Nombre accesible de la barra. */
  etiqueta?: string;
  className?: string;
}) {
  const v = Math.max(0, Math.min(1, Number.isFinite(valor) ? valor : 0));
  const estiloRelleno: ConVariables = {
    width: `${v * 100}%`,
    background: color,
    "--retraso": retraso !== undefined ? `${retraso}ms` : undefined,
  };
  return (
    <div
      className={cx("w-full overflow-hidden rounded-full", className)}
      style={{ background: fondo, height: alto }}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
      aria-label={etiqueta}
    >
      <div
        className={cx(
          "h-full rounded-full transition-[width] duration-500 ease-salida",
          animada && "origin-left animate-crecer-x",
        )}
        style={estiloRelleno}
      />
    </div>
  );
}

/* ---------- Pequeños ---------- */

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
        "inline-flex min-h-7 items-center gap-1.5 rounded-full px-3 py-0.5 text-meta leading-tight font-semibold",
        !fondo && "bg-papel-2 text-tinta-2",
        className,
      )}
      style={fondo ? { background: fondo, color: color ?? "var(--color-tinta)" } : undefined}
    >
      {children}
    </span>
  );
}

/** QUIETO. Se conserva solo para no romper importaciones: nadie nuevo lo usa. */
export function Esqueleto({ lineas = 3, className }: { lineas?: number; className?: string }) {
  return (
    <div className={cx("space-y-3", className)} aria-hidden>
      {Array.from({ length: lineas }, (_, i) => (
        <div key={i} className="esqueleto h-3.5" style={{ width: `${92 - ((i * 17) % 35)}%` }} />
      ))}
    </div>
  );
}

/** QUIETO (tres puntos fijos). Se conserva solo para no romper importaciones. */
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
  titulo,
  children,
  className,
}: {
  tipo?: "info" | "error" | "exito";
  titulo?: string;
  children: ReactNode;
  className?: string;
}) {
  const estilos = {
    info: "bg-cielo-suave text-cielo-oscuro",
    error: "bg-coral-suave text-coral-oscuro",
    exito: "bg-salvia-suave text-salvia-oscuro",
  }[tipo];
  return (
    <div
      className={cx(
        "rounded-caja p-4 text-sm leading-relaxed shadow-[inset_0_1px_0_rgb(255_255_255/0.55)]",
        estilos,
        className,
      )}
      role={tipo === "error" ? "alert" : undefined}
    >
      {titulo && <p className="mb-1 text-[15px] leading-snug font-semibold">{titulo}</p>}
      {children}
    </div>
  );
}

/* ---------- Íconos de trazo (24 px, trazo 1.8): un solo estilo en toda la app ---------- */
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
  pausa: "M9 6v12M15 6v12",
  reproducir: "M8 5.5v13l10.5-6.5z",
  menos: "M5 12h14",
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
