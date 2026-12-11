"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { nuevaClase, tipoDeArchivo, zona } from "@/lib/cliente/conductor";
import { empezarGrabacion, type Grabacion, type ModoGrabacion } from "@/lib/cliente/grabador";
import { CLASE_EJEMPLO } from "@/lib/ejemplo";
import { hoyEn, sumarDias } from "@/lib/fechas";
import type { Preferencias } from "@/lib/tipos";
import { IlusClaseVirtual, IlusDocumentos, IlusGrabacion, IlusTexto } from "../ilustraciones";
import { Aviso, Boton, Icono, cx } from "../ui";

type Modo = "grabar" | "subir" | "documentos" | "texto";

const OPCIONES: {
  id: Modo;
  titulo: string;
  detalle: string;
  color: string;
  suave: string;
  Ilus: ComponentType<{ className?: string }>;
}[] = [
  { id: "grabar", titulo: "Grabar mi clase", detalle: "Zoom, Meet, Teams o en el salón", color: "#EF6F57", suave: "#FDE3DC", Ilus: IlusClaseVirtual },
  { id: "subir", titulo: "Subir la grabación", detalle: "Audio o video de la clase", color: "#8C7AE6", suave: "#E9E5FB", Ilus: IlusGrabacion },
  { id: "documentos", titulo: "Subir PDF o fotos", detalle: "Diapositivas, separatas, la pizarra", color: "#3D8FD1", suave: "#DCEAFA", Ilus: IlusDocumentos },
  { id: "texto", titulo: "Pegar el texto", detalle: "Una transcripción o tus apuntes", color: "#17635D", suave: "#D6EBE8", Ilus: IlusTexto },
];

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
  return `${(bytes / MB).toFixed(bytes < 10 * MB ? 1 : 0)} MB`;
}

const sinSuscripcion = () => () => {};
function useHoy(): string {
  return useSyncExternalStore(sinSuscripcion, () => hoyEn(zona()), () => "");
}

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

/* ---------- Zona para soltar archivos ---------- */

