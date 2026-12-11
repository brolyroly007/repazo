"use client";

import { useState } from "react";
import { useAgentesActivos, zona } from "@/lib/cliente/conductor";
import { ahoraEn, horaLegible } from "@/lib/fechas";
import type { ActividadAgente, AgenteId, Clase } from "@/lib/tipos";
import { AGENTES, Avatar, ORDEN_AGENTES } from "../agentes";
import { Escribiendo, Icono, cx } from "../ui";

function hora(iso: string): string {
  return horaLegible(ahoraEn(zona(), new Date(iso)));
}

function ultimoDe(c: Clase, id: AgenteId): ActividadAgente | undefined {
  for (let i = c.actividad.length - 1; i >= 0; i--) if (c.actividad[i].agente === id) return c.actividad[i];
  return undefined;
}

function Movimiento({ a }: { a: ActividadAgente }) {
  const info = AGENTES[a.agente];
  if (a.tipo === "decision") {
    return (
      <li className="animate-aparecer rounded-2xl p-3.5" style={{ background: info.suave }}>
        <div className="flex items-center gap-2">
          <Avatar id={a.agente} tamano={26} />
          <span className="text-xs font-bold uppercase tracking-wider" style={{ color: info.oscuro }}>
            {info.nombre} decidió
          </span>
        </div>
        <p className="mt-2 text-[14px] font-semibold leading-snug text-tinta">{a.msg}</p>
        {a.detalle && (
          <p className="mt-1 text-[13px] leading-snug text-tinta-2">
            <span className="font-semibold">Por qué: </span>
            {a.detalle}
          </p>
        )}
      </li>
    );
  }
  return (
    <li className="flex animate-aparecer gap-2.5">
      <Avatar id={a.agente} tamano={26} className="mt-0.5" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] leading-snug">
          <span className="font-semibold" style={{ color: info.oscuro }}>
            {info.nombre}
          </span>{" "}
          <span className={cx(a.tipo === "error" ? "text-[#a3361f]" : "text-tinta-2")}>{a.msg}</span>
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
          {a.tipo === "herramienta" && a.detalle && (
            <span className="inline-flex items-center gap-1 rounded-full bg-papel-2 px-2 py-0.5 text-[11px] font-semibold text-tinta-2">
              <Icono nombre="chispa" tamano={11} /> {a.detalle}
            </span>
          )}
          <span className="text-[11px] text-gris-2">{hora(a.en)}</span>
        </div>
      </div>
    </li>
  );
}

/** El equipo de agentes: quién está trabajando ahora y todo lo que hicieron (con sus decisiones). */
export function Equipo({ clase }: { clase: Clase }) {
  const activos = useAgentesActivos(clase.id);
  const [todo, setTodo] = useState(false);
  const movimientos = [...clase.actividad].reverse();
  const visibles = todo ? movimientos : movimientos.slice(0, 14);
  const decisiones = clase.actividad.filter((a) => a.tipo === "decision").length;

  return (
    <div className="overflow-hidden rounded-3xl bg-hoja shadow-media ring-1 ring-linea">
      <div className="border-b border-linea px-5 pb-4 pt-5">
        <div className="flex items-center justify-between">
          <p className="titulo text-lg font-bold">Tu equipo</p>
          <span className="text-xs font-semibold text-gris">
            {activos.length ? `${activos.length} trabajando` : "En espera"}
          </span>
        </div>
        <ul className="mt-4 space-y-2.5">
          {ORDEN_AGENTES.map((id) => {
            const activo = activos.includes(id);
            const ultimo = ultimoDe(clase, id);
            const info = AGENTES[id];
            return (
              <li key={id} className="flex items-center gap-3">
                <Avatar id={id} tamano={34} activo={activo} />
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2 text-sm font-semibold leading-tight">
                    {info.nombre}
                    {activo && <Escribiendo className="text-gris" />}
                  </p>
                  <p className={cx("truncate text-xs leading-snug", activo ? "text-tinta-2" : "text-gris-2")}>
                    {activo ? (ultimo?.msg ?? "Trabajando…") : ultimo ? (ultimo.tipo === "error" ? "Tuvo un problema" : "Listo") : info.rol}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="px-5 py-4">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Lo que van haciendo</p>
          {decisiones > 0 && <span className="text-xs text-gris">{decisiones} decisiones</span>}
        </div>
        {movimientos.length === 0 ? (
          <p className="mt-3 text-sm text-gris">Aquí verás cada paso y cada decisión del equipo.</p>
        ) : (
          <ul className="barra-fina mt-3 max-h-[560px] space-y-3 overflow-y-auto pr-1">
            {visibles.map((a) => (
              <Movimiento key={a.id} a={a} />
            ))}
          </ul>
        )}
        {movimientos.length > 14 && (
          <button type="button" onClick={() => setTodo(!todo)} className="mt-3 text-sm font-semibold text-petroleo hover:underline">
            {todo ? "Ver menos" : `Ver todo (${movimientos.length})`}
          </button>
        )}
      </div>
    </div>
  );
}
