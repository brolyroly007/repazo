"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cambiarClase } from "@/lib/cliente/almacen";
import { llamarAgente } from "@/lib/cliente/agentes";
import {
  callar,
  dictadoDisponible,
  dictar,
  hablarSiguiendo,
  lecturaDisponible,
  prepararVoces,
} from "@/lib/cliente/voz";
import type { PreguntaOral, SustentacionEvaluacion } from "@/lib/esquemas";
import type { Clase, NivelOral } from "@/lib/tipos";
import { UnaDiapositiva } from "../espacio/material/Diapositivas";
import { Aviso, Boton, Chip, Icono, Marco, Rotulo, Tarjeta, cx, numeroEs } from "../ui";
import { crearBoca } from "./boca";
import { EXAMINADORES, Examinador3D } from "./vivo/Examinador3D";

/*
 * Sustentación oral: el estudiante expone sus diapositivas y el Examinador (con cara, voz y boca
 * que sigue lo que dice) le hace 5 preguntas según el nivel elegido. Se responde hablando (o
 * escribiendo, si el navegador no dicta) y al final llega la nota sobre 20 con su comentario.
 * La voz es la del navegador: no pasa por nuestro servidor. Solo las preguntas y la nota usan IA.
 */

const NIVELES: NivelOral[] = ["basico", "intermedio", "avanzado"];

const NOMBRE_NIVEL: Record<NivelOral, string> = {
  basico: "Nivel básico",
  intermedio: "Nivel intermedio",
  avanzado: "Nivel avanzado",
};

const QUE_PREGUNTA: Record<NivelOral, string> = {
  basico: "Te pide definir y explicar con tus palabras. Para empezar a practicar.",
  intermedio: "Te pide relacionar ideas y aplicarlas a un caso. Como un examen oral.",
  avanzado: "Repregunta, pone contraejemplos y pregunta «¿y si…?». Como un jurado de tesis.",
};

const VEREDICTO: Record<SustentacionEvaluacion["preguntas"][number]["veredicto"], { texto: string; fondo: string; color: string }> = {
  bien: { texto: "Bien", fondo: "var(--color-salvia-suave)", color: "var(--color-salvia-oscuro)" },
  a_medias: { texto: "A medias", fondo: "var(--color-mostaza-suave)", color: "var(--color-mostaza-oscuro)" },
  falta: { texto: "Faltó", fondo: "var(--color-coral-suave)", color: "var(--color-coral-oscuro)" },
};

const completo = (n: NivelOral) => `${EXAMINADORES[n].titulo} ${EXAMINADORES[n].nombre}`;
const breve = (n: NivelOral) => `${EXAMINADORES[n].titulo} ${EXAMINADORES[n].nombre.split(" ").slice(-1)[0]}`;
const elDe = (n: NivelOral) => `${EXAMINADORES[n].titulo === "Dra." ? "La" : "El"} ${breve(n)}`;

type Fase = "nivel" | "preparando" | "sala" | "calificando" | "veredicto";

interface Preguntas {
  saludo: string;
  preguntas: PreguntaOral[];
}

/* ---------- Entradas desde el material ---------- */

/** Botón de la barra del material. */
export function BotonSustentar({ clase, className }: { clase: Clase; className?: string }) {
  const [abierta, setAbierta] = useState(false);
  if (!clase.material?.diapositivas.length || !clase.analisis) return null;
  return (
    <>
      <Boton tamano="sm" className={className} onClick={() => setAbierta(true)}>
        <Icono nombre="microfono" tamano={16} /> Sustentar con el Examinador
      </Boton>
      {abierta && <SalaSustentacion clase={clase} onCerrar={() => setAbierta(false)} />}
    </>
  );
}

