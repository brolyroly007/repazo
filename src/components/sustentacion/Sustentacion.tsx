"use client";

import Image from "next/image";
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cambiarClase } from "@/lib/cliente/almacen";
import { llamarAgente } from "@/lib/cliente/agentes";
import {
  dictadoDisponible,
  dictar,
  hablarSiguiendo,
  lecturaDisponible,
  prepararVoces,
} from "@/lib/cliente/voz";
import type { PreguntaOral, SustentacionEvaluacion, SustentacionTurno } from "@/lib/esquemas";
import type { Clase, NivelOral } from "@/lib/tipos";
import { callarNatural, desbloquearVoz, hablarNatural, precargarNatural } from "@/lib/cliente/vozNatural";
import { UnaDiapositiva } from "../espacio/material/Diapositivas";
import { Aviso, Boton, Chip, Icono, Marco, Rotulo, Tarjeta, cx, numeroEs } from "../ui";
import { crearBoca } from "./boca";
import { EXAMINADORES, Examinador3D } from "./vivo/Examinador3D";

/*
 * Sustentación oral: el estudiante expone sus diapositivas y tres profesores (con cara, voz y
 * boca que sigue lo que dicen) le preguntan por turnos según el nivel elegido. Es una
 * conversación: tras cada respuesta, el profesor reacciona en vivo y repregunta si quedó algo
 * flojo. El micrófono se abre solo cuando le preguntan y la respuesta se envía tras un silencio.
 * Al final los profesores deliberan en voz baja y llega la nota sobre 20 con su comentario.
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
  avanzado: "Repregunta, pone contraejemplos y pregunta «¿y si…?». Como un examen final exigente.",
};

const VEREDICTO: Record<SustentacionEvaluacion["preguntas"][number]["veredicto"], { texto: string; fondo: string; color: string }> = {
  bien: { texto: "Bien", fondo: "var(--color-salvia-suave)", color: "var(--color-salvia-oscuro)" },
  a_medias: { texto: "A medias", fondo: "var(--color-mostaza-suave)", color: "var(--color-mostaza-oscuro)" },
  falta: { texto: "Faltó", fondo: "var(--color-coral-suave)", color: "var(--color-coral-oscuro)" },
};

const completo = (n: NivelOral) => `${EXAMINADORES[n].titulo} ${EXAMINADORES[n].nombre}`;
const breve = (n: NivelOral) => `${EXAMINADORES[n].titulo} ${EXAMINADORES[n].nombre.split(" ").slice(-1)[0]}`;
const apellido = (n: NivelOral) => EXAMINADORES[n].nombre.split(" ").slice(-1)[0];
/** «la profesora Paredes», «el profesor Torres». */
const elDe = (n: NivelOral) => `${EXAMINADORES[n].el} ${apellido(n)}`;
/** «a la profesora Paredes», «al profesor Torres». */
const aDe = (n: NivelOral) => (EXAMINADORES[n].el.startsWith("el ") ? `al ${elDe(n).slice(3)}` : `a ${elDe(n)}`);
const mayuscula = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/** Tras este silencio (sin palabras nuevas del dictado) la respuesta se envía sola. */
const SILENCIO_MS = 2600;

type Fase = "nivel" | "preparando" | "sala" | "calificando" | "deliberando" | "veredicto";

interface Preguntas {
  saludo: string;
  preguntas: PreguntaOral[];
}

interface Linea {
  de: "profesor" | "estudiante";
  quien?: NivelOral;
  texto: string;
}

/** Quién hace cada pregunta: preside el del nivel y, con los tres, se turnan. */
function ordenDeTurnos(nivel: NivelOral, panel: boolean, total: number): NivelOral[] {
  if (!panel) return Array.from({ length: total }, () => nivel);
  const orden = [nivel, ...NIVELES.filter((n) => n !== nivel)];
  return Array.from({ length: total }, (_, i) => orden[i % orden.length]);
}

