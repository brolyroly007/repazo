import Image from "next/image";
import type { ReactNode } from "react";
import { Aparecer } from "@/components/movimiento";
import { Icono, cx } from "@/components/ui";
import { PRUEBA } from "@/components/inicio/portada/datos";
import { Antetitulo, CONTENEDOR, FilaTitulo, Pildora, SERIFA, Ventana } from "./piezas";

/*
 * «Funciona como estudias tú»: filas de título + texto y, debajo, un panel ancho con una
 * escena del producto. Cada fila aparece UNA vez al verse.
 */

const { temasFlojos } = PRUEBA.confirmado;
const { temas, examen, sesiones } = PRUEBA.porConfirmar;

function Panel({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx("relative mt-8 h-[340px] overflow-hidden rounded-[6px] sm:h-[420px] lg:h-[460px]", className)}>{children}</div>;
}

/** Retrato del agente que hace esa parte, como una foto pegada en el panel. */
function Agente({ id, nombre, className }: { id: string; nombre: string; className?: string }) {
  return (
    <figure className={cx("absolute overflow-hidden rounded-[14px] border-[3px] border-white shadow-alta", className)}>
      <div className="relative aspect-square w-full">
        <Image src={`/agentes/${id}.webp`} alt="" fill sizes="180px" className="object-cover" />
      </div>
      <figcaption className="bg-white px-2.5 py-1.5 text-[12px] font-semibold text-tinta">{nombre}</figcaption>
    </figure>
  );
}

function Foto({ src, posicion }: { src: string; posicion: string }) {
  return <Image src={src} alt="" fill sizes="(min-width: 1280px) 1200px, 100vw" className="object-cover" style={{ objectPosition: posicion }} />;
}

/* 1 · Grabar la clase */
function PanelGrabar() {
  return (
    <Panel>
      <div className="absolute inset-y-0 left-0 w-full sm:w-[66%]">
        <Foto src="/video/aula.webp" posicion="50% 40%" />
      </div>
      <div className="absolute inset-y-0 right-0 hidden w-[34%] bg-coral sm:block" />
      <Agente id="transcriptor" nombre="Transcriptor" className="top-[12%] right-[9%] hidden w-[150px] rotate-[2deg] sm:block lg:w-[170px]" />
      <Ventana className="absolute top-[10%] left-[5%] w-[min(380px,80%)]">
        <div className="px-5 pb-6">
          <p className={cx(SERIFA, "text-[22px]")}>Clase virtual</p>
          <p className="mt-1 text-[12.5px] text-gris">Se graba el audio de la pestaña de tu clase</p>
          <div className="mt-5 flex h-12 items-center gap-[3px]" aria-hidden>
            {[10, 22, 14, 30, 18, 36, 24, 12, 28, 40, 20, 16, 32, 22, 12, 26, 34, 18, 10, 24, 30, 14, 20, 12].map((h, i) => (
              <span key={i} className="w-[4px] rounded-full bg-coral" style={{ height: h }} />
            ))}
          </div>
        </div>
      </Ventana>
      <div className="absolute right-[8%] bottom-[12%] hidden items-center gap-3 rounded-full bg-tinta px-5 py-3 text-hoja shadow-alta sm:flex">
        <span className="size-2.5 rounded-full bg-coral" />
        <span className="text-[15px] font-medium">Grabando</span>
        <span className="text-[14px] text-sobre-tinta-2 tabular-nums">12:41</span>
      </div>
    </Panel>
  );
}

/* 2 · Subir archivos: tres mosaicos blancos, como íconos de apps */
function PanelArchivos() {
  const archivos = [
    { ext: "PDF", color: "#C2452E", fondo: "#FDE3DC" },
    { ext: "PPTX", color: "#8A5A00", fondo: "#FBEED2" },
    { ext: "DOCX", color: "#1F5A8C", fondo: "#DCEAFA" },
  ];
  return (
    <Panel className="bg-cielo-suave">
      <Agente id="lector" nombre="Lector" className="top-[10%] left-[6%] hidden w-[150px] -rotate-[2deg] sm:block lg:w-[170px]" />
      <div className="absolute inset-0 flex items-center justify-center gap-4 sm:gap-7">
        {archivos.map((a) => (
          <div key={a.ext} className="grid size-[96px] place-items-center rounded-[22px] bg-white shadow-flotante sm:size-[128px]">
            <svg viewBox="0 0 48 58" className="h-[56px] w-[46px] sm:h-[70px] sm:w-[58px]" aria-hidden>
              <path d="M6 2h26l14 14v38a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3Z" fill={a.fondo} />
              <path d="M32 2v11a3 3 0 0 0 3 3h11" fill="none" stroke={a.color} strokeOpacity="0.35" strokeWidth="2" />
              <text x="24.5" y="44" textAnchor="middle" fontSize="11" fontWeight="800" fill={a.color} fontFamily="var(--fuente-texto)">
                {a.ext}
              </text>
            </svg>
          </div>
        ))}
      </div>
      <p className="absolute inset-x-0 bottom-[10%] text-center text-[13px] text-cielo-oscuro">+ fotos de la pizarra y texto</p>
    </Panel>
  );
}

