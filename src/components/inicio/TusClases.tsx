"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { borrarClase, listarClases, useVersionClases } from "@/lib/cliente/almacen";
import { ultimoIntento, zona } from "@/lib/cliente/conductor";
import { diasEntre, fechaLegible, hoyEn } from "@/lib/fechas";
import { PASOS, type Clase } from "@/lib/tipos";
import { IlusCuadernoVacio } from "../ilustraciones";
import { Icono, cx } from "../ui";

const COLORES = ["#E5A436", "#EF6F57", "#3D8FD1", "#4FA67A", "#8C7AE6", "#E0699A", "#17635D"];

function colorDe(id: string): string {
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) >>> 0;
  return COLORES[n % COLORES.length];
}

function faltan(c: Clase): string {
  const d = diasEntre(hoyEn(zona()), c.fechaExamen);
  if (d < 0) return "El examen ya pasó";
  if (d === 0) return "El examen es hoy";
  if (d === 1) return "El examen es mañana";
  return `Examen en ${d} días`;
}

function siguiente(c: Clase): string {
  if (c.pasos.captura !== "listo") return c.pasos.captura === "error" ? "Revisa tu clase" : "Leyendo tu clase…";
  if (!c.material || !c.examen) return c.pasos.material === "error" ? "Falta terminar el material" : "Preparando tu material…";
  const sim = ultimoIntento(c, "simulacro");
  if (!sim) return "Siguiente: tu simulacro";
  if (!c.agenda) return "Armando tu plan de repaso…";
  if (!ultimoIntento(c, "reevaluacion")) return "Siguiente: repasar y reevaluarte";
  if (c.ajuste?.siguiente_paso === "listo_para_examen") return "Listo para el examen";
  return "Siguiente: un refuerzo más";
}

export function TusClases() {
  const version = useVersionClases();
  const [clases, setClases] = useState<Clase[] | null>(null);
  const [porBorrar, setPorBorrar] = useState<string | null>(null);

  useEffect(() => {
    let vivo = true;
    listarClases().then((c) => vivo && setClases(c));
    return () => {
      vivo = false;
    };
  }, [version]);

  if (clases === null) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="esqueleto h-40 rounded-3xl" />
        ))}
      </div>
    );
  }

  if (clases.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-3xl bg-hoja/70 px-6 py-10 text-center ring-1 ring-linea">
        <IlusCuadernoVacio className="h-32 w-auto" />
        <p className="titulo mt-4 text-xl font-bold">Aquí aparecerán tus clases</p>
        <p className="mt-1 max-w-md text-sm text-gris">
          Cada clase guarda tus apuntes, tus simulacros y tu plan. Se quedan en este navegador; no necesitas cuenta.
        </p>
      </div>
    );
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {clases.map((c) => {
        const color = colorDe(c.id);
        const listos = PASOS.filter((p) => c.pasos[p] === "listo").length;
        const sim = ultimoIntento(c, "simulacro")?.correccion;
        const reev = ultimoIntento(c, "reevaluacion")?.correccion;
        const nota = reev ?? sim;
        return (
          <li key={c.id} className="group relative">
            <Link
              href={`/clase/${c.id}`}
              className="flex h-full flex-col overflow-hidden rounded-3xl bg-hoja shadow-suave ring-1 ring-linea transition duration-200 hover:-translate-y-1 hover:shadow-media"
            >
              <div className="h-2" style={{ background: color }} />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider" style={{ color }}>
                      {c.curso || "Clase"}
                    </p>
                    <p className="titulo mt-1 line-clamp-2 text-lg font-bold leading-snug">
                      {c.titulo || c.fuentes[0]?.nombre || "Clase nueva"}
                    </p>
                  </div>
                  {nota && (
                    <span
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-center leading-none"
                      style={{ background: `${color}22`, color: "#1E1A16" }}
                      title={reev ? "Nota de tu reevaluación" : "Nota de tu simulacro"}
                    >
                      <span className="titulo text-lg font-bold">{nota.nota20}</span>
                    </span>
                  )}
                </div>
                <p className="mt-3 text-sm text-gris">
                  {faltan(c)} · {fechaLegible(c.fechaExamen)}
                </p>
                <div className="mt-auto pt-5">
                  <div className="flex gap-1">
                    {PASOS.map((p) => (
                      <span
                        key={p}
                        className={cx("h-1.5 flex-1 rounded-full", c.pasos[p] === "error" && "bg-coral")}
                        style={c.pasos[p] === "error" ? undefined : { background: c.pasos[p] === "listo" ? color : "#ece3d5" }}
                      />
                    ))}
                  </div>
                  <p className="mt-2 text-sm font-semibold text-tinta-2">
                    {siguiente(c)} <span className="font-normal text-gris">· {listos} de 6</span>
                  </p>
                </div>
              </div>
            </Link>
            {porBorrar === c.id ? (
              <div className="absolute bottom-3.5 right-3.5 flex items-center gap-1 rounded-xl bg-hoja p-1 shadow-media ring-1 ring-linea">
                <button
                  type="button"
                  onClick={() => {
                    void borrarClase(c.id);
                    setPorBorrar(null);
                  }}
                  className="h-8 rounded-lg bg-coral px-3 text-sm font-semibold text-hoja"
                >
                  Borrar
                </button>
                <button type="button" onClick={() => setPorBorrar(null)} className="h-8 rounded-lg px-3 text-sm font-semibold text-gris hover:bg-papel-2">
                  No
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setPorBorrar(c.id)}
                className="absolute bottom-3.5 right-3.5 grid h-8 w-8 place-items-center rounded-lg text-gris opacity-0 transition hover:bg-papel-2 hover:text-tinta focus-visible:opacity-100 group-hover:opacity-100"
                aria-label="Borrar esta clase"
              >
                <Icono nombre="basura" tamano={16} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
