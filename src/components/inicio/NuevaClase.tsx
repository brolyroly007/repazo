"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentType,
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { nuevaClase, tipoDeArchivo } from "@/lib/cliente/conductor";
import { empezarGrabacion, type Grabacion, type ModoGrabacion } from "@/lib/cliente/grabador";
import { CLASE_EJEMPLO } from "@/lib/ejemplo";
import { diasEntre, fechaLegible, sumarDias } from "@/lib/fechas";
import type { Preferencias, TipoFuente } from "@/lib/tipos";
import { IlusClaseVirtual, IlusDocumentos, IlusGrabacion, IlusTexto } from "../ilustraciones";
import { useHoy } from "../movimiento";
import { Aviso, Boton, Icono, Marco, Rotulo, cx } from "../ui";

/*
 * Formulario «Empieza con tu clase». La sección y su título los pone page.tsx;
 * aquí va todo lo de adentro: un marco petróleo suave con el paso 1 (cómo llega la clase) y una
 * tarjeta blanca con el paso 2 (el examen). Desde 1280 van en dos columnas.
 * El marco va en petróleo (el color del logo) y no en mostaza suave: bajo el hero mostaza, la
 * crema mostaza fundida al papel se parecía demasiado al durazno sobre crema de Readwise.
 */

type Modo = "grabar" | "subir" | "documentos" | "texto";
type Ilustracion = ComponentType<{ className?: string }>;

const OPCIONES: {
  id: Modo;
  titulo: string;
  detalle: string;
  /** Color base de la opción (anillo e insignia). */
  color: string;
  /** Fondo de la zona de la ilustración. */
  suave: string;
  /** Color del check sobre `color` (tinta, salvo en petróleo). */
  sobre: string;
  /** Clase del anillo cuando está elegida (escrita entera para que Tailwind la vea). */
  anillo: string;
  Ilus: Ilustracion;
}[] = [
  {
    id: "grabar",
    titulo: "Grabar mi clase",
    detalle: "Zoom, Meet, Teams o en el salón",
    color: "var(--color-coral)",
    suave: "var(--color-coral-suave)",
    sobre: "var(--color-tinta)",
    anillo: "ring-coral",
    Ilus: IlusClaseVirtual,
  },
  {
    id: "subir",
    titulo: "Subir la grabación",
    detalle: "Audio o video de la clase",
    color: "var(--color-mostaza)",
    suave: "var(--color-mostaza-suave)",
    sobre: "var(--color-tinta)",
    anillo: "ring-mostaza",
    Ilus: IlusGrabacion,
  },
  {
    id: "documentos",
    titulo: "Subir PDF o fotos",
    detalle: "Diapositivas, separatas, la pizarra",
    color: "var(--color-cielo)",
    suave: "var(--color-cielo-suave)",
    sobre: "var(--color-tinta)",
    anillo: "ring-cielo",
    Ilus: IlusDocumentos,
  },
  {
    id: "texto",
    titulo: "Pegar el texto",
    detalle: "Una transcripción o tus apuntes",
    color: "var(--color-petroleo)",
    suave: "var(--color-petroleo-suave)",
    sobre: "var(--color-hoja)",
    anillo: "ring-petroleo",
    Ilus: IlusTexto,
  },
];

/** Fondo de la zona de ilustración: el suave de la opción, un punto más hondo que el marco
    (así «Pegar el texto», petróleo sobre petróleo, no se pierde) y que se hunde hacia abajo. */
const zonaIlus = (suave: string, color: string) =>
  `linear-gradient(170deg, color-mix(in oklab, ${suave} 90%, ${color}) 30%, color-mix(in oklab, ${suave} 74%, ${color}))`;

/** Chip de cada tipo de archivo, en el oscuro de su agente. */
const TIPOS: Record<TipoFuente, { texto: string; color: string; fondo: string }> = {
  audio: { texto: "Grabación", color: "var(--color-coral-oscuro)", fondo: "var(--color-coral-suave)" },
  video: { texto: "Video", color: "var(--color-coral-oscuro)", fondo: "var(--color-coral-suave)" },
  pdf: { texto: "PDF", color: "var(--color-cielo-oscuro)", fondo: "var(--color-cielo-suave)" },
  imagen: { texto: "Foto", color: "var(--color-salvia-oscuro)", fondo: "var(--color-salvia-suave)" },
  pptx: { texto: "PowerPoint", color: "var(--color-mostaza-oscuro)", fondo: "var(--color-mostaza-suave)" },
  docx: { texto: "Word", color: "var(--color-cielo-oscuro)", fondo: "var(--color-cielo-suave)" },
  texto: { texto: "Texto", color: "var(--color-petroleo-oscuro)", fondo: "var(--color-petroleo-suave)" },
};

const MB = 1024 * 1024;
const ACEPTA_GRABACION = "audio/*,video/*,.mp3,.m4a,.wav,.ogg,.opus,.webm,.mp4,.mov,.mkv,.aac,.flac";
const ACEPTA_DOCUMENTOS = ".pdf,.pptx,.docx,.txt,image/jpeg,image/png,image/webp";