/** Lo conversado sobre una pregunta, tal como se manda a calificar. */
function transcripcion(lineas: Linea[]): string {
  return lineas
    .slice(1)
    .map((l) => (l.de === "estudiante" ? `Estudiante: «${l.texto}»` : `${l.quien ? breve(l.quien) : "Profesor"}: «${l.texto}»`))
    .join(" / ")
    .slice(0, 5800);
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
  const silencio = useRef<number | null>(null);
  const textoDictado = useRef({ final: "", parcial: "" });

  const [fase, setFase] = useState<Fase>("nivel");
  const [nivel, setNivel] = useState<NivelOral>("intermedio");
  const [panel, setPanel] = useState(true);
  const [vozNatural, setVozNatural] = useState(true);
  const [datos, setDatos] = useState<Preguntas | null>(null);
  const [turnos, setTurnos] = useState<NivelOral[]>([]);
  const [actual, setActual] = useState(0);
  const [diapo, setDiapo] = useState(0);
  const [charla, setCharla] = useState<Record<string, Linea[]>>({});
  const [repreguntas, setRepreguntas] = useState<Record<string, number>>({});
  const [borrador, setBorrador] = useState("");
  const [parcial, setParcial] = useState("");
  const [dictando, setDictando] = useState(false);
  const [hablando, setHablando] = useState(false);
  const [pensando, setPensando] = useState(false);
  /** Entre el cierre de una pregunta y la siguiente: no se puede enviar ni saltar dos veces. */
  const [cerrando, setCerrando] = useState(false);
  const [hablante, setHablante] = useState<NivelOral>("intermedio");
  const [subtitulo, setSubtitulo] = useState("");
  const [error, setError] = useState<{ msg: string; reintento: () => void } | null>(null);
  const [evaluacion, setEvaluacion] = useState<SustentacionEvaluacion | null>(null);
  const [dichas, setDichas] = useState(0);
  const [avisoVoz, setAvisoVoz] = useState("");
  const [soporte] = useState(() => ({ lee: lecturaDisponible(), dicta: dictadoDisponible() }));

  const total = clase.material?.diapositivas.length ?? 0;
  const titulo = clase.analisis?.titulo_clase || clase.titulo;
  const curso = clase.curso?.trim() || clase.analisis?.curso || "";

  const quitarSilencio = useCallback(() => {
    if (silencio.current !== null) window.clearTimeout(silencio.current);
    silencio.current = null;
  }, []);

  /* Al abrir: sin scroll detrás, foco adentro. Al cerrar: silencio y nada a medias. */
  useEffect(() => {
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const enfocado = document.activeElement as HTMLElement | null;
    const vez = turno;
    const reloj = silencio;
    caja.current?.focus();
    return () => {
      document.body.style.overflow = antes;
      vez.current++;
      callarNatural();
      detenerDictado.current?.();
      abortar.current?.abort();
      if (reloj.current !== null) window.clearTimeout(reloj.current);
      enfocado?.focus?.();
    };
  }, []);

  const pararDictado = useCallback(() => {
    quitarSilencio();
    detenerDictado.current?.();
    detenerDictado.current = null;
  }, [quitarSilencio]);

  /** Un profesor dice algo: se muestra grande, subtítulo, boca y, al terminar, lo que siga. */
  const decir = useCallback(
    (quien: NivelOral, texto: string, despues?: () => void, enVozBaja?: boolean) => {
      const mio = ++turno.current;
      setHablante(quien);
      setSubtitulo(texto);
      pararDictado();
      if (!vozNatural && !soporte.lee) {
        if (despues) window.setTimeout(() => mio === turno.current && despues(), Math.max(1400, texto.length * 40));
        return;
      }
      boca.empezar(texto);
      setHablando(true);
      const avisos = {
        alLimite: (i: number) => {
          if (mio === turno.current) boca.limite(i);
        },
        alTerminar: () => {
          if (mio !== turno.current) return;
          boca.terminar();
          setHablando(false);
          despues?.();
        },
      };
      if (vozNatural) hablarNatural(texto, quien, { ...avisos, efecto: enVozBaja ? "baja" : undefined });
      else hablarSiguiendo(texto, avisos);
    },
    [boca, pararDictado, soporte.lee, vozNatural],
  );

  const silenciar = useCallback(() => {
    turno.current++;
    callarNatural();
    boca.terminar();
    setHablando(false);
  }, [boca]);

  /* La respuesta se envía sola tras un silencio: el temporizador llama a la versión al día de `enviar`. */
  const alEnviar = useRef<() => void>(() => {});

  const escuchar = useCallback(() => {
    if (!soporte.dicta) return;
    pararDictado();
    setAvisoVoz("");
    setParcial("");
    textoDictado.current = { final: "", parcial: "" };
    setDictando(true);
    const programar = () => {
      quitarSilencio();
      silencio.current = window.setTimeout(() => {
        const t = textoDictado.current;
        if (t.parcial) return programar(); // todavía está diciendo algo
        if (t.final.trim()) alEnviar.current();
      }, SILENCIO_MS);
    };
    detenerDictado.current = dictar({
      continuo: true,
      alParcial: (t) => {
        textoDictado.current.parcial = t;
        setParcial(t);
        if (t) programar();
      },
      alFinal: (t) => {
        if (!t) return;
        textoDictado.current.final = `${textoDictado.current.final} ${t}`.trim();
        setBorrador((b) => `${b.trim()} ${t}`.trim());
        setParcial("");
        programar();
      },
      alTerminar: () => {
        setDictando(false);
        setParcial("");
        detenerDictado.current = null;
      },
      alError: setAvisoVoz,
    });
  }, [pararDictado, quitarSilencio, soporte.dicta]);

  const preguntar = useCallback(
    (lista: PreguntaOral[], orden: NivelOral[], i: number) => {
      const q = lista[i];
      const quien = orden[i];
      setCerrando(false);
      setActual(i);
      setDiapo(q.diapositiva);
      setBorrador("");
      setParcial("");
      setCharla((c) => ({ ...c, [q.id]: [{ de: "profesor", quien, texto: q.pregunta }] }));
      const sig = lista[i + 1];
      if (vozNatural && sig) precargarNatural(sig.pregunta, orden[i + 1]);
      decir(quien, q.pregunta, escuchar);
    },
    [decir, escuchar, vozNatural],
  );

  async function pedirPreguntas() {
    if (!clase.material || !clase.analisis) return;
    setError(null);
    setEvaluacion(null);
    setFase("preparando");
    setSubtitulo("");
    setHablante(nivel);
    prepararVoces();
    const ac = new AbortController();
    abortar.current = ac;
    const orden = ordenDeTurnos(nivel, panel, 5);
    try {
      const r = await llamarAgente<Preguntas>(
        "/api/agentes/sustentacion",
        {
          accion: "preguntas",
          nivel,
          turnos: orden,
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
      const turnosReales = ordenDeTurnos(nivel, panel, r.preguntas.length);
      setDatos(r);
      setTurnos(turnosReales);
      setCharla({});
      setRepreguntas({});
      setActual(0);
      setDiapo(r.preguntas[0]?.diapositiva ?? 0);
      setFase("sala");
      if (vozNatural && r.preguntas[0]) precargarNatural(r.preguntas[0].pregunta, turnosReales[0]);
      decir(nivel, r.saludo, () => preguntar(r.preguntas, turnosReales, 0));
    } catch (e) {
      if (ac.signal.aborted) return;
      setError({ msg: e instanceof Error ? e.message : "No se pudo empezar.", reintento: () => void pedirPreguntas() });
    }
  }

  /** Cierra la pregunta `i` (lo último que dice su profesor) y cede la palabra o termina. */
  function avanzar(i: number, dice: string, conversado: Record<string, Linea[]>) {
    if (!datos) return;
    const quien = turnos[i];
    setCerrando(true);
    if (i < datos.preguntas.length - 1) {
      const sig = turnos[i + 1];
      const cede = sig !== quien ? ` Le cedo la palabra ${aDe(sig)}.` : "";
      decir(quien, `${dice}${cede}`.trim(), () => preguntar(datos.preguntas, turnos, i + 1));
    } else {
      const fin = panel ? "Con esto terminamos las preguntas. Vamos a deliberar un momento." : "Con esto terminamos. Ahora te doy tu nota.";
      decir(quien, `${dice} ${fin}`.trim(), () => void calificar(conversado));
    }
  }

  /** El estudiante terminó de responder: el profesor reacciona en vivo (repregunta o sigue). */
  async function enviar() {
    if (!datos || pensando || cerrando || fase !== "sala") return;
    const t = `${borrador} ${parcial}`.trim();
    if (!t) return;
    pararDictado();
    silenciar();
    const q = datos.preguntas[actual];
    const quien = turnos[actual];
    const i = actual;
    const lineas: Linea[] = [...(charla[q.id] ?? []), { de: "estudiante", texto: t }];
    setCharla((c) => ({ ...c, [q.id]: lineas }));
    setBorrador("");
    setParcial("");
    setPensando(true);
    setSubtitulo("");
    const ac = new AbortController();
    abortar.current = ac;
    const hechas = repreguntas[q.id] ?? 0;
    try {
      const r = await llamarAgente<SustentacionTurno>(
        "/api/agentes/sustentacion",
        {
          accion: "turno",
          nivel,
          quien,
          texto: clase.texto,
          titulo,
          pregunta: q.pregunta,
          que_espera: q.que_espera,
          intercambio: lineas.slice(-10).map(({ de, texto }) => ({ de, texto })),
          repreguntas: hechas,
        },
        () => {},
        ac.signal,
      );
      if (ac.signal.aborted) return;
      setPensando(false);
      const conversado = { ...charla, [q.id]: [...lineas, { de: "profesor" as const, quien, texto: r.dice }] };
      setCharla(conversado);
      if (r.accion === "repregunta") {
        setRepreguntas((x) => ({ ...x, [q.id]: hechas + 1 }));
        decir(quien, r.dice, escuchar);
      } else {
        avanzar(i, r.dice, conversado);
      }
    } catch {
      if (ac.signal.aborted) return;
      setPensando(false);
      // Si la reacción en vivo falla, la sustentación sigue: lo dicho igual se califica al final.
      avanzar(i, "Gracias. Sigamos.", { ...charla, [q.id]: lineas });
    }
  }

  useEffect(() => {
    alEnviar.current = () => void enviar();
  });

  function saltar() {
    if (!datos || pensando || cerrando) return;
    pararDictado();
    const q = datos.preguntas[actual];
    avanzar(actual, "Está bien, la dejamos ahí.", { ...charla, [q.id]: charla[q.id] ?? [] });
  }

  async function calificar(conversado: Record<string, Linea[]>) {
    if (!datos) return;
    silenciar();
    pararDictado();
    setError(null);
    setFase("calificando");
    setHablante(nivel);
    setSubtitulo("");
    const respuestas = Object.fromEntries(datos.preguntas.map((p) => [p.id, transcripcion(conversado[p.id] ?? [])]));
    const ac = new AbortController();
    abortar.current = ac;
    try {
      const r = await llamarAgente<SustentacionEvaluacion>(
        "/api/agentes/sustentacion",
        { accion: "evaluar", nivel, panel, texto: clase.texto, titulo, preguntas: datos.preguntas, respuestas },
        () => {},
        ac.signal,
      );
      if (ac.signal.aborted) return;
      setEvaluacion(r);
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
      if (panel && r.deliberacion?.length) {
        setFase("deliberando");
        setDichas(0);
        deliberar(r, 0);
      } else {
        mostrarVeredicto(r);
      }
    } catch (e) {
      if (ac.signal.aborted) return;
      setError({ msg: e instanceof Error ? e.message : "No se pudo calificar.", reintento: () => void calificar(conversado) });
    }
  }

  /** Los profesores comentan en voz baja, uno tras otro, antes de dar la nota. */
  function deliberar(r: SustentacionEvaluacion, i: number) {
    const lista = r.deliberacion ?? [];
    if (i >= lista.length) {
      window.setTimeout(() => mostrarVeredicto(r), 500);
      return;
    }
    setDichas(i + 1);
    decir(lista[i].quien, lista[i].dice, () => deliberar(r, i + 1), true);
  }

  function mostrarVeredicto(r: SustentacionEvaluacion) {
    setFase("veredicto");
    decir(nivel, r.cierre);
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
    setPensando(false);
    setCerrando(false);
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

  const espera = fase === "preparando" || fase === "calificando" || pensando;
  const estadoAvatar = espera ? "pensando" : hablando ? "hablando" : "escuchando";
  const pregunta = datos?.preguntas[actual];
  const nombreTema = (id: string) => clase.analisis?.temas.find((t) => t.id === id)?.nombre ?? "";
  const colegas = panel ? NIVELES.filter((n) => n !== hablante) : [];

  let izquierda: ReactNode;
  let derechaAbajo: ReactNode = null;

  if (fase === "veredicto" && evaluacion && datos) {
    izquierda = <Veredicto nivel={nivel} evaluacion={evaluacion} datos={datos} nombreTema={nombreTema} conversado={charla} />;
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
    if (fase === "deliberando" && evaluacion) {
      derechaAbajo = (
        <Tarjeta className="p-4 sm:p-5">
          <Rotulo color="var(--color-pizarra-oscuro)">Deliberación en voz baja</Rotulo>
          <ul className="mt-3 space-y-2.5">
            {(evaluacion.deliberacion ?? []).slice(0, dichas).map((f, i) => (
              <li key={i} className="flex items-start gap-2.5 text-[14px] leading-[1.5] text-tinta-2">
                <Image src={EXAMINADORES[f.quien].cara} alt="" width={28} height={28} className="size-7 shrink-0 rounded-full bg-pizarra-suave object-cover" />
                <span>
                  <span className="font-semibold text-tinta">{breve(f.quien)}: </span>
                  {f.dice}
                </span>
              </li>
            ))}
          </ul>
          <Boton variante="suave" className="mt-4" onClick={() => {
            silenciar();
            mostrarVeredicto(evaluacion);
          }}>
            Ver mi resultado <Icono nombre="flecha" tamano={16} />
          </Boton>
        </Tarjeta>
      );
    } else if (fase === "sala" && pregunta && datos) {
      const lineas = charla[pregunta.id] ?? [];
      const quien = turnos[actual] ?? nivel;
      const hechas = repreguntas[pregunta.id] ?? 0;
      const puedeEnviar = !!`${borrador} ${parcial}`.trim() && !pensando && !cerrando;
      derechaAbajo = (
        <Tarjeta className="p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <Rotulo color="var(--color-pizarra-oscuro)">
              Pregunta {actual + 1} de {datos.preguntas.length}
            </Rotulo>
            {hechas > 0 && (
              <Chip fondo="var(--color-mostaza-suave)" color="var(--color-mostaza-oscuro)">
                Repregunta
              </Chip>
            )}
            {nombreTema(pregunta.tema_id) && <Chip className="max-w-full truncate">{nombreTema(pregunta.tema_id)}</Chip>}
          </div>
          <ol className="mt-3 space-y-2.5" aria-label="La conversación de esta pregunta">
            {lineas.map((l, i) =>
              l.de === "profesor" ? (
                <li key={i} className="flex items-start gap-2.5">
                  <Image src={EXAMINADORES[l.quien ?? quien].cara} alt="" width={28} height={28} className="mt-0.5 size-7 shrink-0 rounded-full bg-pizarra-suave object-cover" />
                  <p className={cx("text-[15px] leading-[1.45]", i === lineas.length - 1 ? "font-semibold text-tinta" : "text-tinta-2")}>
                    <span className="sr-only">{breve(l.quien ?? quien)}: </span>
                    {l.texto}
                  </p>
                </li>
              ) : (
                <li key={i} className="ml-9 rounded-[12px] bg-pizarra-suave px-3 py-2 text-[14px] leading-[1.45] text-pizarra-oscuro">
                  <span className="sr-only">Tú: </span>
                  {l.texto}
                </li>
              ),
            )}
          </ol>
          {pensando ? (
            <p className="mt-4 flex items-center gap-2 text-[14px] leading-5 text-tinta-2" aria-live="polite">
              <Image src={EXAMINADORES[quien].cara} alt="" width={20} height={20} className="size-5 rounded-full object-cover" />
              {mayuscula(elDe(quien))} está pensando qué responderte…
            </p>
          ) : (
            <>
              <label htmlFor={`${idTitulo}-r`} className="mt-4 block text-[13px] font-semibold text-tinta-2">
                Tu respuesta{soporte.dicta ? " (puedes corregir lo dictado)" : ""}
              </label>
              <textarea
                id={`${idTitulo}-r`}
                rows={3}
                value={borrador}
                onChange={(e) => {
                  quitarSilencio();
                  setBorrador(e.target.value);
                }}
                placeholder={soporte.dicta ? "Habla cuando el profesor termine: el micrófono se abre solo…" : "Escribe tu respuesta con tus palabras…"}
                className="mt-1.5 w-full resize-y rounded-[12px] border border-linea-2 bg-papel/60 px-3.5 py-3 text-[15px] leading-[1.5] text-tinta outline-none placeholder:text-gris focus:border-pizarra focus:bg-hoja"
              />
              {dictando && (
                <p className="mt-2 flex items-start gap-2 text-[14px] leading-5 text-tinta-2" aria-live="polite">
                  <span aria-hidden className="mt-1.5 block size-2 shrink-0 rounded-full bg-coral" />
                  <span>
                    <span className="font-semibold text-tinta">Escuchando</span>
                    {parcial ? ` · ${parcial}` : " · al hacer una pausa, tu respuesta se envía sola"}
                  </span>
                </p>
              )}
            </>
          )}
          {avisoVoz && <Aviso tipo="error" className="mt-3">{avisoVoz}</Aviso>}
          {!soporte.dicta && (
            <p className="mt-2 text-[13px] leading-5 text-gris">
              Este navegador no permite dictar: escribe tu respuesta. Para responder hablando, abre Repazo en Chrome o Edge.
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {soporte.dicta && !dictando && (
              <Boton variante="secundario" disabled={pensando || cerrando} onClick={() => {
                silenciar();
                escuchar();
              }}>
                <Icono nombre="microfono" tamano={18} /> Responder hablando
              </Boton>
            )}
            <Boton variante="principal" disabled={!puedeEnviar} onClick={() => void enviar()}>
              {dictando ? "Listo, enviar" : "Enviar respuesta"} <Icono nombre="flecha" tamano={16} />
            </Boton>
            {!dictando && !pensando && (
              <Boton variante="fantasma" onClick={() => (hablando ? silenciar() : decir(quien, lineas.at(-1)?.texto ?? pregunta.pregunta, escuchar))}>
                <Icono nombre={hablando ? "pausa" : "reproducir"} tamano={16} />
                {hablando ? "Callar" : "Repetir"}
              </Boton>
            )}
            <Boton variante="suave" disabled={pensando || cerrando} onClick={saltar} className="ml-auto">
              {actual === datos.preguntas.length - 1 ? "Terminar" : "Saltar"} <Icono nombre="flecha" tamano={16} />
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
              {NOMBRE_NIVEL[nivel]} · {panel ? "tres profesores" : breve(nivel)}
            </Chip>
          )}
          <Boton variante="fantasma" tamano="sm" onClick={salir}>
            <Icono nombre="x" tamano={16} /> Salir
          </Boton>
        </div>
      </header>

      {fase === "nivel" ? (
        <ElegirNivel
          nivel={nivel}
          onNivel={setNivel}
          panel={panel}
          onPanel={setPanel}
          vozNatural={vozNatural}
          onVozNatural={setVozNatural}
          onEmpezar={() => {
            if (vozNatural) desbloquearVoz(); // Safari: el audio se habilita con este clic
            void pedirPreguntas();
          }}
          dicta={soporte.dicta}
          lee={soporte.lee}
        />
      ) : (
        <div className="mx-auto grid max-w-[1320px] gap-5 px-4 py-5 sm:px-6 sm:py-7 lg:grid-cols-[minmax(0,1fr)_minmax(360px,440px)] lg:gap-7">
          {/* En el celular: primero la llamada, luego la diapositiva y al final la respuesta. */}
          <div className="order-2 min-w-0 lg:order-none">{izquierda}</div>
          <div className="contents min-w-0 lg:block lg:space-y-4">
            <Llamada
              quien={hablante}
              nivel={nivel}
              colegas={colegas}
              hablando={hablando}
              boca={boca.forma}
              estado={estadoAvatar}
              enVozBaja={fase === "deliberando"}
              subtitulo={
                fase === "preparando"
                  ? panel
                    ? "Los profesores están preparando tus preguntas…"
                    : `${mayuscula(elDe(nivel))} está preparando tus preguntas…`
                  : fase === "calificando"
                    ? panel
                      ? "Los profesores se reúnen para deliberar…"
                      : `${mayuscula(elDe(nivel))} está calificando tu sustentación…`
                    : pensando
                      ? `${mayuscula(elDe(hablante))} está pensando…`
                      : subtitulo
              }
              pensando={espera}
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

function Interruptor({
  activo,
  onCambio,
  titulo,
  detalle,
}: {
  activo: boolean;
  onCambio: (v: boolean) => void;
  titulo: string;
  detalle: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      onClick={() => onCambio(!activo)}
      className="flex items-start gap-3 rounded-[14px] bg-hoja p-3.5 text-left shadow-suave outline-none focus-visible:ring-2 focus-visible:ring-pizarra"
    >
      <span
        aria-hidden
        className={cx(
          "relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors duration-200",
          activo ? "bg-tinta" : "bg-linea-2",
        )}
      >
        <span
          className={cx(
            "absolute top-1 left-1 size-4 rounded-full bg-hoja transition-transform duration-200 ease-salida",
            activo && "translate-x-4",
          )}
        />
      </span>
      <span className="min-w-0">
        <span className="block text-[15px] leading-5 font-semibold text-tinta">{titulo}</span>
        <span className="mt-0.5 block text-[14px] leading-5 text-gris">{detalle}</span>
      </span>
    </button>
  );
}

function ElegirNivel({
  nivel,
  onNivel,
  panel,
  onPanel,
  vozNatural,
  onVozNatural,
  onEmpezar,
  dicta,
  lee,
}: {
  nivel: NivelOral;
  onNivel: (n: NivelOral) => void;
  panel: boolean;
  onPanel: (v: boolean) => void;
  vozNatural: boolean;
  onVozNatural: (v: boolean) => void;
  onEmpezar: () => void;
  dicta: boolean;
  lee: boolean;
}) {
  return (
    <div className="mx-auto max-w-[1080px] px-4 py-8 sm:px-6 sm:py-12">
      <h3 className="titulo text-[30px] leading-[1.1] text-tinta sm:text-[40px]">¿Con qué nivel practicas?</h3>
      <p className="mt-3 max-w-[62ch] text-[16px] leading-6 text-tinta-2">
        Expón tus diapositivas y conversa con tus profesores: te escuchan, reaccionan a lo que dices y repreguntan si algo
        quedó flojo. El nivel decide qué tan difíciles son las preguntas y quién preside.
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
      <div className="mt-5 grid gap-3 md:grid-cols-2">
        <Interruptor
          activo={panel}
          onCambio={onPanel}
          titulo="Tres profesores por turnos"
          detalle={`Preside ${elDe(nivel)}; los otros dos también preguntan y al final deliberan en voz baja.`}
        />
        <Interruptor
          activo={vozNatural}
          onCambio={onVozNatural}
          titulo="Voz natural"
          detalle="Cada profesor con su propia voz. Si no carga, se usa la voz del navegador."
        />
      </div>
      <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
        <Boton variante="acento" tamano="lg" onClick={onEmpezar}>
          Empezar sustentación <Icono nombre="flecha" />
        </Boton>
        <p className="text-[14px] leading-5 text-gris">
          5 preguntas con repreguntas · unos 10 minutos{dicta ? " · el micrófono se abre solo cuando te preguntan" : ""}
        </p>
      </div>
      {(!dicta || (!lee && !vozNatural)) && (
        <Aviso className="mt-5 max-w-[62ch]">
          {!dicta
            ? "Este navegador no permite dictar: podrás escribir tus respuestas. Para responder hablando, abre Repazo en Chrome o Edge."
            : "Este navegador no puede leer en voz alta: activa la voz natural o verás las preguntas escritas."}
        </Aviso>
      )}
    </div>
  );
}

function Llamada({
  quien,
  nivel,
  colegas,
  hablando,
  boca,
  estado,
  enVozBaja,
  subtitulo,
  pensando,
}: {
  quien: NivelOral;
  nivel: NivelOral;
  colegas: NivelOral[];
  hablando: boolean;
  boca: () => number;
  estado: "hablando" | "escuchando" | "pensando";
  enVozBaja: boolean;
  subtitulo: string;
  pensando: boolean;
}) {
  return (
    <div className="order-1 min-w-0 lg:order-none">
      <div className="relative aspect-video overflow-hidden rounded-[18px] bg-pizarra-oscuro shadow-elevada">
        <Examinador3D key={quien} nivel={quien} hablando={hablando} boca={boca} estado={estado} />
        <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-tinta/70 px-2.5 py-1 text-[12px] font-semibold text-hoja backdrop-blur-sm">
          <span aria-hidden className="block size-1.5 rounded-full bg-coral" /> {enVozBaja ? "Deliberación" : "Sustentación"}
        </span>
        {colegas.length > 0 && (
          <div className="absolute top-3 right-3 flex gap-1.5" aria-label="También en la sala">
            {colegas.map((c) => (
              <span key={c} className="relative" title={completo(c)}>
                <Image
                  src={EXAMINADORES[c].cara}
                  alt={completo(c)}
                  width={44}
                  height={44}
                  className="size-10 rounded-full border-2 border-hoja/80 bg-pizarra-suave object-cover sm:size-11"
                />
              </span>
            ))}
          </div>
        )}
        <span className="absolute bottom-3 left-3 max-w-[85%] truncate rounded-[10px] bg-tinta/70 px-3 py-1.5 text-[13px] leading-4 text-hoja backdrop-blur-sm">
          <span className="font-semibold">{completo(quien)}</span>
          <span className="text-sobre-tinta-2"> · {quien === nivel ? "Preside" : NOMBRE_NIVEL[nivel]}</span>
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
            {!pensando && (
              <span className="block text-[12px] font-semibold text-sobre-tinta-2">
                {breve(quien)} {enVozBaja ? "dice en voz baja:" : "dice:"}
              </span>
            )}
            {subtitulo}
          </>
        ) : (
          <span className="text-sobre-tinta-2">{breve(quien)} te escucha.</span>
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
  conversado,
  nombreTema,
}: {
  nivel: NivelOral;
  evaluacion: SustentacionEvaluacion;
  datos: Preguntas;
  conversado: Record<string, Linea[]>;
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
                {(conversado[p.id] ?? [])
                  .filter((l) => l.de === "estudiante")
                  .map((l, k) => (
                    <p key={k} className="mt-1.5 text-[14px] leading-[1.5] text-gris">
                      {k === 0 ? "Respondiste" : "Y luego"}: «{l.texto}»
                    </p>
                  ))}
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