/** Aviso grande arriba de las diapositivas. */
export function InvitacionSustentar({ clase }: { clase: Clase }) {
  const [abierta, setAbierta] = useState(false);
  if (!clase.material?.diapositivas.length || !clase.analisis) return null;
  const ultima = clase.sustentaciones?.at(-1);
  return (
    <Tarjeta className="mb-6 flex flex-wrap items-center gap-4 p-4 sm:flex-nowrap sm:p-5">
      <div className="flex shrink-0 -space-x-3">
        {NIVELES.map((n) => (
          <Image
            key={n}
            src={EXAMINADORES[n].cara}
            alt=""
            width={48}
            height={48}
            className="size-12 rounded-full border-2 border-hoja bg-pizarra-suave object-cover"
          />
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-[16px] leading-6 font-semibold text-tinta">Practica tu exposición con un examinador</p>
        <p className="text-[14px] leading-5 text-tinta-2">
          Expón estas diapositivas y responde en voz alta 5 preguntas del nivel que elijas.
          {ultima && ` Tu última nota: ${numeroEs(ultima.evaluacion.nota20)} sobre 20.`}
        </p>
      </div>
      <Boton onClick={() => setAbierta(true)} className="max-sm:w-full">
        <Icono nombre="microfono" tamano={18} /> Sustentar
      </Boton>
      {abierta && <SalaSustentacion clase={clase} onCerrar={() => setAbierta(false)} />}
    </Tarjeta>
  );
}

/* ---------- La sala (pantalla completa) ---------- */

function SalaSustentacion({ clase, onCerrar }: { clase: Clase; onCerrar: () => void }) {
  const idTitulo = useId();
  const caja = useRef<HTMLDivElement>(null);
  const [boca] = useState(crearBoca);
  const turno = useRef(0);
  const detenerDictado = useRef<(() => void) | null>(null);
  const abortar = useRef<AbortController | null>(null);

  const [fase, setFase] = useState<Fase>("nivel");
  const [nivel, setNivel] = useState<NivelOral>("intermedio");
  const [datos, setDatos] = useState<Preguntas | null>(null);
  const [actual, setActual] = useState(0);
  const [diapo, setDiapo] = useState(0);
  const [respuestas, setRespuestas] = useState<Record<string, string>>({});
  const [parcial, setParcial] = useState("");
  const [dictando, setDictando] = useState(false);
  const [hablando, setHablando] = useState(false);
  const [subtitulo, setSubtitulo] = useState("");
  const [error, setError] = useState<{ msg: string; reintento: () => void } | null>(null);
  const [evaluacion, setEvaluacion] = useState<SustentacionEvaluacion | null>(null);
  const [avisoVoz, setAvisoVoz] = useState("");
  const [soporte] = useState(() => ({ lee: lecturaDisponible(), dicta: dictadoDisponible() }));

  const total = clase.material?.diapositivas.length ?? 0;
  const titulo = clase.analisis?.titulo_clase || clase.titulo;
  const curso = clase.curso?.trim() || clase.analisis?.curso || "";

  /* Al abrir: sin scroll detrás, foco adentro. Al cerrar: silencio y nada a medias. */
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const enfocado = document.activeElement as HTMLElement | null;
    const vez = turno;
    caja.current?.focus();
    return () => {
      document.body.style.overflow = antes;
      vez.current++;
      callar();
      detenerDictado.current?.();
      abortar.current?.abort();
      enfocado?.focus?.();
    };
  }, []);

  const pararDictado = useCallback(() => {
    detenerDictado.current?.();
    detenerDictado.current = null;
  }, []);

  /** El examinador dice algo: subtítulo, boca y, al terminar, lo que siga. */
  const decir = useCallback(
    (texto: string, despues?: () => void) => {
      const mio = ++turno.current;
      setSubtitulo(texto);
      pararDictado();
      if (!soporte.lee) {
        despues?.();
        return;
      }
      boca.empezar(texto);
      setHablando(true);
      hablarSiguiendo(texto, {
        alLimite: (i) => {
          if (mio === turno.current) boca.limite(i);
        },
        alTerminar: () => {
          if (mio !== turno.current) return;
          boca.terminar();
          setHablando(false);
          despues?.();
        },
      });
    },
    [boca, pararDictado, soporte.lee],
  );

  const silenciar = useCallback(() => {
    turno.current++;
    callar();
    boca.terminar();
    setHablando(false);
  }, [boca]);

  const preguntar = useCallback(
    (lista: PreguntaOral[], i: number) => {
      setActual(i);
      setDiapo(lista[i].diapositiva);
      setParcial("");
      decir(lista[i].pregunta);
    },
    [decir],
  );

  async function pedirPreguntas() {
    if (!clase.material || !clase.analisis) return;
    setError(null);
    setEvaluacion(null);
    setFase("preparando");
    setSubtitulo("");
    prepararVoces();
    const ac = new AbortController();
    abortar.current = ac;
    try {
      const r = await llamarAgente<Preguntas>(
        "/api/agentes/sustentacion",
        {
          accion: "preguntas",
          nivel,
          texto: clase.texto,
          titulo,
          curso,
          temas: clase.analisis.temas,
          diapositivas: clase.material.diapositivas.map(({ titulo, puntos, tema_id }) => ({ titulo, puntos, tema_id })),
        },
        () => {},
        ac.signal,
      );
      if (ac.signal.aborted) return;
      setDatos(r);
      setRespuestas({});
      setActual(0);
      setDiapo(r.preguntas[0]?.diapositiva ?? 0);
      setFase("sala");
      decir(r.saludo, () => preguntar(r.preguntas, 0));
    } catch (e) {
      if (ac.signal.aborted) return;
      setError({ msg: e instanceof Error ? e.message : "No se pudo empezar.", reintento: () => void pedirPreguntas() });
    }
  }

  async function calificar() {
    if (!datos) return;
    silenciar();
    pararDictado();
    setError(null);
    setFase("calificando");
    setSubtitulo("");
    const ac = new AbortController();
    abortar.current = ac;
    try {
      const r = await llamarAgente<SustentacionEvaluacion>(
        "/api/agentes/sustentacion",
        { accion: "evaluar", nivel, texto: clase.texto, titulo, preguntas: datos.preguntas, respuestas },
        () => {},
        ac.signal,
      );
      if (ac.signal.aborted) return;
      setEvaluacion(r);
      setFase("veredicto");
      cambiarClase(clase.id, (c) => ({
        ...c,
        sustentaciones: [
          ...(c.sustentaciones ?? []),
          {
            id: crypto.randomUUID(),
            nivel,
            en: new Date().toISOString(),
            preguntas: datos.preguntas,
            respuestas,
            evaluacion: r,
          },
        ].slice(-10),
      }));
      decir(r.cierre);
    } catch (e) {
      if (ac.signal.aborted) return;
      setError({ msg: e instanceof Error ? e.message : "No se pudo calificar.", reintento: () => void calificar() });
    }
  }

  function alternarDictado(id: string) {
    if (dictando) {
      pararDictado();
      return;
    }
    silenciar();
    setAvisoVoz("");
    setParcial("");
    setDictando(true);
    detenerDictado.current = dictar({
      continuo: true,
      alParcial: setParcial,
      alFinal: (t) => {
        if (!t) return;
        setRespuestas((r) => ({ ...r, [id]: `${(r[id] ?? "").trim()} ${t}`.trim() }));
        setParcial("");
      },
      alTerminar: () => {
        setDictando(false);
        setParcial("");
        detenerDictado.current = null;
      },
      alError: setAvisoVoz,
    });
  }

  function siguiente() {
    if (!datos) return;
    pararDictado();
    if (actual < datos.preguntas.length - 1) preguntar(datos.preguntas, actual + 1);
    else void calificar();
  }

  function salir() {
    abortar.current?.abort();
    onCerrar();
  }

  function otroNivel() {
    silenciar();
    pararDictado();
    setDatos(null);
    setEvaluacion(null);
    setError(null);
    setFase("nivel");
  }

  /* Esc cierra; Tab no sale de la sala. Va en el documento: si el botón con el foco desaparece
     (al pasar de pregunta o al veredicto), el foco cae al body y aun así debe funcionar. */
  const alSalir = useRef(salir);
  useEffect(() => {
    alSalir.current = salir;
  });
  useEffect(() => {
    const teclas = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        alSalir.current();
        return;
      }
      atraparTab(e);
    };
    document.addEventListener("keydown", teclas);
    return () => document.removeEventListener("keydown", teclas);
  }, []);

  function atraparTab(e: globalThis.KeyboardEvent) {
    if (e.key !== "Tab" || !caja.current) return;
    if (!caja.current.contains(document.activeElement)) {
      e.preventDefault();
      caja.current.focus();
      return;
    }
    const foco = [...caja.current.querySelectorAll<HTMLElement>(
      'button:not([disabled]), textarea, [href], [tabindex]:not([tabindex="-1"])',
    )].filter((el) => el.offsetParent !== null);
    if (!foco.length) return;
    const primero = foco[0];
    const ultimo = foco[foco.length - 1];
    if (e.shiftKey && (document.activeElement === primero || document.activeElement === caja.current)) {
      e.preventDefault();
      ultimo.focus();
    } else if (!e.shiftKey && document.activeElement === ultimo) {
      e.preventDefault();
      primero.focus();
    }
  }

  const estadoAvatar = fase === "preparando" || fase === "calificando" ? "pensando" : hablando ? "hablando" : "escuchando";
  const pregunta = datos?.preguntas[actual];
  const nombreTema = (id: string) => clase.analisis?.temas.find((t) => t.id === id)?.nombre ?? "";

  let izquierda: ReactNode;
  let derechaAbajo: ReactNode = null;

  if (fase === "veredicto" && evaluacion && datos) {
    izquierda = <Veredicto nivel={nivel} evaluacion={evaluacion} datos={datos} respuestas={respuestas} nombreTema={nombreTema} />;
    derechaAbajo = (
      <div className="flex flex-col gap-2.5 sm:flex-row lg:flex-col">
        <Boton variante="acento" onClick={otroNivel} className="sm:flex-1 lg:flex-none">
          <Icono nombre="reintentar" tamano={18} /> Repetir con otro nivel
        </Boton>
        <Boton variante="secundario" onClick={salir} className="sm:flex-1 lg:flex-none">
          Volver al material
        </Boton>
      </div>
    );
  } else {
    izquierda = (
      <PanelDiapositiva
        clase={clase}
        indice={diapo}
        total={total}
        onMover={(i) => setDiapo(Math.min(Math.max(i, 0), total - 1))}
      />
    );
    if (fase === "sala" && pregunta && datos) {
      const id = pregunta.id;
      const ultima = actual === datos.preguntas.length - 1;
      derechaAbajo = (
        <Tarjeta className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Rotulo color="var(--color-pizarra-oscuro)">
              Pregunta {actual + 1} de {datos.preguntas.length}
            </Rotulo>
            {nombreTema(pregunta.tema_id) && <Chip className="max-w-full truncate">{nombreTema(pregunta.tema_id)}</Chip>}
          </div>
          <p className="mt-2.5 text-[17px] leading-[1.45] font-semibold text-tinta">{pregunta.pregunta}</p>
          <label htmlFor={`${idTitulo}-r`} className="mt-4 block text-[13px] font-semibold text-tinta-2">
            Tu respuesta{soporte.dicta ? " (puedes corregir lo dictado)" : ""}
          </label>
          <textarea
            id={`${idTitulo}-r`}
            rows={3}
            value={respuestas[id] ?? ""}
            onChange={(e) => setRespuestas((r) => ({ ...r, [id]: e.target.value }))}
            placeholder={soporte.dicta ? "Pulsa «Responder hablando» y explica con tus palabras…" : "Escribe tu respuesta con tus palabras…"}
            className="mt-1.5 w-full resize-y rounded-[12px] border border-linea-2 bg-papel/60 px-3.5 py-3 text-[15px] leading-[1.5] text-tinta outline-none placeholder:text-gris focus:border-pizarra focus:bg-hoja"
          />
          {dictando && (
            <p className="mt-2 flex items-start gap-2 text-[14px] leading-5 text-tinta-2" aria-live="polite">
              <span aria-hidden className="mt-1.5 block size-2 shrink-0 rounded-full bg-coral" />
              <span>
                <span className="font-semibold text-tinta">Escuchando</span>
                {parcial ? ` · ${parcial}` : " · habla cuando quieras"}
              </span>
            </p>
          )}
          {avisoVoz && <Aviso tipo="error" className="mt-3">{avisoVoz}</Aviso>}
          {!soporte.dicta && (
            <p className="mt-2 text-[13px] leading-5 text-gris">
              Este navegador no permite dictar: escribe tu respuesta. Para responder hablando, abre Repazo en Chrome o Edge.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {soporte.dicta && (
              <Boton variante={dictando ? "acento" : "principal"} onClick={() => alternarDictado(id)}>
                <Icono nombre={dictando ? "pausa" : "microfono"} tamano={18} />
                {dictando ? "Terminar de hablar" : "Responder hablando"}
              </Boton>
            )}
            {soporte.lee && (
              <Boton variante="secundario" onClick={() => (hablando ? silenciar() : decir(pregunta.pregunta))}>
                <Icono nombre={hablando ? "pausa" : "reproducir"} tamano={16} />
                {hablando ? "Callar" : "Escuchar de nuevo"}
              </Boton>
            )}
            <Boton variante="suave" onClick={siguiente} className="ml-auto">
              {ultima ? "Terminar sustentación" : "Siguiente pregunta"} <Icono nombre="flecha" tamano={16} />
            </Boton>
          </div>
        </Tarjeta>
      );
    }
  }

  const sala = (
    <div
      ref={caja}
      role="dialog"
      aria-modal="true"
      aria-labelledby={idTitulo}
      tabIndex={-1}
      className="fixed inset-0 z-[80] overflow-y-auto bg-papel [background-image:radial-gradient(120%_60%_at_100%_0%,var(--color-pizarra-suave),transparent_60%)] outline-none"
    >
      <header className="sticky top-0 z-10 border-b border-linea bg-papel/85 backdrop-blur">
        <div className="mx-auto flex max-w-[1320px] items-center gap-3 px-4 py-3 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="text-rotulo text-pizarra-oscuro uppercase">Sustentación oral</p>
            <h2 id={idTitulo} className="titulo truncate text-[18px] leading-6 text-tinta sm:text-[20px]">
              {titulo}
            </h2>
          </div>
          {fase !== "nivel" && (
            <Chip fondo="var(--color-pizarra-suave)" color="var(--color-pizarra-oscuro)" className="max-sm:hidden">
              {NOMBRE_NIVEL[nivel]} · {breve(nivel)}
            </Chip>
          )}
          <Boton variante="fantasma" tamano="sm" onClick={salir}>
            <Icono nombre="x" tamano={16} /> Salir
          </Boton>
        </div>
      </header>

      {fase === "nivel" ? (
        <ElegirNivel nivel={nivel} onNivel={setNivel} onEmpezar={() => void pedirPreguntas()} dicta={soporte.dicta} lee={soporte.lee} />
      ) : (
        <div className="mx-auto grid max-w-[1320px] gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] lg:gap-7">
          {/* En el celular: primero la llamada, luego la diapositiva y al final la respuesta. */}
          <div className="order-2 min-w-0 lg:order-none">{izquierda}</div>
          <div className="contents min-w-0 lg:block lg:space-y-4">
            <Llamada
              nivel={nivel}
              hablando={hablando}
              boca={boca.forma}
              estado={estadoAvatar}
              subtitulo={
                fase === "preparando"
                  ? `${elDe(nivel)} está preparando tus preguntas…`
                  : fase === "calificando"
                    ? `${elDe(nivel)} está calificando tu sustentación…`
                    : subtitulo
              }
              pensando={fase === "preparando" || fase === "calificando"}
            />
            {error && (
              <Aviso tipo="error" titulo="Algo falló" className="order-3 lg:order-none">
                <p>{error.msg}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Boton variante="secundario" tamano="sm" onClick={error.reintento}>
                    <Icono nombre="reintentar" tamano={16} /> Reintentar
                  </Boton>
                  <Boton variante="fantasma" tamano="sm" onClick={otroNivel}>
                    Elegir otro nivel
                  </Boton>
                </div>
              </Aviso>
            )}
            {derechaAbajo && <div className="order-3 min-w-0 lg:order-none">{derechaAbajo}</div>}
          </div>
        </div>
      )}
    </div>
  );

  return createPortal(sala, document.body);
}

/* ---------- Piezas ---------- */

function ElegirNivel({
  nivel,
  onNivel,
  onEmpezar,
  dicta,
  lee,
}: {
  nivel: NivelOral;
  onNivel: (n: NivelOral) => void;
  onEmpezar: () => void;
  dicta: boolean;
  lee: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-12">
      <h3 className="titulo text-[30px] leading-[1.1] text-tinta sm:text-[40px]">¿Quién te toma la sustentación?</h3>
      <p className="mt-3 max-w-[60ch] text-[16px] leading-6 text-tinta-2">
        Expón tus diapositivas y responde en voz alta. Cada examinador pregunta distinto: elige el nivel con el que quieres
        practicar.
      </p>
      <div role="radiogroup" aria-label="Nivel de la sustentación" className="mt-7 grid gap-4 md:grid-cols-3">
        {NIVELES.map((n) => {
          const e = EXAMINADORES[n];
          const activo = n === nivel;
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={activo}
              onClick={() => onNivel(n)}
              className={cx(
                "group flex flex-col rounded-tarjeta bg-hoja p-5 text-left shadow-flotante outline-none transition-[translate,box-shadow] duration-200 ease-salida hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-pizarra motion-reduce:hover:translate-y-0",
                activo && "ring-2 ring-tinta",
              )}
            >
              <div className="flex items-center gap-3.5">
                <Image src={e.cara} alt="" width={64} height={64} className="size-16 shrink-0 rounded-full bg-pizarra-suave object-cover" />
                <div className="min-w-0">
                  <p className="text-[13px] leading-5 font-semibold text-pizarra-oscuro">{NOMBRE_NIVEL[n]}</p>
                  <p className="text-[17px] leading-6 font-semibold text-tinta">{completo(n)}</p>
                  <p className="text-[14px] leading-5 text-gris">{e.rasgo}</p>
                </div>
                <span
                  aria-hidden
                  className={cx(
                    "ml-auto grid size-6 shrink-0 place-items-center rounded-full border-2",
                    activo ? "border-tinta bg-tinta text-hoja" : "border-linea-2",
                  )}
                >
                  {activo && <Icono nombre="check" tamano={14} />}
                </span>
              </div>
              <p className="mt-4 text-[15px] leading-[1.5] text-tinta-2">{QUE_PREGUNTA[n]}</p>
            </button>
          );
        })}
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Boton variante="acento" tamano="lg" onClick={onEmpezar}>
          Empezar sustentación <Icono nombre="flecha" />
        </Boton>
        <p className="text-[14px] leading-5 text-gris">5 preguntas · unos 10 minutos{dicta ? " · usa tu micrófono" : ""}</p>
      </div>
      {(!dicta || !lee) && (
        <Aviso className="mt-5 max-w-[62ch]">
          {!lee
            ? "Este navegador no puede leer en voz alta: verás las preguntas escritas."
            : "Este navegador no permite dictar: podrás escribir tus respuestas. Para responder hablando, abre Repazo en Chrome o Edge."}
        </Aviso>
      )}
    </div>
  );
}