function ZonaArchivos({
  accept,
  titulo,
  detalle,
  color,
  suave,
  alElegir,
}: {
  accept: string;
  titulo: string;
  detalle: string;
  color: string;
  suave: string;
  alElegir: (f: File[]) => void;
}) {
  const [encima, setEncima] = useState(false);
  return (
    <label
      onDragOver={(e) => {
        e.preventDefault();
        setEncima(true);
      }}
      onDragLeave={() => setEncima(false)}
      onDrop={(e) => {
        e.preventDefault();
        setEncima(false);
        alElegir([...e.dataTransfer.files]);
      }}
      className={cx(
        "group flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-10 text-center transition",
        encima ? "scale-[1.01]" : "hover:-translate-y-px",
      )}
      style={{ borderColor: encima ? color : `${color}66`, background: encima ? suave : `${suave}80` }}
    >
      <input
        type="file"
        multiple
        accept={accept}
        className="sr-only"
        onChange={(e) => {
          alElegir([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      <span className="grid h-12 w-12 place-items-center rounded-2xl text-hoja shadow-suave" style={{ background: color }}>
        <Icono nombre="mas" tamano={22} />
      </span>
      <span className="text-base font-semibold text-tinta">{titulo}</span>
      <span className="max-w-md text-sm text-gris">{detalle}</span>
    </label>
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

function Grabadora({ alTerminar }: { alTerminar: (f: File) => void }) {
  const [modo, setModo] = useState<ModoGrabacion>("virtual");
  const [conMicro, setConMicro] = useState(false);
  const [grabacion, setGrabacion] = useState<Grabacion | null>(null);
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
      <div className="rounded-2xl bg-tinta p-6 text-hoja shadow-alta sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="h-3.5 w-3.5 rounded-full bg-coral" />
            <span className="text-sm font-semibold uppercase tracking-wider text-[#f3d9d1]">Grabando la clase</span>
          </div>
          <span className="titulo text-4xl font-bold tabular-nums">{reloj(segundos)}</span>
        </div>
        <div className="mt-6 flex h-16 items-center gap-[3px]" aria-hidden>
          {niveles.map((n, i) => (
            <span
              key={i}
              className="flex-1 rounded-full bg-coral transition-[height] duration-100"
              style={{ height: `${Math.max(6, n * 100)}%`, opacity: 0.35 + (i / niveles.length) * 0.65 }}
            />
          ))}
        </div>
        <p className="mt-5 text-sm leading-relaxed text-[#d9d1c5]">
          No cierres esta pestaña. Puedes seguir tu clase en la otra pestaña o ventana; aquí solo se guarda el audio.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Boton variante="acento" onClick={() => void terminar(grabacion)}>
            <Icono nombre="check" /> Terminar y usar la grabación
          </Boton>
          <Boton
            variante="fantasma"
            className="text-[#d9d1c5] hover:bg-white/10 hover:text-hoja"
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
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            {
              id: "virtual",
              icono: "pantalla",
              titulo: "Clase virtual",
              texto: "Graba el audio de la pestaña o pantalla de Zoom, Meet o Teams.",
            },
            {
              id: "presencial",
              icono: "microfono",
              titulo: "Clase presencial",
              texto: "Graba con el micrófono de tu laptop o celular, cerca de quien explica.",
            },
          ] as const
        ).map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => setModo(o.id)}
            className={cx(
              "flex items-start gap-3 rounded-2xl p-4 text-left ring-1 transition",
              modo === o.id ? "bg-coral-suave ring-coral" : "bg-hoja ring-linea hover:ring-[rgb(30_26_22/0.2)]",
            )}
            aria-pressed={modo === o.id}
          >
            <span className={cx("grid h-10 w-10 shrink-0 place-items-center rounded-xl", modo === o.id ? "bg-coral text-hoja" : "bg-papel-2 text-tinta-2")}>
              <Icono nombre={o.icono} />
            </span>
            <span>
              <span className="block font-semibold">{o.titulo}</span>
              <span className="block text-sm leading-snug text-gris">{o.texto}</span>
            </span>
          </button>
        ))}
      </div>

      {modo === "virtual" && (
        <div className="rounded-2xl bg-papel-2/70 p-4 text-sm leading-relaxed text-tinta-2">
          <p>
            Al empezar, el navegador te preguntará qué compartir. Elige la <b>pestaña de tu clase</b> y activa{" "}
            <b>«Compartir también el audio de la pestaña»</b>. Si usas la app de Zoom o Teams, elige <b>toda la pantalla</b> y
            activa <b>«Compartir el audio del sistema»</b>.
          </p>
          <label className="mt-3 flex cursor-pointer items-center gap-2.5 font-medium text-tinta">
            <input type="checkbox" checked={conMicro} onChange={(e) => setConMicro(e.target.checked)} className="h-4 w-4 accent-[#EF6F57]" />
            Grabar también mi micrófono (si voy a participar)
          </label>
        </div>
      )}

      {error && <Aviso tipo="error">{error}</Aviso>}

      <Boton tamano="lg" onClick={empezar} className="w-full sm:w-auto">
        <span className="h-3 w-3 rounded-full bg-coral" /> Empezar a grabar
      </Boton>
      <p className="text-xs text-gris">Funciona en Chrome o Edge desde una computadora. Una hora de clase pesa unos 20 MB.</p>
    </div>
  );
}

/* ---------- Formulario ---------- */