/* 3 · Sin cuenta: la lista de clases guardada en el navegador */
function PanelSinCuenta() {
  return (
    <Panel>
      <Foto src="/video/repaso-subraya.webp" posicion="50% 45%" />
      <Ventana
        className="absolute top-[9%] left-[6%] w-[min(560px,88%)]"
        derecha={
          <span className="inline-flex h-7 items-center gap-1.5 rounded-full bg-tinta px-3 text-[12px] text-hoja">
            <Icono nombre="candado" tamano={12} /> Solo en este navegador
          </span>
        }
      >
        <div className="px-6 pb-6">
          <p className={cx(SERIFA, "text-[26px]")}>Tus clases</p>
          <ul className="mt-4 divide-y divide-[rgb(30_26_22/0.07)]">
            <li className="flex items-center justify-between gap-3 py-3">
              <span>
                <span className="block text-[14px] font-medium text-tinta">Microeconomía · Clase 4</span>
                <span className="text-[12px] text-gris">Examen {examen.largo}</span>
              </span>
              <span className="shrink-0 rounded-full bg-salvia-suave px-2.5 py-1 text-[11.5px] font-semibold text-salvia-oscuro">
                {PRUEBA.confirmado.estadoFinal}
              </span>
            </li>
            <li className="flex items-center justify-between gap-3 py-3">
              <span>
                <span className="block text-[14px] font-medium text-tinta">Tu próxima clase</span>
                <span className="text-[12px] text-gris">Graba, sube o pega el texto</span>
              </span>
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-papel-2 text-tinta-2">
                <Icono nombre="mas" tamano={14} />
              </span>
            </li>
          </ul>
        </div>
      </Ventana>
    </Panel>
  );
}

/* 4 · Llévalo contigo: descargas a la izquierda, aviso del calendario a la derecha */
function PanelLlevar() {
  return (
    <div className="mt-8 grid gap-3 sm:grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)]">
      <Panel className="mt-0 bg-mostaza-suave">
        <Agente id="redactor" nombre="Redactor" className="right-[9%] bottom-[7%] hidden w-[110px] rotate-[3deg] sm:block lg:w-[124px]" />
        <div className="absolute inset-x-[10%] top-[10%] space-y-3">
          {[
            { t: "Apuntes en Word", e: ".docx", c: "#1F5A8C" },
            { t: "Diapositivas", e: ".pptx", c: "#8A5A00" },
            { t: "Plan de estudio", e: ".ics", c: "#93325A" },
          ].map((d) => (
            <div key={d.t} className="flex items-center gap-3 rounded-[12px] bg-white px-4 py-3 shadow-suave">
              <span className="w-12 text-[11px] font-bold" style={{ color: d.c }}>
                {d.e}
              </span>
              <span className="flex-1 text-[14px] text-tinta">{d.t}</span>
              <Icono nombre="descargar" tamano={16} className="text-tinta-2" />
            </div>
          ))}
        </div>
      </Panel>
      <Panel className="mt-0 bg-[linear-gradient(135deg,#0f4541_0%,#17635d_38%,#4fa67a_70%,#e5a436_100%)]">
        <div className="absolute inset-x-0 top-0 flex h-10 items-center justify-end gap-4 bg-tinta/60 px-5 text-[13px] text-hoja backdrop-blur-sm">
          <Icono nombre="calendario" tamano={14} />
          <span>vie 11 · 6:55 p. m.</span>
        </div>
        <div className="absolute top-[24%] left-1/2 flex w-[min(440px,88%)] -translate-x-1/2 items-center gap-4 rounded-[18px] bg-white p-4 shadow-alta">
          <span className="h-11 w-1 rounded-full bg-rosa" />
          <span className="flex-1">
            <span className="block text-[15px] font-medium text-tinta">Repaso · {sesiones[0]}</span>
            <span className="text-[13px] text-gris">7:00 – 7:30 p. m.</span>
          </span>
          <span className="hidden rounded-[10px] bg-papel-2 px-3 py-2 text-[13px] font-medium text-tinta sm:block">Abrir</span>
        </div>
      </Panel>
    </div>
  );
}

