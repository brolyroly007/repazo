"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AGENTE_DEL_PASO } from "@/components/agentes";
import { ETIQUETA_PASO, resumenClase, textoSiguientePaso } from "@/components/estadoClase";
import { RetratoAgente } from "@/components/RetratoAgente";
import { Icono } from "@/components/ui";
import { listarClases, useVersionClases } from "@/lib/cliente/almacen";
import { PASOS, type Clase, type Paso } from "@/lib/tipos";

/**
 * Pastilla «Sigue con …» del hero: lleva a quien vuelve directo a su clase más
 * reciente. No aparece si todavía no hay clases (ni en el servidor). Con el ciclo cerrado y la
 * clase lista para el examen no hay nada que seguir: dice «Vuelve a …».
 * Mide 80 px (mt-6 + h-14): el hero le reserva ese alto donde la columna va centrada.
 */
export function ContinuarClase() {
  const version = useVersionClases();
  const [clase, setClase] = useState<Clase | null>(null);

  useEffect(() => {
    let vivo = true;
    listarClases()
      .then((todas) => {
        if (!vivo) return;
        const reciente = [...todas].sort((a, b) =>
          (b.actualizadaEn || b.creadaEn).localeCompare(a.actualizadaEn || a.creadaEn),
        )[0];
        setClase(reciente ?? null);
      })
      .catch(() => vivo && setClase(null));
    return () => {
      vivo = false;
    };
  }, [version]);

  if (!clase) return null;

  const r = resumenClase(clase);
  const paso: Paso =
    r.teToca?.paso ?? PASOS.find((p) => clase.pasos[p] !== "listo") ?? "reevaluacion";
  const cerrado = r.fase === "listo" || r.fase === "refuerzo" || r.fase === "repasar";
  const detalle = r.teToca
    ? r.teToca.titulo
    : cerrado
      ? textoSiguientePaso(r.siguientePaso)
      : `${ETIQUETA_PASO[paso].largo} · ${r.datoPaso[paso]}`;

  return (
    <div className="mt-6 animate-aparecer">
      <Link
        href={`/clase/${clase.id}`}
        className="group flex h-14 w-fit max-w-full items-center gap-3 rounded-full bg-hoja/85 pr-5 pl-2 shadow-suave transition-[translate,box-shadow] duration-300 ease-rebote hover:-translate-y-0.5 hover:shadow-flotante motion-reduce:hover:translate-y-0"
      >
        <RetratoAgente id={AGENTE_DEL_PASO[paso]} tamano={40} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] leading-5 font-semibold text-tinta">
            {r.fase === "listo" ? "Vuelve a" : "Sigue con"} «{r.titulo}»
          </span>
          <span className="block truncate text-[13px] leading-[18px] text-tinta-2">{detalle}</span>
        </span>
        <Icono
          nombre="flecha"
          tamano={18}
          className="text-tinta transition-transform duration-300 ease-rebote group-hover:translate-x-0.5"
        />
      </Link>
    </div>
  );
}
