import Image from "next/image";
import Link from "next/link";
import { Icono, cx } from "@/components/ui";
import { CONTENEDOR, Pildora, SERIFA } from "./piezas";

/* Preguntas frecuentes, cierre con la invitación y pie con la marca en grande. */

const NBSP = " ";

const PREGUNTAS = [
  {
    pregunta: "¿Qué es Repazo?",
    respuesta:
      "Una app de estudio donde siete agentes de IA convierten tu clase en apuntes por tema, un simulacro como el del examen, un plan de repaso con tus temas flojos y una reevaluación para medir si mejoraste.",
  },
  {
    pregunta: "¿Qué puedo subir?",
    respuesta: `La grabación de tu clase (audio o video), los PDF, PowerPoint, Word o fotos de la pizarra, o el texto si ya lo tienes. Puedes juntar hasta 10${NBSP}archivos: audio o video de hasta 800${NBSP}MB, PDF de hasta 24${NBSP}MB e imágenes de hasta 10${NBSP}MB.`,
  },
  {
    pregunta: "¿Necesito crear una cuenta?",
    respuesta:
      "No. Tus clases se guardan solo en tu navegador. Si borras los datos del navegador o entras desde otro, no las vas a ver.",
  },
  {
    pregunta: "¿Qué pasa con mis archivos?",
    respuesta:
      "Se usan para leer tu clase y se borran apenas se leen. Lo que queda (el texto, tus apuntes y tus notas) se guarda en tu navegador.",
  },
  {
    pregunta: "¿Cómo decide qué repasar?",
    respuesta:
      "El Corrector mide cuánto dominas cada tema en tu simulacro. Con eso, el plan se arma solo con tus temas flojos y te dice por qué.",
  },
];