function Llamada({
  nivel,
  hablando,
  boca,
  estado,
  subtitulo,
  pensando,
}: {
  nivel: NivelOral;
  hablando: boolean;
  boca: () => number;
  estado: "hablando" | "escuchando" | "pensando";
  subtitulo: string;
  pensando: boolean;
}) {
  return (
    <div className="order-1 min-w-0 lg:order-none">
      <div className="relative aspect-video overflow-hidden rounded-[18px] bg-pizarra-oscuro shadow-elevada">
        <Examinador3D key={nivel} nivel={nivel} hablando={hablando} boca={boca} estado={estado} />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-tinta/70 px-2.5 py-1 text-[12px] font-semibold text-hoja backdrop-blur-sm">
          <span aria-hidden className="block size-1.5 rounded-full bg-coral" /> Sustentación
        </span>
        <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-[10px] bg-tinta/70 px-3 py-1.5 text-[13px] leading-4 text-hoja backdrop-blur-sm">
          <span className="font-semibold">{completo(nivel)}</span>
          <span className="text-sobre-tinta-2"> · {NOMBRE_NIVEL[nivel]}</span>
        </span>
      </div>
      <div
        aria-live="polite"
        className={cx(
          "mt-3 min-h-[76px] rounded-[14px] px-4 py-3 text-[15px] leading-[1.5]",
          pensando ? "bg-pizarra-suave text-pizarra-oscuro" : "bg-tinta text-hoja",
        )}
      >
        {subtitulo ? (
          <>
            {!pensando && <span className="block text-[12px] font-semibold text-sobre-tinta-2">{breve(nivel)} dice:</span>}
            {subtitulo}
          </>
        ) : (
          <span className="text-sobre-tinta-2">{breve(nivel)} te escucha.</span>
        )}
      </div>
    </div>
  );
}

