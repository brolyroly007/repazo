"use client";

import Image from "next/image";
import { useRef, type ReactNode } from "react";
import { Icono, cx } from "@/components/ui";
import { PRUEBA } from "@/components/inicio/portada/datos";
import { CONTENEDOR, ChipVentana, SERIFA, Ventana } from "./piezas";
import { useAvances } from "./progreso";

/*
 * «Repazo te acompaña después de clase, al practicar y antes del examen».
 * A la izquierda, un índice fijo con tres pasos: la raya debajo de cada uno crece mientras
 * se baja por su bloque. A la derecha, cada bloque con su tarjeta (foto + ventana de la app).
 */

const { temas, sesiones, examen } = PRUEBA.porConfirmar;
const { hora, minutosSesion, reevaluacion } = PRUEBA.confirmado;

/** Tarjeta de un paso: la foto de la clase o, si no, el color del agente de ese paso con una cuadrícula suave. */
function Tarjeta({ foto, posicion, color, children }: { foto?: string; posicion?: string; color?: string; children: ReactNode }) {
  return (
    <div
      className="relative mt-6 aspect-[4/3.4] overflow-hidden rounded-[6px] sm:aspect-[4/3]"
      style={
        color
          ? {
              backgroundColor: color,
              backgroundImage:
                "linear-gradient(rgb(255 255 255/0.09) 1px, transparent 1px), linear-gradient(90deg, rgb(255 255 255/0.09) 1px, transparent 1px)",
              backgroundSize: "28px 28px",
            }
          : undefined
      }
    >
      {foto && <Image src={foto} alt="" fill sizes="(min-width: 1024px) 600px, 100vw" className="object-cover" style={{ objectPosition: posicion }} />}
      {children}
    </div>
  );
}

function VentanaTemas() {
  return (
    <Ventana grises className="absolute top-[7%] right-0 bottom-[-6%] left-[7%] rounded-r-none rounded-b-none">
      <div className="px-6 pt-2">
        <p className={cx(SERIFA, "text-[24px] leading-tight sm:text-[28px]")}>Microeconomía · Clase 4</p>
        <div className="mt-2.5 flex gap-1.5">
          <ChipVentana>
            <Icono nombre="calendario" tamano={12} /> Hoy
          </ChipVentana>
          <ChipVentana>{temas.length} temas</ChipVentana>
        </div>
        <ul className="mt-5 space-y-2">
          {temas.slice(0, 5).map((t) => (
            <li key={t.corto} className="flex items-center gap-2.5 text-[13px] text-tinta-2">
              <span className="grid h-5 w-7 place-items-center rounded-[5px] bg-cielo-suave text-[10.5px] font-semibold text-cielo-oscuro">
                {t.corto}
              </span>
              {t.nombre}
            </li>
          ))}
        </ul>
      </div>
      {/* Cuadro flotante, como un resumen encima de la nota */}
      <div className="absolute inset-x-4 bottom-[9%] rounded-[12px] border border-[rgb(30_26_22/0.08)] bg-white p-4 shadow-flotante">
        <p className="flex items-center gap-1.5 text-[12px] text-gris">
          <Icono nombre="chispa" tamano={13} /> Para recordar
        </p>
        <p className="mt-1.5 text-[13px] leading-[1.5] text-tinta-2">
          «Esto entra sí o sí en el parcial»: moverse sobre la curva no es lo mismo que desplazarla.
        </p>
      </div>
    </Ventana>
  );
}

function VentanaSimulacro() {
  const opciones = ["Baja el precio y sube la cantidad", "Suben el precio y la cantidad", "Baja la cantidad, el precio no cambia"];
  return (
    <Ventana grises className="absolute top-[7%] right-[-1px] bottom-[-6%] left-[7%] rounded-r-none rounded-b-none sm:left-[30%]">
      <div className="px-5 pt-1">
        <p className="text-[11.5px] font-semibold text-pizarra">Simulacro · Pregunta 6 de 10</p>
        <p className="mt-2 text-[14px] leading-[1.45] font-medium text-tinta">
          Si sube el ingreso y el bien es normal, ¿qué pasa en el equilibrio?
        </p>
        <ul className="mt-3 space-y-1.5">
          {opciones.map((o, i) => (
            <li
              key={o}
              className={cx(
                "rounded-[8px] border px-3 py-2 text-[12px]",
                i === 1 ? "border-salvia bg-salvia-suave text-salvia-oscuro" : "border-[rgb(30_26_22/0.1)] text-tinta-2",
              )}
            >
              {o}
            </li>
          ))}
        </ul>
      </div>
    </Ventana>
  );
}

function Retrato({ id, className }: { id: string; className?: string }) {
  return (
    <div className={cx("absolute hidden overflow-hidden rounded-[12px] border-[3px] border-white shadow-alta sm:block", className)}>
      <Image src={`/agentes/${id}.webp`} alt="" fill sizes="140px" className="object-cover" />
    </div>
  );
}

