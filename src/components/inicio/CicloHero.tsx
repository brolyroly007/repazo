import type { AgenteId } from "@/lib/tipos";
import { AGENTES, Avatar } from "../agentes";

const ETAPAS: { titulo: string; detalle: string; agentes: AgenteId[] }[] = [
  { titulo: "Escucha y lee", detalle: "tu grabación, PDF o fotos", agentes: ["transcriptor", "lector"] },
  { titulo: "Arma tu material", detalle: "resumen, apuntes y diapositivas", agentes: ["redactor"] },
  { titulo: "Te toma un simulacro", detalle: "con tiempo, como el examen", agentes: ["examinador"] },
  { titulo: "Encuentra tus fallas", detalle: "nota y dominio por tema", agentes: ["corrector"] },
  { titulo: "Agenda tu repaso", detalle: "solo lo flojo, en tu calendario", agentes: ["planificador"] },
  { titulo: "Te vuelve a evaluar", detalle: "y ajusta el plan si hace falta", agentes: ["examinador", "corrector"] },
];

const RADIO = 37;

export function CicloHero() {
  return (
    <div className="relative mx-auto w-full max-w-[500px]">
      {/* Versión en anillo (desde 640 px) */}
      <div className="relative hidden aspect-square w-full sm:block">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full" aria-hidden>
          <circle cx="50" cy="50" r={RADIO} fill="none" stroke="#d9cbb3" strokeWidth=".55" strokeDasharray="1.4 1.6" />
          {ETAPAS.map((_, i) => {
            const fi = ((-60 + i * 60) * Math.PI) / 180;
            const x = 50 + RADIO * Math.cos(fi);
            const y = 50 + RADIO * Math.sin(fi);
            const giro = -60 + i * 60 + 90;
            return (
              <g key={i} transform={`translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${giro})`}>
                <circle r="2.6" fill="#FFFDF9" stroke="#d9cbb3" strokeWidth=".5" />
                <path d="M-0.7 -1.3 L0.8 0 L-0.7 1.3" fill="none" stroke="#6f665b" strokeWidth=".7" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
        </svg>

        <div className="absolute left-1/2 top-1/2 flex w-[30%] -translate-x-1/2 -translate-y-1/2 flex-col items-center text-center">
          <div className="grid place-items-center rounded-full bg-hoja p-2 shadow-media ring-1 ring-linea">
            <Avatar id="orquestador" tamano={64} />
          </div>
          <p className="mt-2 text-[13px] font-bold leading-tight text-tinta">El Orquestador</p>
          <p className="text-xs leading-snug text-gris">coordina al equipo hasta que lo domines</p>
        </div>

        {ETAPAS.map((e, i) => {
          const fi = ((-90 + i * 60) * Math.PI) / 180;
          const left = 50 + RADIO * Math.cos(fi);
          const top = 50 + RADIO * Math.sin(fi);
          const color = AGENTES[e.agentes[0]].color;
          return (
            <div
              key={e.titulo}
              className="absolute w-[32%] -translate-x-1/2 -translate-y-1/2 animate-aparecer rounded-2xl bg-hoja px-3 py-2.5 shadow-media ring-1 ring-linea"
              style={{ left: `${left}%`, top: `${top}%`, animationDelay: `${150 + i * 90}ms` }}
            >
              <div className="flex items-center gap-1.5">
                <span
                  className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-hoja"
                  style={{ background: color }}
                >
                  {i + 1}
                </span>
                <div className="flex -space-x-2">
                  {e.agentes.map((a) => (
                    <Avatar key={a} id={a} tamano={26} className="ring-2 ring-hoja" />
                  ))}
                </div>
              </div>
              <p className="mt-1.5 text-[13px] font-bold leading-tight text-tinta">{e.titulo}</p>
              <p className="text-[11.5px] leading-snug text-gris">{e.detalle}</p>
            </div>
          );
        })}
      </div>

      {/* Versión en lista (celular) */}
      <ol className="grid grid-cols-2 gap-3 sm:hidden">
        {ETAPAS.map((e, i) => (
          <li key={e.titulo} className="rounded-2xl bg-hoja px-3 py-3 shadow-suave ring-1 ring-linea">
            <div className="flex items-center gap-2">
              <span
                className="grid h-5 w-5 shrink-0 place-items-center rounded-full text-[11px] font-bold text-hoja"
                style={{ background: AGENTES[e.agentes[0]].color }}
              >
                {i + 1}
              </span>
              <div className="flex -space-x-2">
                {e.agentes.map((a) => (
                  <Avatar key={a} id={a} tamano={26} className="ring-2 ring-hoja" />
                ))}
              </div>
            </div>
            <p className="mt-2 text-sm font-bold leading-tight">{e.titulo}</p>
            <p className="text-xs leading-snug text-gris">{e.detalle}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