function PanelDiapositiva({
  clase,
  indice,
  total,
  onMover,
}: {
  clase: Clase;
  indice: number;
  total: number;
  onMover: (i: number) => void;
}) {
  const d = clase.material?.diapositivas[indice];
  return (
    <Marco tono="var(--color-pizarra-suave)" className="p-3 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3 px-1">
        <p className="text-[14px] leading-5 font-semibold text-tinta">
          Tus diapositivas <span className="font-normal text-gris">· {indice + 1} de {total}</span>
        </p>
        <div className="flex gap-1.5">
          <Boton variante="secundario" tamano="sm" aria-label="Diapositiva anterior" disabled={indice <= 0} onClick={() => onMover(indice - 1)} className="w-9 px-0">
            <Icono nombre="atras" tamano={16} />
          </Boton>
          <Boton variante="secundario" tamano="sm" aria-label="Diapositiva siguiente" disabled={indice >= total - 1} onClick={() => onMover(indice + 1)} className="w-9 px-0">
            <Icono nombre="flecha" tamano={16} />
          </Boton>
        </div>
      </div>
      <UnaDiapositiva clase={clase} indice={indice} />
      {d?.nota && (
        <p className="mt-3.5 px-1 text-[14px] leading-[1.55] text-tinta-2">
          <span className="font-semibold text-tinta">Qué decir: </span>
          {d.nota}
        </p>
      )}
    </Marco>
  );
}

