"use client";

import Image from "next/image";
import { useState, type CSSProperties } from "react";
import type { AgenteId } from "@/lib/tipos";
import { AGENTES, Personaje } from "./agentes";
import { cx } from "./ui";

/*
 * Retrato de un agente (ilustración 768×768 con fondo de su color).
 * OJO: agentes.tsx importa este archivo y este importa AGENTES y Personaje de allá.
 * Por eso AGENTES y Personaje se leen SOLO dentro de la función, nunca en el nivel superior.
 */

type Encuadre = "entero" | "busto" | "cara";

/** Recortes probados en propuesta-C/prueba-recortes.png. */
const RECORTE: Record<Encuadre, { escala: number; origen: string }> = {
  entero: { escala: 1, origen: "50% 50%" },
  busto: { escala: 1.6, origen: "50% 13%" },
  cara: { escala: 2.1, origen: "50% 14%" },
};

/** Radio del cuadro: 22 % del lado, entre 8 y 24 px. */
const radioCuadro = (t: number) => Math.min(24, Math.max(8, t * 0.22));

/**
 * Trazo del anillo de «trabajando», dibujado en un lienzo de (t + 10) px. Empieza arriba al
 * centro y va en el sentido del reloj, así el avance crece como un reloj.
 */
function caminoAnillo(t: number, cuadro: boolean): string {
  const lado = t + 10;
  const c = lado / 2;
  if (!cuadro) {
    const r = c - 1.5;
    return `M${c} ${c - r}a${r} ${r} 0 1 1 0 ${2 * r}a${r} ${r} 0 1 1 0 ${-2 * r}Z`;
  }
  const x = 1.5;
  const w = lado - 3;
  const r = radioCuadro(t) + 3.5;
  return [
    `M${c} ${x}`,
    `H${x + w - r}`,
    `A${r} ${r} 0 0 1 ${x + w} ${x + r}`,
    `V${x + w - r}`,
    `A${r} ${r} 0 0 1 ${x + w - r} ${x + w}`,
    `H${x + r}`,
    `A${r} ${r} 0 0 1 ${x} ${x + w - r}`,
    `V${x + r}`,
    `A${r} ${r} 0 0 1 ${x + r} ${x}`,
    "Z",
  ].join("");
}

export function RetratoAgente({
  id,
  tamano = 48,
  forma = "circulo",
  encuadre = "auto",
  activo = false,
  progreso = null,
  listo = false,
  error = false,
  apagado = false,
  preload = false,
  etiqueta,
  className,
}: {
  id: AgenteId;
  tamano?: number;
  /** ficha: llena su contenedor (aspect-square), sin radio propio. */
  forma?: "circulo" | "cuadro" | "ficha";
  /** auto: ≥64 entero · 32–63 busto · <32 cara. */
  encuadre?: "auto" | "entero" | "busto" | "cara";
  activo?: boolean;
  progreso?: number | null;
  listo?: boolean;
  error?: boolean;
  apagado?: boolean;
  preload?: boolean;
  etiqueta?: string;
  className?: string;
}) {
  const a = AGENTES[id];
  // Se recuerda QUÉ imagen falló: si cambia el agente, se vuelve a intentar con la suya.
  const [fallo, setFallo] = useState<string | null>(null);
  const roto = fallo === a.retrato;

  const ficha = forma === "ficha";
  const cuadro = forma === "cuadro";
  const radio = forma === "circulo" ? "9999px" : cuadro ? `${radioCuadro(tamano)}px` : undefined;
  const recorte =
    RECORTE[encuadre === "auto" ? (tamano >= 64 ? "entero" : tamano >= 32 ? "busto" : "cara") : encuadre];

  const exterior: CSSProperties = {
    borderRadius: radio,
    ...(ficha ? null : { width: tamano, height: tamano }),
    ...(apagado ? { filter: "grayscale(.6)", opacity: 0.6 } : null),
  };

  // Insignia: abajo a la derecha, sobre el borde del círculo (en el cuadro, sobre la esquina).
  const insignia = Math.min(18, Math.max(14, tamano * 0.36));
  const corrimiento = forma === "circulo" ? tamano * 0.146 - insignia / 2 : -insignia * 0.3;
  const lugarInsignia: CSSProperties = ficha
    ? { width: insignia, height: insignia, right: "5%", bottom: "5%" }
    : { width: insignia, height: insignia, right: corrimiento, bottom: corrimiento };

  const avance = progreso === null || progreso === undefined ? null : Math.max(0, Math.min(1, progreso));
  const lado = tamano + 10;

  return (
    <span
      className={cx(
        "relative inline-grid shrink-0 align-middle",
        tamano <= 64 ? "shadow-retrato" : "shadow-libro",
        ficha && "aspect-square w-full",
        className,
      )}
      style={exterior}
    >
      <span
        className="col-start-1 row-start-1 grid size-full place-items-center overflow-hidden"
        style={{ borderRadius: radio ?? "inherit", background: roto ? a.suave : a.color }}
      >
        {roto ? (
          <>
            <Personaje
              id={id}
              tamano={Math.round(tamano * 0.84)}
              className={ficha ? "h-[84%] w-[84%]" : undefined}
            />
            {etiqueta && <span className="sr-only">{etiqueta}</span>}
          </>
        ) : (
          <Image
            src={a.retrato}
            width={768}
            height={768}
            // La imagen se agranda con scale(): se pide al tamaño AGRANDADO (si no, sale borrosa).
            // La ficha llena su contenedor y `tamano` ya es más que lo que se ve.
            sizes={`${Math.round(ficha ? tamano : tamano * recorte.escala)}px`}
            alt={etiqueta ?? ""}
            preload={preload}
            draggable={false}
            onError={() => setFallo(a.retrato)}
            className="size-full select-none object-cover"
            style={{ transform: `scale(${recorte.escala})`, transformOrigin: recorte.origen }}
          />
        )}
      </span>

      {activo && (
        <svg
          aria-hidden
          viewBox={`0 0 ${lado} ${lado}`}
          className="pointer-events-none absolute overflow-visible"
          style={
            ficha
              ? { inset: -5, width: "calc(100% + 10px)", height: "calc(100% + 10px)" }
              : { left: -5, top: -5, width: lado, height: lado }
          }
          preserveAspectRatio="none"
        >
          <path d={caminoAnillo(tamano, cuadro || ficha)} fill="none" stroke="var(--color-linea-2)" strokeWidth={2.5} />
          {(avance === null || avance > 0.001) && (
          <path
            d={caminoAnillo(tamano, cuadro || ficha)}
            fill="none"
            stroke={a.color}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={avance === null ? 0 : 1 - avance}
            style={{ transition: "stroke-dashoffset 500ms var(--ease-salida)" }}
          />
          )}
        </svg>
      )}

      {error ? (
        <span
          aria-hidden
          className="absolute grid animate-pop place-items-center rounded-full bg-coral-oscuro font-bold leading-none text-hoja shadow-retrato"
          style={{ ...lugarInsignia, fontSize: Math.round(insignia * 0.68) }}
        >
          !
        </span>
      ) : listo ? (
        <span
          aria-hidden
          className="absolute grid animate-pop place-items-center rounded-full bg-hoja shadow-retrato"
          style={lugarInsignia}
        >
          <svg viewBox="0 0 16 16" width={insignia * 0.72} height={insignia * 0.72}>
            <path
              d="M3.8 8.4l2.7 2.7 5.7-6"
              fill="none"
              stroke={a.oscuro}
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              className="animate-[trazo_420ms_var(--ease-trazo)_180ms_both]"
            />
          </svg>
        </span>
      ) : null}
    </span>
  );
}