function VentanaPlan() {
  const filas = [
    ...sesiones.map((s, i) => ({ dia: PRUEBA.confirmado.sesiones[i]?.dia ?? "", texto: s, tipo: "sesion" as const })),
    { dia: reevaluacion.dia, texto: "Reevaluación de tus temas flojos", tipo: "reeval" as const },
    { dia: examen.dia, texto: "Examen", tipo: "examen" as const },
  ];
  return (
    <Ventana grises className="absolute top-[7%] right-[-1px] bottom-[-6%] left-[7%] rounded-r-none rounded-b-none sm:left-[30%]">
      <div className="px-5 pt-1">
        <p className={cx(SERIFA, "text-[20px] leading-tight sm:text-[24px]")}>Tu plan hasta el examen</p>
        <ul className="mt-4 space-y-1.5">
          {filas.map((f) => (
            <li key={f.dia + f.texto} className="flex items-center gap-3 text-[12.5px]">
              <span
                className={cx(
                  "w-[52px] shrink-0 rounded-[6px] py-1 text-center text-[11px] font-semibold",
                  f.tipo === "examen" ? "bg-tinta text-hoja" : f.tipo === "reeval" ? "bg-salvia-suave text-salvia-oscuro" : "bg-rosa-suave text-rosa-oscuro",
                )}
              >
                {f.dia}
              </span>
              <span className="truncate text-tinta-2">{f.texto}</span>
              {f.tipo === "sesion" && <span className="ml-auto shrink-0 text-[11px] text-gris">{minutosSesion} min</span>}
            </li>
          ))}
        </ul>
      </div>
      <div className="absolute inset-x-4 bottom-[8%] overflow-hidden rounded-[12px] border border-[rgb(30_26_22/0.08)] bg-white shadow-flotante">
        {[
          { icono: "calendario", texto: "Llevar a mi calendario (.ics)" },
          { icono: "descargar", texto: "Descargar apuntes en Word" },
          { icono: "externo", texto: "Llevar a Deska" },
        ].map((a, i) => (
          <p key={a.texto} className={cx("flex items-center gap-3 px-4 py-2.5 text-[13.5px] text-tinta", i > 0 && "border-t border-[rgb(30_26_22/0.07)]")}>
            <span className="grid size-7 place-items-center rounded-[8px] bg-papel-2 text-tinta-2">
              <Icono nombre={a.icono as "calendario"} tamano={14} />
            </span>
            {a.texto}
          </p>
        ))}
      </div>
    </Ventana>
  );
}

const PASOS = [
  {
    corto: "Después de clase",
    titulo: "Tus apuntes, listos al terminar",
    texto:
      "El Transcriptor pasa tu clase a texto, el Lector lee tus archivos y el Redactor arma apuntes por tema, con lo que tu profesor dijo que entra.",
    tarjeta: (
      <Tarjeta foto="/video/aula.webp" posicion="30% 60%">
        <VentanaTemas />
      </Tarjeta>
    ),
  },
  {
    corto: "Al practicar",
    titulo: "Un simulacro antes del examen de verdad",
    texto:
      "El Examinador te toma preguntas como las del examen y el Corrector te dice, tema por tema, qué ya dominas y qué te falta.",
    tarjeta: (
      <Tarjeta color="#46617D">
        <Retrato id="examinador" className="top-[10%] left-[5%] h-[34%] w-[22%]" />
        <Retrato id="corrector" className="top-[47%] left-[5%] h-[34%] w-[22%]" />
        <VentanaSimulacro />
      </Tarjeta>
    ),
  },
  {
    corto: "Antes del examen",
    titulo: "Un plan solo con lo que te falta",
    texto: `El Planificador agenda sesiones de ${minutosSesion} minutos a las ${hora} solo para tus temas flojos, y una reevaluación antes del examen para medir si mejoraste.`,
    tarjeta: (
      <Tarjeta color="#E0699A">
        <Retrato id="planificador" className="top-[10%] left-[5%] h-[34%] w-[22%]" />
        <VentanaPlan />
      </Tarjeta>
    ),
  },
];

export function Ciclo() {
  const r0 = useRef<HTMLDivElement>(null);
  const r1 = useRef<HTMLDivElement>(null);
  const r2 = useRef<HTMLDivElement>(null);
  const refs = [r0, r1, r2];
  const avances = useAvances(refs, "lee");
  const activo = avances.reduce((a, p, i) => (p > 0 ? i : a), 0);

  return (
    <section id="ciclo" aria-label="Después de clase, al practicar y antes del examen" className={cx(CONTENEDOR, "scroll-mt-24 py-24 lg:py-40")}>
      <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-16">
        <h2 className={cx(SERIFA, "text-[34px] leading-[1.1] sm:text-[44px] lg:col-start-2")}>
          Repazo te acompaña después de clase, al practicar y antes del examen.
        </h2>
      </div>

      <div className="mt-16 lg:mt-28 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-16">
        {/* Índice fijo (solo en pantallas anchas) */}
        <nav aria-label="Pasos" className="hidden lg:block">
          <ol className="sticky top-[120px] w-[200px] space-y-1">
            {PASOS.map((p, i) => (
              <li key={p.corto}>
                <button
                  type="button"
                  onClick={() => refs[i].current?.scrollIntoView({ behavior: "smooth", block: "start" })}
                  className={cx("block w-full py-2 text-left text-[13px] transition-colors", i === activo ? "text-tinta" : "text-gris-2 hover:text-tinta-2")}
                >
                  {p.corto}
                  <span className="mt-2 block h-[2px] w-full bg-[rgb(30_26_22/0.08)]">
                    <span
                      className="block h-full bg-tinta transition-[width] duration-150"
                      style={{ width: `${Math.round(avances[i] * 100)}%` }}
                    />
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </nav>

        <div className="space-y-24 lg:space-y-40">
          {PASOS.map((p, i) => (
            <div key={p.corto} ref={refs[i]} className="scroll-mt-28">
              <p className="text-[12.5px] text-gris lg:hidden">{p.corto}</p>
              <h3 className={cx(SERIFA, "mt-1 text-[24px] leading-tight lg:mt-0")}>{p.titulo}</h3>
              <p className="mt-2 max-w-[460px] text-[14.5px] leading-[1.55] text-tinta-2">{p.texto}</p>
              {p.tarjeta}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
