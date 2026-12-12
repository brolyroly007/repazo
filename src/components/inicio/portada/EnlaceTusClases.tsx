"use client";

import { useEffect, useState } from "react";
import { listarClases, useVersionClases } from "@/lib/cliente/almacen";

/** «Tus clases» en la cabecera, con cuántas hay. No aparece si todavía no hay ninguna. */
export function EnlaceTusClases({ className }: { className?: string }) {
  const version = useVersionClases();
  const [cuantas, setCuantas] = useState(0);

  useEffect(() => {
    let vivo = true;
    listarClases()
      .then((c) => vivo && setCuantas(c.length))
      .catch(() => vivo && setCuantas(0));
    return () => {
      vivo = false;
    };
  }, [version]);

  if (cuantas === 0) return null;
  return (
    <a href="#tus-clases" className={className}>
      Tus clases
      <span className="ml-2 inline-grid h-5 min-w-5 place-items-center rounded-full bg-mostaza-suave px-1.5 text-[12px] font-bold leading-none text-mostaza-oscuro tabular-nums">
        {cuantas}
        <span className="sr-only">{cuantas === 1 ? " clase" : " clases"}</span>
      </span>
    </a>
  );
}