function Veredicto({
  nivel,
  evaluacion,
  datos,
  respuestas,
  nombreTema,
}: {
  nivel: NivelOral;
  evaluacion: SustentacionEvaluacion;
  datos: Preguntas;
  respuestas: Record<string, string>;
  nombreTema: (id: string) => string;
}) {
  const aprobado = evaluacion.nota20 >= 11;
  return (
    <Marco tono={aprobado ? "var(--color-salvia-suave)" : "var(--color-mostaza-suave)"} className="p-3 sm:p-5">
      <Tarjeta className="p-5 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <Rotulo color="var(--color-pizarra-oscuro)">Veredicto · {NOMBRE_NIVEL[nivel]}</Rotulo>
            <p className="titulo mt-1 text-[24px] leading-tight text-tinta sm:text-[28px]">
              {aprobado ? "Sustentación aprobada" : "Todavía no, pero ya sabes qué reforzar"}
            </p>
          </div>
          <p className="cifra text-[56px] leading-none text-tinta">
            {numeroEs(evaluacion.nota20)}
            <span className="text-[22px] text-gris"> /20</span>
          </p>
        </div>

        <ol className="mt-6 space-y-3">
          {datos.preguntas.map((p, i) => {
            const c = evaluacion.preguntas.find((x) => x.id === p.id);
            const v = VEREDICTO[c?.veredicto ?? "falta"];
            return (
              <li key={p.id} className="rounded-[14px] border border-linea p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="cifra text-[14px] text-gris">{i + 1}.</span>
                  <Chip fondo={v.fondo} color={v.color}>
                    {v.texto}
                  </Chip>
                  {nombreTema(p.tema_id) && <span className="text-[13px] text-gris">{nombreTema(p.tema_id)}</span>}
                </div>
                <p className="mt-2 text-[15px] leading-[1.45] font-semibold text-tinta">{p.pregunta}</p>
                {respuestas[p.id]?.trim() && (
                  <p className="mt-1.5 text-[14px] leading-[1.5] text-gris">Respondiste: «{respuestas[p.id].trim()}»</p>
                )}
                {c?.comentario && <p className="mt-1.5 text-[14px] leading-[1.5] text-tinta-2">{c.comentario}</p>}
              </li>
            );
          })}
        </ol>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Lista titulo="Lo que explicaste bien" items={evaluacion.fortalezas} color="var(--color-salvia)" />
          <Lista titulo="Lo que hay que reforzar" items={evaluacion.reforzar} color="var(--color-coral)" />
        </div>
      </Tarjeta>
    </Marco>
  );
}

function Lista({ titulo, items, color }: { titulo: string; items: string[]; color: string }) {
  if (!items.length) return null;
  return (
    <div className="rounded-[14px] bg-papel p-4">
      <p className="text-[15px] font-semibold text-tinta">{titulo}</p>
      <ul className="mt-2 space-y-1.5">
        {items.map((t, i) => (
          <li key={i} className="grid grid-cols-[14px_minmax(0,1fr)] items-start text-[14px] leading-[1.5] text-tinta-2">
            <span aria-hidden className="mt-[0.55em] block size-1.5 rounded-full" style={{ background: color }} />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