export function Preguntas() {
  return (
    <section id="preguntas" aria-label="Preguntas frecuentes" className="scroll-mt-20 bg-white px-5 py-20 sm:px-8 md:py-28">
      <div className="mx-auto max-w-[620px]">
        <h2 className={cx(SERIFA, "text-center text-[34px] sm:text-[42px]")}>Preguntas frecuentes</h2>
        <div className="mt-10">
          {PREGUNTAS.map((p) => (
            <details key={p.pregunta} name="preguntas" className="group border-t border-[rgb(30_26_22/0.14)] last:border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 select-none [&::-webkit-details-marker]:hidden">
                <span className={cx(SERIFA, "text-[17px]")}>{p.pregunta}</span>
                <Icono nombre="abajo" tamano={16} className="shrink-0 text-tinta-2 transition-transform duration-300 group-open:rotate-180" />
              </summary>
              <p className="pr-8 pb-5 text-[15px] leading-[1.6] text-tinta-2">{p.respuesta}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Cierre() {
  return (
    <section aria-label="Empieza" className="relative overflow-hidden">
      {/* Fondo: bloque mostaza con números de clase a la izquierda y foto a la derecha */}
      <div aria-hidden className="absolute inset-0 grid grid-cols-[minmax(0,0.42fr)_minmax(0,0.58fr)]">
        <div className="relative overflow-hidden bg-mostaza">
          <ul className="absolute top-8 left-6 hidden space-y-2 sm:block text-[13px] tabular-nums text-tinta/60 sm:left-10 sm:text-[14px]">
            {["vie 11 · repaso", "sáb 12 · repaso", "dom 13 · repaso", "mar 15 · reevaluación", "jue 17 · examen"].map((d) => (
              <li key={d}>{d}</li>
            ))}
          </ul>
          <p className="absolute -bottom-10 -left-6 font-lectura text-[260px] leading-none text-tinta/10">17</p>
        </div>
        <div className="relative">
          <Image src="/video/repaso-sonrie.webp" alt="" fill sizes="60vw" className="object-cover object-[62%_35%]" />
        </div>
      </div>

      <div className={cx(CONTENEDOR, "relative py-20 md:py-28")}>
        <div className="mx-auto max-w-[580px] rounded-[16px] bg-[#faf8f3] px-7 pt-5 pb-9 shadow-alta sm:px-10 sm:pb-11">
          <div className="flex gap-[7px]">
            {["#ee6a5f", "#f5bd4f", "#61c454"].map((c) => (
              <span key={c} className="size-[10px] rounded-full" style={{ background: c }} />
            ))}
          </div>
          <h2 className={cx(SERIFA, "mt-8 text-[42px] leading-[1.02] sm:text-[56px]")}>Tu próximo examen, con repaso incluido</h2>
          <p className="mt-5 text-[16px] leading-[1.55] text-tinta-2">
            Sube tu clase y deja que el equipo arme tus apuntes, tu simulacro y tu plan hasta el día del examen.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Pildora href="/app" tono="petroleo" flecha>
              Empezar mi repaso
            </Pildora>
            <Pildora href="#como-funciona" tono="borde">
              Ver cómo funciona
            </Pildora>
          </div>
        </div>
      </div>
    </section>
  );
}

const COLUMNAS = [
  {
    titulo: "Repazo",
    enlaces: [
      { t: "Cómo funciona", h: "#como-funciona" },
      { t: "Los pasos", h: "#ciclo" },
      { t: "El equipo", h: "#equipo" },
      { t: "Funciones", h: "#funciones" },
    ],
  },
  {
    titulo: "Estudiar",
    enlaces: [
      { t: "Nueva clase", h: "/app#nueva" },
      { t: "Tus clases", h: "/app#tus-clases" },
    ],
  },
  {
    titulo: "Ayuda",
    enlaces: [{ t: "Preguntas frecuentes", h: "#preguntas" }],
  },
];

export function Pie() {
  return (
    <footer className="overflow-hidden bg-white pt-16">
      <div className={CONTENEDOR}>
        <div className="grid grid-cols-3 gap-x-6 gap-y-10 sm:grid-cols-[minmax(0,1fr)_auto_auto_auto] sm:gap-16">
          <p className="col-span-3 max-w-[300px] sm:col-span-1 text-[14px] leading-[1.55] text-tinta-2">
            De tu clase a tu examen. Tus clases se guardan en tu navegador y los archivos se borran apenas se leen.
          </p>
          {COLUMNAS.map((c) => (
            <div key={c.titulo}>
              <p className={cx(SERIFA, "text-[17px]")}>{c.titulo}</p>
              <ul className="mt-3 space-y-1.5">
                {c.enlaces.map((e) => (
                  <li key={e.t}>
                    {e.h.startsWith("#") ? (
                      <a href={e.h} className="text-[13px] text-tinta-2 hover:text-tinta">
                        {e.t}
                      </a>
                    ) : (
                      <Link href={e.h} className="text-[13px] text-tinta-2 hover:text-tinta">
                        {e.t}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mt-14 flex items-center justify-between text-[12px] text-gris">
          <span>Hecho para la Deskathon 2026</span>
          <span>© 2026 Repazo</span>
        </div>
        {/* La marca en grande, cortada por el borde de abajo */}
        <div aria-hidden className="mt-8 -mb-[3.5vw] flex items-center gap-[2vw] select-none">
          <svg viewBox="0 0 32 32" className="h-[13vw] max-h-[190px] w-auto shrink-0">
            <rect width="32" height="32" rx="9" fill="#1E1A16" />
            <path d="M23.8 11.5A9 9 0 1 0 25 17" stroke="#E5A436" strokeWidth="2.6" fill="none" strokeLinecap="round" />
            <path d="M24.7 6.6l-.9 5.2-5.1-1.1" stroke="#E5A436" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M11.9 16.3l2.9 2.9 5.1-5.5" stroke="#FFFDF9" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="titulo text-[17vw] leading-[0.9] font-extrabold tracking-[-0.05em] text-tinta xl:text-[230px]">repazo</span>
        </div>
      </div>
    </footer>
  );
}