function revisarArchivo(f: File): string | null {
  const tipo = tipoDeArchivo(f);
  if (!tipo) return `«${f.name}» no es un formato que podamos leer.`;
  if ((tipo === "audio" || tipo === "video") && f.size > 800 * MB) {
    return `«${f.name}» pesa más de 800 MB. Súbelo como audio (pesa mucho menos).`;
  }
  if (tipo === "pdf" && f.size > 24 * MB) return `«${f.name}» pesa más de 24 MB. Divide el PDF en partes.`;
  if (tipo === "imagen" && f.size > 10 * MB) return `«${f.name}» pesa más de 10 MB. Envía una foto más liviana.`;
  if (f.size > 60 * MB && tipo !== "audio" && tipo !== "video") return `«${f.name}» pesa demasiado.`;
  return null;
}

function peso(bytes: number): string {
  if (bytes < MB) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / MB).toFixed(bytes < 10 * MB ? 1 : 0).replace(".", ",")} MB`;
}

function contarPalabras(texto: string): number {
  return texto.trim().split(/\s+/).filter(Boolean).length;
}

/* ---------- Clase de ejemplo (el botón lo pone el hero; LANZA AGENTES) ---------- */

export function useCrearEjemplo() {
  const router = useRouter();
  const [creando, setCreando] = useState(false);
  const hoy = useHoy();
  async function crear() {
    if (creando || !hoy) return;
    setCreando(true);
    try {
      const id = await nuevaClase({
        curso: CLASE_EJEMPLO.curso,
        fechaExamen: sumarDias(hoy, 6),
        preocupacion: CLASE_EJEMPLO.preocupacion,
        preferencias: { franja: "noche", minutosSesion: 30 },
        archivos: [],
        texto: CLASE_EJEMPLO.texto,
        tituloTexto: CLASE_EJEMPLO.titulo,
      });
      router.push(`/clase/${id}`);
    } catch {
      setCreando(false);
    }
  }
  return { crear, creando };
}

export function BotonEjemplo({ className }: { className?: string }) {
  const { crear, creando } = useCrearEjemplo();
  return (
    <Boton variante="secundario" tamano="lg" onClick={crear} disabled={creando} className={className}>
      {creando ? "Abriendo…" : "Probar con una clase de ejemplo"}
    </Boton>
  );
}

/* ---------- Piezas chicas ---------- */

/** Check que se dibuja una vez (420 ms), dentro de una insignia que aparece con un pop. */
function Insignia({ color, sobre, tamano = 26 }: { color: string; sobre: string; tamano?: number }) {
  return (
    <span
      aria-hidden
      className="grid animate-pop place-items-center rounded-full shadow-[0_4px_10px_-4px_rgb(30_26_22/0.45)]"
      style={{ width: tamano, height: tamano, background: color, color: sobre }}
    >
      <svg viewBox="0 0 24 24" width={tamano * 0.6} height={tamano * 0.6} fill="none">
        <path
          d="M5 12.5l4.2 4.2L19 7"
          pathLength={1}
          stroke="currentColor"
          strokeWidth={2.8}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="animate-[trazo_420ms_var(--ease-trazo)_160ms_both] [stroke-dasharray:1]"
        />
      </svg>
    </span>
  );
}

/** Control segmentado (aspecto de pestañas): un radiogroup que se usa con las flechas. */
function Segmentado<T extends string | number>({
  etiqueta,
  opciones,
  valor,
  onCambio,
}: {
  etiqueta: string;
  opciones: { valor: T; texto: string }[];
  valor: T;
  onCambio: (v: T) => void;
}) {
  const id = useId();

  function mover(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const ultimo = opciones.length - 1;
    const destino =
      e.key === "ArrowRight" || e.key === "ArrowDown"
        ? (i + 1) % opciones.length
        : e.key === "ArrowLeft" || e.key === "ArrowUp"
          ? (i - 1 + opciones.length) % opciones.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? ultimo
              : -1;
    if (destino < 0) return;
    e.preventDefault();
    const hermanos = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="radio"]');
    hermanos?.[destino]?.focus();
    onCambio(opciones[destino].valor);
  }

  return (
    <div>
      <p id={id} className="text-[14px] font-semibold leading-5 text-tinta-2">
        {etiqueta}
      </p>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="mt-2 grid grid-cols-3 gap-0.5 rounded-full bg-papel-2 p-1 shadow-[inset_0_1px_2px_rgb(74_46_20/0.08)]"
      >
        {opciones.map((o, i) => {
          const activa = o.valor === valor;
          return (
            <button
              key={String(o.valor)}
              type="button"
              role="radio"
              aria-checked={activa}
              tabIndex={activa ? 0 : -1}
              onClick={() => onCambio(o.valor)}
              onKeyDown={(e) => mover(e, i)}
              className={cx(
                "h-10 rounded-full px-2 text-[14px] transition-[background-color,color,box-shadow] duration-200 ease-salida",
                activa
                  ? "bg-hoja font-semibold text-tinta shadow-suave"
                  : "font-medium text-tinta-2 hover:bg-hoja/60 hover:text-tinta",
              )}
            >
              {o.texto}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const CAMPO_BASE =
  "mt-2 block w-full rounded-caja bg-papel px-4 text-[16px] text-tinta ring-1 ring-[rgb(30_26_22/0.16)] transition-shadow duration-200 placeholder:text-gris-2 focus:ring-2 focus:ring-petroleo";
const CAMPO = cx(CAMPO_BASE, "h-[52px]");

/** Etiqueta + campo. La ayuda va FUERA de la etiqueta: si no, se leería dos veces (nombre y descripción). */
function Campo({
  etiqueta,
  opcional,
  ayuda,
  className,
  children,
}: {
  etiqueta: string;
  opcional?: boolean;
  ayuda?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className}>
      <label className="block">
        <span className="text-[14px] font-semibold leading-5 text-tinta-2">
          {etiqueta}
          {opcional && <span className="font-normal text-gris"> (opcional)</span>}
        </span>
        {children}
      </label>
      {ayuda}
    </div>
  );
}

/* ---------- Zona para soltar archivos ---------- */

function ZonaArchivos({
  accept,
  titulo,
  detalle,
  Ilus,
  alElegir,
}: {
  accept: string;
  titulo: string;
  detalle: string;
  Ilus: Ilustracion;
  alElegir: (f: File[]) => void;
}) {
  const [encima, setEncima] = useState(false);
  const entrada = useRef<HTMLInputElement>(null);
  const abrir = () => entrada.current?.click();

  function soltar(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setEncima(false);
    alElegir([...e.dataTransfer.files]);
  }

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        if (!encima) setEncima(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setEncima(false);
      }}
      onDrop={soltar}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest("button")) abrir();
      }}
      className={cx(
        // 390: apilado y centrado · 640: dibujo a la izquierda y el botón bajo el texto · 768+: en una fila.
        "grid cursor-pointer grid-cols-1 justify-items-center gap-x-6 gap-y-4 rounded-tarjeta border-2 p-6 text-center",
        "sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:justify-items-start sm:p-7 sm:text-left",
        "md:grid-cols-[auto_minmax(0,1fr)_auto]",
        "transition-[background-color,border-color,scale] duration-200 ease-salida",
        encima
          ? "scale-[1.01] border-solid border-coral bg-coral-suave/50"
          : "border-dashed border-[rgb(30_26_22/0.16)] bg-hoja/75 hover:bg-hoja/90",
      )}
    >
      <input
        ref={entrada}
        type="file"
        multiple
        accept={accept}
        tabIndex={-1}
        aria-hidden
        className="sr-only"
        onChange={(e) => {
          alElegir([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      <Ilus className="h-[88px] w-auto sm:row-span-2 md:row-span-1" />
      <div className="min-w-0">
        {/* Equilibrado y con espacios fijos en el título («la grabación», «de tu clase»): si no cabe,
            «Elige o suelta | la grabación de tu clase», sin «la» ni «de» colgando al final. */}
        <p className="text-balance text-[17px] font-semibold leading-6 text-tinta">{titulo}</p>
        <p className="mt-1 text-[14px] leading-5 text-gris">{detalle}</p>
      </div>
      <Boton variante="secundario" tamano="md" onClick={abrir}>
        Elegir archivo
      </Boton>
    </div>
  );
}

/* ---------- Grabadora ---------- */

function reloj(seg: number): string {
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  const s = Math.floor(seg % 60);
  const mm = String(m).padStart(2, "0");
  const ss = String(s).padStart(2, "0");
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const MODOS_GRABACION: { id: ModoGrabacion; titulo: string; texto: string; Ilus: Ilustracion }[] = [
  {
    id: "virtual",
    titulo: "Clase virtual",
    texto: "Graba el sonido de la pestaña de Zoom, Meet o Teams",
    Ilus: IlusClaseVirtual,
  },
  {
    id: "presencial",
    titulo: "Clase presencial",
    texto: "Graba con el micrófono de tu equipo",
    Ilus: IlusGrabacion,
  },
];

function Grabadora({
  alTerminar,
  alGrabar,
}: {
  alTerminar: (f: File) => void;
  /** Avisa si hay una grabación en curso (el formulario no deja cambiar de opción mientras tanto). */
  alGrabar: (grabando: boolean) => void;
}) {
  const [modo, setModo] = useState<ModoGrabacion>("virtual");
  const [conMicro, setConMicro] = useState(false);
  const [grabacion, setGrabacionInterna] = useState<Grabacion | null>(null);
  const setGrabacion = (g: Grabacion | null) => {
    setGrabacionInterna(g);
    alGrabar(g !== null);
  };
  const [segundos, setSegundos] = useState(0);
  const [niveles, setNiveles] = useState<number[]>(() => Array(36).fill(0));
  const [error, setError] = useState("");
  const cerrando = useRef(false);
  const inicio = useRef(0);

  useEffect(() => {
    if (!grabacion) return;
    const intervalo = setInterval(() => {
      setSegundos((Date.now() - inicio.current) / 1000);
      setNiveles((n) => [...n.slice(1), grabacion.nivel()]);
    }, 90);
    const aviso = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", aviso);
    return () => {
      clearInterval(intervalo);
      window.removeEventListener("beforeunload", aviso);
    };
  }, [grabacion]);

  async function terminar(g: Grabacion) {
    if (cerrando.current) return;
    cerrando.current = true;
    const archivo = await g.detener();
    setGrabacion(null);
    cerrando.current = false;
    if (archivo.size < 2000) {
      setError("La grabación salió vacía. Revisa que se haya compartido el audio y vuelve a intentarlo.");
      return;
    }
    alTerminar(archivo);
  }

  async function empezar() {
    setError("");
    try {
      const g = await empezarGrabacion(modo, conMicro);
      g.alTerminarCompartir(() => void terminar(g));
      inicio.current = Date.now();
      setSegundos(0);
      setNiveles(Array(36).fill(0));
      setGrabacion(g);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo empezar a grabar.");
    }
  }

  if (grabacion) {
    return (
      <div className="sobre-oscuro rounded-tarjeta bg-tinta p-6 text-hoja shadow-flotante sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="flex items-center gap-2.5 text-[14px] font-semibold text-sobre-tinta">
            <span aria-hidden className="size-2.5 rounded-full bg-coral" />
            Grabando
          </p>
          <p className="cifra text-cifra-m text-hoja">{reloj(segundos)}</p>
        </div>
        {/* Nivel real del micrófono (datos, no un adorno). */}
        <div aria-hidden className="mt-6 flex h-16 items-center gap-[3px]">
          {niveles.map((n, i) => (
            <span
              key={i}
              className="flex-1 rounded-full bg-mostaza transition-[height] duration-100"
              style={{ height: `${Math.max(6, n * 100)}%`, opacity: 0.35 + (i / niveles.length) * 0.65 }}
            />
          ))}
        </div>
        <p className="mt-5 text-[14px] leading-relaxed text-sobre-tinta-2">
          No cierres esta pestaña. Puedes seguir tu clase en la otra pestaña o ventana; aquí solo se guarda el audio.
        </p>
        <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-3">
          <Boton variante="claro" tamano="lg" onClick={() => void terminar(grabacion)} className="w-full sm:w-auto">
            <Icono nombre="check" /> Terminar y usar la grabación
          </Boton>
          <Boton
            variante="fantasma"
            tamano="lg"
            className="w-full text-sobre-tinta! hover:bg-hoja/10! hover:text-hoja! sm:w-auto"
            onClick={() => {
              grabacion.cancelar();
              setGrabacion(null);
            }}
          >
            Descartar
          </Boton>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
        {MODOS_GRABACION.map((o) => {
          const activa = modo === o.id;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setModo(o.id)}
              aria-pressed={activa}
              className={cx(
                "relative flex items-center gap-4 rounded-tarjeta bg-hoja p-2.5 pr-4 text-left",
                "transition-[translate,box-shadow] duration-300 ease-rebote motion-reduce:transition-none",
                activa
                  ? "-translate-y-0.5 shadow-flotante ring-[3px] ring-coral"
                  : "shadow-suave hover:-translate-y-0.5 hover:shadow-flotante motion-reduce:hover:translate-y-0",
              )}
            >
              <span
                aria-hidden
                className="grid h-[84px] w-[116px] shrink-0 place-items-center rounded-caja"
                style={{ background: zonaIlus("var(--color-coral-suave)", "var(--color-coral)") }}
              >
                <o.Ilus className="h-[72px] w-auto" />
              </span>
              <span className="min-w-0">
                <span className="block text-[16px] font-semibold leading-snug text-tinta">{o.titulo}</span>
                <span className="mt-0.5 block text-[14px] leading-5 text-gris">{o.texto}</span>
              </span>
            </button>
          );
        })}
      </div>

      {modo === "virtual" && (
        <div className="rounded-caja bg-hoja/70 p-4 text-[14px] leading-relaxed text-tinta-2">
          <p>
            Al empezar, el navegador te preguntará qué compartir. Elige la <b>pestaña de tu clase</b> y activa{" "}
            <b>«Compartir también el audio de la pestaña»</b>. Si usas la app de Zoom o Teams, elige <b>toda la pantalla</b> y
            activa <b>«Compartir el audio del sistema»</b>.
          </p>
          <label className="mt-3 flex cursor-pointer items-center gap-2.5 font-semibold text-tinta">
            <input
              type="checkbox"
              checked={conMicro}
              onChange={(e) => setConMicro(e.target.checked)}
              className="size-[18px] accent-[#C2452E]"
            />
            <span>
              Incluir también mi micrófono <span className="font-normal text-gris">(si vas a participar)</span>
            </span>
          </label>
        </div>
      )}

      {error && <Aviso tipo="error">{error}</Aviso>}

      <div className="flex flex-col items-start gap-3 pt-1 sm:flex-row sm:items-center">
        <Boton tamano="lg" onClick={empezar} className="w-full sm:w-auto">
          <span aria-hidden className="size-3 rounded-full bg-coral" /> Empezar a grabar
        </Boton>
        <p className="text-[13px] leading-snug text-gris">
          Funciona en Chrome o Edge desde una computadora. Una hora de clase pesa unos 20 MB.
        </p>
      </div>
    </div>
  );
}

/* ---------- Formulario ---------- */

/* ── Formulario por pasos ─────────────────────────────────────────────── */

type Nivel = "colegio" | "instituto" | "universidad";

const NIVELES: { id: Nivel; titulo: string; detalle: string; emoji: string; color: string; fondo: string; anillo: string }[] = [
  { id: "colegio", titulo: "Colegio", detalle: "Primaria o secundaria", emoji: "🎒", color: "var(--color-coral)", fondo: "var(--color-coral-suave)", anillo: "ring-coral" },
  { id: "instituto", titulo: "Instituto o escuela", detalle: "Técnica o profesional", emoji: "🛠️", color: "var(--color-mostaza)", fondo: "var(--color-mostaza-suave)", anillo: "ring-mostaza" },
  { id: "universidad", titulo: "Universidad", detalle: "Pregrado o posgrado", emoji: "🎓", color: "var(--color-petroleo)", fondo: "var(--color-petroleo-suave)", anillo: "ring-petroleo" },
];

/** Lo que llega al Orquestador junto a «lo que le preocupa» (no cambia la API). */
const NIVEL_PARA_AGENTES: Record<Nivel, string> = {
  colegio: "(Estudia en el colegio: explica con palabras sencillas.)",
  instituto: "(Estudia en un instituto o escuela técnica.)",
  universidad: "(Estudia en la universidad.)",
};

const EJEMPLOS: Record<Nivel, { curso: string; preocupacion: string; ayudaClase: string }> = {
  colegio: {
    curso: "Biología · 3.º de secundaria",
    preocupacion: "no entiendo cómo funciona la fotosíntesis",
    ayudaClase: "Ponle un nombre para encontrarla después. Por ejemplo, el curso y tu grado.",
  },
  instituto: {
    curso: "Contabilidad básica · Ciclo 2",
    preocupacion: "me confundo con el debe y el haber",
    ayudaClase: "Ponle un nombre para encontrarla después. Por ejemplo, el curso y tu ciclo.",
  },
  universidad: {
    curso: "Microeconomía · Clase 4",
    preocupacion: "no entiendo cuándo se desplaza la curva",
    ayudaClase: "Ponle un nombre para encontrarla después. Por ejemplo, el curso y el número de clase.",
  },
};

const PASOS_FORM = [
  { corto: "Dónde estudias", titulo: "¿Dónde estudias?", ayuda: "Así Repazo te habla a tu nivel.", imagen: "/video/aula.webp", fondo: "var(--color-mostaza-suave)" },
  { corto: "Tu clase", titulo: "¿Qué clase es?", ayuda: "", imagen: "/video/repaso-subraya.webp", fondo: "var(--color-cielo-suave)" },
  { corto: "Súbela", titulo: "Sube tu clase", ayuda: "Grábala, sube el archivo o pega el texto. Elige una opción.", imagen: "/video/repaso.webp", fondo: "var(--color-petroleo-suave)" },
  { corto: "Tu examen", titulo: "¿Cuándo es tu examen?", ayuda: "Con la fecha armamos tu plan de repaso.", imagen: "/video/repaso-sonrie.webp", fondo: "var(--color-coral-suave)" },
] as const;

function ElegirNivel({
  valor,
  onCambio,
  onElegir,
}: {
  valor: Nivel | null;
  onCambio: (n: Nivel) => void;
  onElegir: (n: Nivel) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  function mover(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const delta = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    const j = (i + delta + NIVELES.length) % NIVELES.length;
    onCambio(NIVELES[j].id);
    refs.current[j]?.focus();
  }
  const activo = valor ? NIVELES.findIndex((n) => n.id === valor) : 0;
  return (
    <div role="radiogroup" aria-label="¿Dónde estudias?" className="grid gap-3 sm:grid-cols-3 sm:gap-4">
      {NIVELES.map((n, i) => {
        const elegido = n.id === valor;
        return (
          <button
            key={n.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="radio"
            aria-checked={elegido}
            tabIndex={i === activo ? 0 : -1}
            onClick={() => onElegir(n.id)}
            onKeyDown={(e) => mover(e, i)}
            className={cx(
              "relative flex items-center gap-4 rounded-tarjeta bg-hoja p-4 text-left sm:flex-col sm:items-start sm:p-5",
              "transition-[translate,box-shadow] duration-300 ease-rebote motion-reduce:transition-none",
              elegido
                ? cx("-translate-y-1 shadow-elevada ring-[3px]", n.anillo)
                : "shadow-suave hover:-translate-y-0.5 hover:shadow-flotante motion-reduce:hover:translate-y-0",
            )}
          >
            <span aria-hidden className="grid size-16 shrink-0 place-items-center rounded-[18px] font-serif text-[30px] sm:size-20 sm:text-[38px]" style={{ background: n.fondo, color: n.color }}>
              {n.titulo[0]}
            </span>
            <span className="min-w-0">
              <span className="block text-[18px] font-semibold leading-6 text-tinta">{n.titulo}</span>
              <span className="mt-0.5 block text-[14px] text-gris">{n.detalle}</span>
            </span>
            {elegido && (
              <span className="absolute right-3 top-3">
                <Insignia color={n.color} sobre="#fff" />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function NuevaClase() {
  const router = useRouter();
  const hoy = useHoy();
  const idAyudaFecha = useId();
  const [modo, setModo] = useState<Modo>("subir");
  const [grabando, setGrabando] = useState(false);
  const [archivos, setArchivos] = useState<File[]>([]);
  const [texto, setTexto] = useState("");
  const [rechazos, setRechazos] = useState<string[]>([]);
  const [fechaElegida, setFechaElegida] = useState("");
  const [curso, setCurso] = useState("");
  const [preocupacion, setPreocupacion] = useState("");
  const [franja, setFranja] = useState<Preferencias["franja"]>("noche");
  const [minutos, setMinutos] = useState(30);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState("");
  const [estado, setEstado] = useState<{ claude: boolean; transcripcion: boolean; archivos: boolean } | null>(null);
  const [paso, setPaso] = useState(0);
  const [nivel, setNivel] = useState<Nivel | null>(null);
  const tituloRef = useRef<HTMLHeadingElement>(null);

  const fechaExamen = fechaElegida || (hoy ? sumarDias(hoy, 7) : "");
  const manana = hoy ? sumarDias(hoy, 1) : "";
  const dias = hoy && /^\d{4}-\d{2}-\d{2}$/.test(fechaExamen) ? diasEntre(hoy, fechaExamen) : null;

  useEffect(() => {
    let vivo = true;
    fetch("/api/estado")
      .then((r) => r.json())
      .then((d) => vivo && setEstado(d))
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, []);

  function agregar(nuevos: File[]) {
    const malos: string[] = [];
    const buenos: File[] = [];
    for (const f of nuevos) {
      const problema = revisarArchivo(f);
      if (problema) malos.push(problema);
      else buenos.push(f);
    }
    setRechazos(malos);
    setArchivos((a) => [...a, ...buenos.filter((b) => !a.some((x) => x.name === b.name && x.size === b.size))].slice(0, 10));
  }

  const textoValido = texto.trim().length >= 40;
  const hayContenido = archivos.length > 0 || textoValido;
  const fechaValida = !!fechaExamen && !!manana && fechaExamen >= manana;
  const faltaArchivos = estado && !estado.archivos && archivos.length > 0;
  const faltaVoz = estado && !estado.transcripcion && archivos.some((f) => /^(audio|video)/.test(tipoDeArchivo(f) ?? ""));
  const mostrarTexto = textoValido && modo !== "texto";

  // OJO: lanza agentes. Nunca se pulsa en las pruebas.
  async function enviar() {
    setError("");
    if (!hayContenido) {
      setError("Agrega tu clase: una grabación, un PDF, fotos o el texto.");
      return;
    }
    if (!fechaValida) {
      setError("Elige la fecha de tu examen (desde mañana en adelante).");
      return;
    }
    setEnviando(true);
    try {
      const id = await nuevaClase({
        curso,
        fechaExamen,
        preocupacion: [nivel ? NIVEL_PARA_AGENTES[nivel] : "", preocupacion.trim()].filter(Boolean).join(" "),
        preferencias: { franja, minutosSesion: minutos },
        archivos,
        texto: textoValido ? texto : undefined,
        tituloTexto: textoValido ? "Texto de la clase" : undefined,
      });
      router.push(`/clase/${id}`);
    } catch {
      setEnviando(false);
      setError("No se pudo guardar tu clase en este navegador. Revisa que no estés en modo incógnito.");
    }
  }

  const pasoActual = PASOS_FORM[paso];
  const ej = EJEMPLOS[nivel ?? "universidad"];
  const puedeSeguir =
    paso === 0 ? !!nivel : paso === 2 ? hayContenido && !grabando && !faltaArchivos && !faltaVoz : true;
  const motivo =
    paso === 0
      ? "Elige dónde estudias."
      : paso === 2
        ? grabando
          ? "Primero termina la grabación."
          : "Agrega tu clase: una grabación, un PDF, fotos o el texto."
        : "";

  function irA(n: number) {
    setError("");
    setPaso(n);
    // El foco va al título del paso nuevo, para lectores de pantalla y teclado.
    requestAnimationFrame(() => tituloRef.current?.focus());
  }

  return (
    <Marco tono="var(--color-petroleo-suave)" className="mx-auto max-w-[980px] p-4 sm:p-8">
      {/* Progreso */}
      <div className="flex items-center gap-3 px-1">
        <ol className="flex flex-1 items-center gap-2" aria-label="Pasos">
          {PASOS_FORM.map((x, i) => (
            <li key={x.corto} className="flex flex-1 flex-col gap-1.5">
              <span
                className={cx(
                  "h-2 rounded-full transition-colors duration-300",
                  i <= paso ? "bg-mostaza" : "bg-hoja/80",
                )}
              />
              <span className={cx("hidden text-[12.5px] font-semibold sm:block", i === paso ? "text-petroleo-oscuro" : "text-gris")}>
                {i + 1}. {x.corto}
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-6 grid items-start gap-6 md:grid-cols-[220px_minmax(0,1fr)] md:gap-8">
        <div
          aria-hidden
          className="mx-auto grid aspect-square w-[150px] place-items-center overflow-hidden rounded-[28px] shadow-suave md:w-full"
          style={{ background: pasoActual.fondo }}
        >
          <Image key={pasoActual.imagen} src={pasoActual.imagen} alt="" width={440} height={440} className="h-full w-full animate-aparecer object-cover" />
        </div>

        <div className="min-w-0">
          <Rotulo color="var(--color-petroleo-oscuro)">
            Paso {paso + 1} de {PASOS_FORM.length}
          </Rotulo>
          {/* Destino del foco cuando se borra la última clase de «Tus clases» (TusClases.tsx). */}
          <h3 ref={tituloRef} data-destino-foco tabIndex={-1} className="titulo mt-1.5 text-tarjeta text-tinta outline-none">
            {pasoActual.titulo}
          </h3>
          <p className="mt-1 text-[15px] text-tinta-2" aria-live="polite">
            {paso === 1 ? ej.ayudaClase : pasoActual.ayuda}
          </p>

          <div className="mt-6">
            {paso === 0 && (
              <ElegirNivel
                valor={nivel}
                onCambio={setNivel}
                onElegir={(n) => {
                  setNivel(n);
                  irA(1);
                }}
              />
            )}

            {paso === 1 && (
              <div className="grid gap-5">
                <Campo etiqueta="Curso o clase" opcional>
                  <input
                    value={curso}
                    onChange={(e) => setCurso(e.target.value)}
                    placeholder={`Ej.: ${ej.curso}`}
                    maxLength={80}
                    className={CAMPO}
                  />
                </Campo>
                <Campo etiqueta="¿Qué te preocupa de esta clase?" opcional>
                  <textarea
                    value={preocupacion}
                    onChange={(e) => setPreocupacion(e.target.value)}
                    placeholder={`Ej.: ${ej.preocupacion}`}
                    maxLength={300}
                    rows={2}
                    className={cx(CAMPO_BASE, "field-sizing-content max-h-40 min-h-[76px] resize-none py-[13px] leading-6")}
                  />
                </Campo>
              </div>
            )}

            {paso === 2 && (
              <div>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4">
                  {OPCIONES.map((o) => {
                    const activa = o.id === modo;
                    return (
                      <button
                        key={o.id}
                        type="button"
                        onClick={() => setModo(o.id)}
                        aria-pressed={activa}
                        // Mientras graba, cambiar de opción desmontaría la grabadora y se perdería el audio.
                        disabled={grabando && !activa}
                        className={cx(
                          "relative flex flex-col overflow-hidden rounded-tarjeta bg-hoja text-left",
                          "transition-[translate,box-shadow,opacity] duration-300 ease-rebote motion-reduce:transition-none",
                          "disabled:cursor-not-allowed disabled:opacity-50",
                          activa
                            ? cx("-translate-y-1 shadow-elevada ring-[3px]", o.anillo)
                            : "shadow-suave enabled:hover:-translate-y-0.5 enabled:hover:shadow-flotante motion-reduce:hover:translate-y-0",
                        )}
                      >
                        <span
                          aria-hidden
                          className="grid h-[104px] w-full place-items-center sm:h-32 md:h-[150px]"
                          style={{ background: zonaIlus(o.suave, o.color) }}
                        >
                          <o.Ilus className="h-[86%] w-auto max-w-[92%]" />
                        </span>
                        <span className="block flex-1 p-4">
                          <span className="block text-[17px] font-semibold leading-[22px] text-tinta">{o.titulo}</span>
                          <span className="mt-1 block text-[14px] leading-5 text-gris">{o.detalle}</span>
                        </span>
                        {activa && (
                          <span className="absolute right-2.5 top-2.5">
                            <Insignia color={o.color} sobre={o.sobre} />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="mt-6">
                  {modo === "grabar" && <Grabadora alTerminar={(f) => agregar([f])} alGrabar={setGrabando} />}
                  {modo === "subir" && (
                    <ZonaArchivos
                      accept={ACEPTA_GRABACION}
                      titulo={"Elige o suelta la\u00a0grabación de\u00a0tu\u00a0clase"}
                      detalle="MP3, M4A, WAV, WEBM, MP4 o MOV. Si el video pesa mucho, mejor sube solo el audio."
                      Ilus={IlusGrabacion}
                      alElegir={agregar}
                    />
                  )}
                  {modo === "documentos" && (
                    <ZonaArchivos
                      accept={ACEPTA_DOCUMENTOS}
                      titulo={"Elige o suelta el\u00a0PDF o las\u00a0fotos"}
                      detalle="PDF de hasta 24 MB e imágenes de hasta 10 MB. También PowerPoint (.pptx) y Word (.docx)."
                      Ilus={IlusDocumentos}
                      alElegir={agregar}
                    />
                  )}
                  {modo === "texto" && (
                    <div>
                      <textarea
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        rows={8}
                        aria-label="Texto de tu clase"
                        placeholder="Pega aquí la transcripción de tu clase o tus apuntes…"
                        className="block w-full resize-y rounded-tarjeta bg-hoja p-4 text-[16px] leading-relaxed text-tinta shadow-suave ring-1 ring-[rgb(30_26_22/0.16)] transition-shadow duration-200 placeholder:text-gris-2 focus:ring-2 focus:ring-petroleo"
                      />
                      <p className="mt-2 px-1 text-[13px] text-gris">
                        {textoValido ? `${contarPalabras(texto)} palabras` : "Pega al menos unas pocas líneas."}
                      </p>
                    </div>
                  )}
                </div>

          {rechazos.length > 0 && (
                  <Aviso tipo="error" className="mt-4">
                    {rechazos.map((r) => (
                      <p key={r}>{r}</p>
                    ))}
                  </Aviso>
                )}

                {(archivos.length > 0 || mostrarTexto) && (
                  <div className="mt-6">
                    <p className="px-1 text-[14px] font-semibold text-tinta-2">Vas a usar</p>
                    <ul className="mt-2 space-y-2">
                      {archivos.map((f, i) => {
                        const tipo = TIPOS[tipoDeArchivo(f) ?? "texto"];
                        return (
                          <li
                            key={`${f.name}-${f.size}`}
                            className="flex animate-aparecer items-center gap-3 rounded-caja bg-hoja py-2 pl-3 pr-2 shadow-suave"
                          >
                            <ChipTipo {...tipo} />
                            <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-tinta">{f.name}</span>
                            <span className="shrink-0 text-[13px] text-gris">{peso(f.size)}</span>
                            <BotonQuitar
                              etiqueta={`Quitar ${f.name}`}
                              onClick={() => setArchivos((a) => a.filter((_, j) => j !== i))}
                            />
                          </li>
                        );
                      })}
                      {mostrarTexto && (
                        <li className="flex animate-aparecer items-center gap-3 rounded-caja bg-hoja py-2 pl-3 pr-2 shadow-suave">
                          <ChipTipo {...TIPOS.texto} />
                          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold text-tinta">Texto pegado</span>
                          <span className="shrink-0 text-[13px] text-gris">{contarPalabras(texto)} palabras</span>
                          <BotonQuitar etiqueta="Quitar el texto pegado" onClick={() => setTexto("")} />
                        </li>
                      )}
                    </ul>
                    {(faltaArchivos || faltaVoz) && (
                      <Aviso tipo="error" className="mt-3">
                        {faltaArchivos
                          ? "Este servidor todavía no puede recibir archivos. Por ahora pega el texto de la clase."
                          : "Este servidor todavía no puede transcribir grabaciones. Por ahora sube PDF, fotos o pega el texto."}
                      </Aviso>
                    )}
                  </div>
                )}
              </div>
            )}

            {paso === 3 && (
              <div className="grid gap-5 md:grid-cols-2">
            <Campo
                  etiqueta="Fecha del examen"
                  ayuda={
                    <p
                      id={idAyudaFecha}
                      className={cx(
                        "mt-1.5 min-h-[18px] text-[13px] leading-[18px]",
                        dias !== null && dias < 1 ? "text-coral-oscuro" : "text-gris-2",
                      )}
                    >
                      {dias === null
                        ? ""
                        : dias < 1
                          ? "Elige una fecha desde mañana."
                          : `${dias === 1 ? "Falta 1 día" : `Faltan ${dias} días`} · ${fechaLegible(fechaExamen)}`}
                    </p>
                  }
                >
                  <input
                    type="date"
                    value={fechaExamen}
                    min={manana || undefined}
                    onChange={(e) => setFechaElegida(e.target.value)}
                    aria-describedby={idAyudaFecha}
                    className={CAMPO}
                  />
                </Campo>
            <Segmentado
                  etiqueta="¿Cuándo prefieres repasar?"
                  opciones={[
                    { valor: "manana", texto: "Mañana" },
                    { valor: "tarde", texto: "Tarde" },
                    { valor: "noche", texto: "Noche" },
                  ]}
                  valor={franja}
                  onCambio={setFranja}
                />
                <Segmentado
                  etiqueta="Sesiones de repaso de"
                  opciones={[20, 30, 45].map((m) => ({ valor: m, texto: `${m} min` }))}
                  valor={minutos}
                  onCambio={setMinutos}
                />
                <div className="rounded-caja bg-hoja/80 p-4 text-[14px] leading-6 text-tinta-2 md:col-span-2">
                  <p className="font-semibold text-tinta">Vas a preparar</p>
                  <p>
                    {curso.trim() || "Tu clase"} · {NIVELES.find((n) => n.id === nivel)?.titulo ?? ""} ·{" "}
                    {archivos.length + (textoValido ? 1 : 0)} {archivos.length + (textoValido ? 1 : 0) === 1 ? "archivo" : "archivos"}
                  </p>
                </div>
              </div>
            )}
          </div>

          {estado && !estado.claude && (
            <Aviso tipo="error" className="mt-6">
              Este servidor de Repazo todavía no tiene configurada la IA, así que no podrá preparar tu clase. Si lo instalaste
              tú, revisa las variables del archivo <code>.env.example</code>.
            </Aviso>
          )}
          {error && (
            <Aviso tipo="error" className="mt-6">
              {error}
            </Aviso>
          )}

          {!puedeSeguir && paso !== 1 && paso !== 3 && (
            <p className="mt-4 text-[13.5px] text-gris" aria-live="polite">
              {motivo}
            </p>
          )}

          <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
            {paso > 0 ? (
              <Boton variante="fantasma" tamano="lg" onClick={() => irA(paso - 1)} disabled={grabando || enviando}>
                <Icono nombre="flecha" className="rotate-180" /> Atrás
              </Boton>
            ) : (
              <span />
            )}
            {paso < PASOS_FORM.length - 1 ? (
              <Boton tamano="lg" onClick={() => irA(paso + 1)} disabled={!puedeSeguir} className="bg-petroleo! hover:bg-petroleo-oscuro!">
                Continuar <Icono nombre="flecha" />
              </Boton>
            ) : (
              <Boton tamano="lg" onClick={enviar} disabled={enviando || grabando} className="bg-petroleo! hover:bg-petroleo-oscuro!">
                {enviando ? "Preparando…" : "Preparar mi repaso"} <Icono nombre="flecha" />
              </Boton>
            )}
          </div>
          {paso === PASOS_FORM.length - 1 && (
            <p className="mt-3 text-[14px] leading-snug text-gris">
              Tarda unos minutos. No cierres esta pestaña mientras tu equipo trabaja.
            </p>
          )}
        </div>
      </div>
    </Marco>
  );
}

function ChipTipo({ texto, color, fondo }: { texto: string; color: string; fondo: string }) {
  const estilo: CSSProperties = { color, background: fondo };
  return (
    <span
      className="inline-flex h-6 shrink-0 items-center rounded-full px-2 text-[11px] font-bold uppercase leading-[14px] tracking-[0.06em]"
      style={estilo}
    >
      {texto}
    </span>
  );
}

function BotonQuitar({ etiqueta, onClick }: { etiqueta: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={etiqueta}
      className="grid size-8 shrink-0 place-items-center rounded-full text-gris transition-colors hover:bg-papel-2 hover:text-tinta"
    >
      <Icono nombre="x" tamano={16} />
    </button>
  );
}