/* 5 · Reevaluación: antes y después de los temas flojos */
function PanelReevaluar() {
  const flojos = temas.filter((t) => t.simulacro === 0);
  return (
    <Panel className="bg-salvia-suave">
      <Agente id="corrector" nombre="Corrector" className="right-[6%] bottom-[10%] hidden w-[150px] rotate-[2deg] md:block lg:w-[170px]" />
      <div className="absolute inset-x-[6%] top-[14%] mx-auto max-w-[620px] rounded-[16px] bg-white p-6 shadow-alta sm:p-8">
        <p className={cx(SERIFA, "text-[22px] sm:text-[26px]")}>Reevaluación</p>
        <p className="mt-1 text-[13px] text-gris">Preguntas nuevas solo de tus {temasFlojos} temas flojos</p>
        <ul className="mt-6 space-y-5">
          {flojos.map((t) => (
            <li key={t.corto}>
              <p className="flex justify-between text-[13.5px] text-tinta">
                <span>{t.nombre}</span>
                <span className="font-semibold text-salvia-oscuro">0 % → 100 %</span>
              </p>
              <span className="mt-2 block h-2 rounded-full bg-papel-2">
                <span className="barra-llena block h-full rounded-full bg-salvia" style={{ width: "100%" }} />
              </span>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  );
}

/* 6 · Sustentación: tres profesores que escuchan y repreguntan */
function PanelSustentar() {
  return (
    <Panel className="bg-pizarra-suave">
      <div className="absolute inset-x-[5%] top-[8%] mx-auto grid max-w-[880px] gap-4 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] md:items-start">
        <div className="relative aspect-video overflow-hidden rounded-[16px] bg-pizarra-oscuro shadow-alta">
          <Image src="/examinador/andres-salazar-960.webp" alt="" fill sizes="(min-width: 768px) 480px, 90vw" className="object-cover" />
          <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-tinta/70 px-2.5 py-1 text-[12px] font-semibold text-white">
            <span aria-hidden className="block size-1.5 rounded-full bg-coral" /> Sustentación
          </span>
          <span className="absolute top-3 right-3 flex gap-1.5">
            {["lucia-paredes", "ricardo-torres"].map((c) => (
              <Image key={c} src={`/examinador/${c}-cara-96.webp`} alt="" width={40} height={40} className="size-10 rounded-full border-2 border-white/80 object-cover" />
            ))}
          </span>
          <span className="absolute bottom-3 left-3 rounded-[10px] bg-tinta/70 px-3 py-1.5 text-[13px] font-semibold text-white">
            Prof. Andrés Salazar <span className="font-normal opacity-75">· Preside</span>
          </span>
        </div>
        <div className="hidden space-y-2.5 rounded-[16px] bg-white p-5 shadow-alta sm:block">
          <p className="text-[13px] font-semibold text-pizarra-oscuro uppercase">Pregunta 2 de 5</p>
          <p className="text-[14.5px] leading-[1.45] text-tinta-2">Si sube el precio del té, ¿qué le pasa a la demanda de café?</p>
          <p className="ml-6 flex items-start gap-2 rounded-[12px] bg-pizarra-suave px-3 py-2 text-[14px] leading-[1.45] text-pizarra-oscuro">
            <Icono nombre="microfono" tamano={14} className="mt-[3px] shrink-0" /> Sube, porque la gente se pasa al café.
          </p>
          <p className="text-[14.5px] leading-[1.45] font-semibold text-tinta">
            Bien. ¿Y cómo se llama esa relación entre el té y el café?
          </p>
          <span className="inline-block rounded-full bg-mostaza-suave px-2.5 py-0.5 text-[12px] font-semibold text-mostaza-oscuro">
            Repregunta
          </span>
        </div>
      </div>
    </Panel>
  );
}

const FILAS = [
  {
    titulo: "Graba la clase mientras la ves",
    texto: "Virtual o en el salón: Repazo graba el audio de la pestaña de tu clase o del micrófono. También puedes subir la grabación.",
    panel: <PanelGrabar />,
  },
  {
    titulo: "Sube lo que te dejaron",
    texto: "PDF, PowerPoint, Word, fotos de la pizarra o texto. Hasta 10 archivos por clase, y se borran apenas se leen.",
    panel: <PanelArchivos />,
  },
  {
    titulo: "Sin cuenta, en tu navegador",
    texto: "No te pedimos registrarte. Tus clases, apuntes y notas se guardan solo en el navegador donde las creaste.",
    panel: <PanelSinCuenta />,
  },
  {
    titulo: "Llévalo contigo",
    texto: "Descarga tus apuntes en Word y las diapositivas en PowerPoint, y lleva tu plan de estudio a tu calendario.",
    panel: <PanelLlevar />,
  },
  {
    titulo: "Sustenta ante tres profesores",
    texto: "Expón tus diapositivas y conversa en voz alta: te escuchan, repreguntan si algo quedó flojo y, al final, deliberan y te ponen nota.",
    panel: <PanelSustentar />,
  },
  {
    titulo: "Mide si de verdad mejoraste",
    texto: "La reevaluación usa preguntas nuevas solo de tus temas flojos y te compara, tema por tema, con tu simulacro.",
    panel: <PanelReevaluar />,
  },
];

export function Funciones() {
  return (
    <section id="funciones" aria-label="Funciones" className="bg-white py-20 md:py-32">
      <div className={CONTENEDOR}>
        <Antetitulo>Funciones</Antetitulo>
        <h2 className={cx(SERIFA, "mt-2 max-w-[760px] text-[44px] leading-[1.02] sm:text-[64px] lg:text-[76px]")}>
          Funciona como estudias tú
        </h2>
        <div className="mt-7">
          <Pildora href="/app" flecha>
            Empezar mi repaso
          </Pildora>
        </div>

        <div className="mt-20 space-y-20 md:space-y-28">
          {FILAS.map((f) => (
            <Aparecer key={f.titulo}>
              <FilaTitulo titulo={f.titulo}>{f.texto}</FilaTitulo>
              {f.panel}
            </Aparecer>
          ))}
        </div>
      </div>
    </section>
  );
}