export function NuevaClase() {
  const router = useRouter();
  const hoy = useHoy();
  const [modo, setModo] = useState<Modo>("subir");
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

  const fechaExamen = fechaElegida || (hoy ? sumarDias(hoy, 7) : "");
  const manana = hoy ? sumarDias(hoy, 1) : "";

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
        preocupacion,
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

  const opcion = OPCIONES.find((o) => o.id === modo)!;

  return (
    <div className="rounded-[28px] bg-hoja p-5 shadow-alta ring-1 ring-linea sm:p-8">
      {estado && !estado.claude && (
        <Aviso tipo="error" className="mb-6">
          Este servidor de Repazo todavía no tiene configurada la IA, así que no podrá preparar tu clase. Si lo instalaste tú,
          revisa las variables del archivo <code>.env.example</code>.
        </Aviso>
      )}

      <p className="text-sm font-semibold uppercase tracking-wider text-gris">1 · Tu clase</p>
      <h3 className="titulo mt-1 text-2xl font-bold">¿Cómo nos llega tu clase?</h3>

      <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {OPCIONES.map((o) => {
          const activa = o.id === modo;
          return (
            <button
              key={o.id}
              type="button"
              onClick={() => setModo(o.id)}
              aria-pressed={activa}
              className={cx(
                "group relative overflow-hidden rounded-2xl text-left transition duration-200",
                activa ? "-translate-y-0.5 shadow-media" : "shadow-suave hover:-translate-y-0.5 hover:shadow-media",
              )}
              style={{ background: "#FFFDF9", boxShadow: activa ? `0 0 0 2px ${o.color}, 0 14px 30px -14px ${o.color}99` : undefined }}
            >
              <div className="px-2 pt-3" style={{ background: o.suave }}>
                <o.Ilus className="mx-auto h-24 w-full sm:h-28" />
              </div>
              <div className="px-3.5 pb-3.5 pt-3">
                <p className="font-semibold leading-tight text-tinta">{o.titulo}</p>
                <p className="mt-0.5 text-[13px] leading-snug text-gris">{o.detalle}</p>
              </div>
              {activa && (
                <span className="absolute right-2.5 top-2.5 grid h-6 w-6 place-items-center rounded-full text-hoja" style={{ background: o.color }}>
                  <Icono nombre="check" tamano={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {modo === "grabar" && (
          <Grabadora
            alTerminar={(f) => {
              agregar([f]);
            }}
          />
        )}
        {modo === "subir" && (
          <ZonaArchivos
            accept={ACEPTA_GRABACION}
            titulo="Elige o suelta la grabación de tu clase"
            detalle="MP3, M4A, WAV, WEBM, MP4 o MOV. Si el video pesa mucho, mejor sube solo el audio."
            color={opcion.color}
            suave={opcion.suave}
            alElegir={agregar}
          />
        )}
        {modo === "documentos" && (
          <ZonaArchivos
            accept={ACEPTA_DOCUMENTOS}
            titulo="Elige o suelta tus archivos"
            detalle="PDF, PowerPoint (.pptx), Word (.docx) o fotos de la pizarra (JPG, PNG). Puedes subir varios."
            color={opcion.color}
            suave={opcion.suave}
            alElegir={agregar}
          />
        )}
        {modo === "texto" && (
          <div>
            <textarea
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              rows={8}
              placeholder="Pega aquí la transcripción de tu clase o tus apuntes…"
              className="w-full resize-y rounded-2xl bg-papel/60 p-4 text-[15px] leading-relaxed ring-1 ring-linea outline-none transition placeholder:text-gris-2 focus:bg-hoja focus:ring-2 focus:ring-petroleo"
            />
            <p className="mt-1.5 text-xs text-gris">
              {texto.trim().length < 40 ? "Mínimo unas pocas líneas." : `${texto.trim().split(/\s+/).length} palabras`}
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

      {(archivos.length > 0 || (textoValido && modo !== "texto")) && (
        <div className="mt-6">
          <p className="text-sm font-semibold text-tinta-2">Vas a usar</p>
          <ul className="mt-2 flex flex-wrap gap-2">
            {archivos.map((f, i) => {
              const tipo = tipoDeArchivo(f);
              const color = tipo === "audio" || tipo === "video" ? "#8C7AE6" : tipo === "imagen" ? "#4FA67A" : "#3D8FD1";
              return (
                <li key={`${f.name}-${i}`} className="flex items-center gap-2 rounded-xl bg-papel-2/80 py-1.5 pl-2 pr-1 text-sm">
                  <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                  <span className="max-w-[220px] truncate font-medium">{f.name}</span>
                  <span className="text-gris">{peso(f.size)}</span>
                  <button
                    type="button"
                    onClick={() => setArchivos((a) => a.filter((_, j) => j !== i))}
                    className="grid h-7 w-7 place-items-center rounded-lg text-gris hover:bg-papel-3 hover:text-tinta"
                    aria-label={`Quitar ${f.name}`}
                  >
                    <Icono nombre="x" tamano={15} />
                  </button>
                </li>
              );
            })}
            {textoValido && modo !== "texto" && (
              <li className="flex items-center gap-2 rounded-xl bg-papel-2/80 px-3 py-1.5 text-sm">
                <span className="h-2 w-2 rounded-full bg-petroleo" />
                <span className="font-medium">Texto pegado</span>
                <span className="text-gris">{texto.trim().split(/\s+/).length} palabras</span>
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

      <div className="my-8 h-px bg-linea" />

      <p className="text-sm font-semibold uppercase tracking-wider text-gris">2 · Tu examen</p>
      <h3 className="titulo mt-1 text-2xl font-bold">¿Para cuándo lo necesitas?</h3>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold">Fecha del examen</span>
          <input
            type="date"
            value={fechaExamen}
            min={manana || undefined}
            onChange={(e) => setFechaElegida(e.target.value)}
            className="mt-1.5 h-12 w-full rounded-xl bg-papel/60 px-3.5 text-[15px] ring-1 ring-linea outline-none focus:bg-hoja focus:ring-2 focus:ring-petroleo"
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold">
            Curso <span className="font-normal text-gris">(opcional)</span>
          </span>
          <input
            value={curso}
            onChange={(e) => setCurso(e.target.value)}
            placeholder="Ej.: Microeconomía"
            maxLength={80}
            className="mt-1.5 h-12 w-full rounded-xl bg-papel/60 px-3.5 text-[15px] ring-1 ring-linea outline-none placeholder:text-gris-2 focus:bg-hoja focus:ring-2 focus:ring-petroleo"
          />
        </label>
        <label className="block md:col-span-2">
          <span className="text-sm font-semibold">
            ¿Qué te preocupa de esta clase? <span className="font-normal text-gris">(opcional)</span>
          </span>
          <input
            value={preocupacion}
            onChange={(e) => setPreocupacion(e.target.value)}
            placeholder="Ej.: no entiendo cuándo se desplaza la curva"
            maxLength={300}
            className="mt-1.5 h-12 w-full rounded-xl bg-papel/60 px-3.5 text-[15px] ring-1 ring-linea outline-none placeholder:text-gris-2 focus:bg-hoja focus:ring-2 focus:ring-petroleo"
          />
        </label>
        <div>
          <span className="text-sm font-semibold">¿Cuándo prefieres repasar?</span>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-papel-2/80 p-1">
            {(
              [
                ["manana", "Mañana"],
                ["tarde", "Tarde"],
                ["noche", "Noche"],
              ] as const
            ).map(([v, t]) => (
              <button
                key={v}
                type="button"
                onClick={() => setFranja(v)}
                aria-pressed={franja === v}
                className={cx(
                  "h-10 rounded-lg text-sm font-semibold transition",
                  franja === v ? "bg-hoja text-tinta shadow-suave" : "text-gris hover:text-tinta",
                )}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="text-sm font-semibold">Sesiones de repaso de</span>
          <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-xl bg-papel-2/80 p-1">
            {[20, 30, 45].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMinutos(m)}
                aria-pressed={minutos === m}
                className={cx(
                  "h-10 rounded-lg text-sm font-semibold transition",
                  minutos === m ? "bg-hoja text-tinta shadow-suave" : "text-gris hover:text-tinta",
                )}
              >
                {m} min
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <Aviso tipo="error" className="mt-6">
          {error}
        </Aviso>
      )}

      <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <Boton tamano="lg" onClick={enviar} disabled={enviando}>
          {enviando ? "Preparando…" : "Preparar mi repaso"} <Icono nombre="flecha" />
        </Boton>
        <p className="text-sm text-gris">Toma unos minutos. Verás a cada agente trabajar en vivo.</p>
      </div>
    </div>
  );
}
