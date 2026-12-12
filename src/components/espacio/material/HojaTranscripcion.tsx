"use client";

import { useRef, useState } from "react";
import type { Clase, Fuente, TipoFuente } from "@/lib/tipos";
import { useMovimientoReducido } from "../../movimiento";
import { Rotulo, cx, estiloBoton } from "../../ui";

/*
 * La hoja con el texto de la clase (paso 1, listo). Se lee en Literata: es lo que se estudia.
 * Muestra los 3 primeros párrafos y el resto se despliega con «Leer toda la clase».
 * Cada «[0:32]» pasa a ser un chip del minuto, para ubicar ese punto en la grabación (la app no
 * guarda el audio: se borra apenas se transcribe).
 */

/* ---------- Tipo de cada fuente (chip de texto, sin ícono) ---------- */

export const TIPOS_FUENTE: Record<TipoFuente, { texto: string; fondo: string; color: string }> = {
  audio: { texto: "Grabación", fondo: "var(--color-coral-suave)", color: "var(--color-coral-oscuro)" },
  video: { texto: "Video", fondo: "var(--color-coral-suave)", color: "var(--color-coral-oscuro)" },
  pdf: { texto: "PDF", fondo: "var(--color-cielo-suave)", color: "var(--color-cielo-oscuro)" },
  imagen: { texto: "Foto", fondo: "var(--color-salvia-suave)", color: "var(--color-salvia-oscuro)" },
  pptx: { texto: "PowerPoint", fondo: "var(--color-mostaza-suave)", color: "var(--color-mostaza-oscuro)" },
  docx: { texto: "Word", fondo: "var(--color-cielo-suave)", color: "var(--color-cielo-oscuro)" },
  texto: { texto: "Texto", fondo: "var(--color-petroleo-suave)", color: "var(--color-petroleo-oscuro)" },
};

export function ChipTipo({ tipo, className }: { tipo: TipoFuente; className?: string }) {
  const t = TIPOS_FUENTE[tipo] ?? TIPOS_FUENTE.texto;
  return (
    <span
      className={cx(
        "inline-flex h-5 shrink-0 items-center rounded-md px-1.5 text-[11px] leading-[14px] font-bold tracking-[0.06em] uppercase",
        className,
      )}
      style={{ background: t.fondo, color: t.color }}
    >
      {t.texto}
    </span>
  );
}

/* ---------- Lectura del texto ---------- */

type Bloque =
  | { tipo: "fuente"; fuente?: Fuente; texto: string; detalle?: string }
  | { tipo: "titulo"; nivel: number; texto: string }
  | { tipo: "parrafo"; minuto?: string; texto: string };

const MINUTO = /^\[(\d{1,2}:\d{2}(?::\d{2})?)\]\s*/;

/** «## Grabación de la clase: x.m4a (11 min)», «## archivo.pdf» o «## Texto de la clase»: los pone la app. */
function encabezadoDeFuente(texto: string, fuentes: Fuente[]): Bloque | null {
  const grabacion = texto.match(/^Grabación de la clase:\s*(.+?)(?:\s*\(([^)]+)\))?$/);
  if (grabacion) {
    const nombre = grabacion[1].trim();
    const fuente = fuentes.find((f) => f.nombre === nombre);
    return { tipo: "fuente", fuente, texto: nombre, detalle: grabacion[2] };
  }
  const fuente = fuentes.find((f) => f.nombre === texto);
  if (fuente) return { tipo: "fuente", fuente, texto };
  return null;
}

function aBloques(texto: string, fuentes: Fuente[]): Bloque[] {
  const salida: Bloque[] = [];
  let parrafo: string[] = [];
  const cerrar = () => {
    if (!parrafo.length) return;
    const junto = parrafo.join("\n").trim();
    parrafo = [];
    if (!junto) return;
    const m = junto.match(MINUTO);
    salida.push(m ? { tipo: "parrafo", minuto: m[1], texto: junto.slice(m[0].length) } : { tipo: "parrafo", texto: junto });
  };
  for (const linea of texto.replace(/\r\n?/g, "\n").split("\n")) {
    const encabezado = linea.match(/^(#{1,6})\s+(.*)$/);
    if (encabezado) {
      cerrar();
      const t = encabezado[2].trim();
      const nivel = encabezado[1].length;
      salida.push((nivel === 2 && encabezadoDeFuente(t, fuentes)) || { tipo: "titulo", nivel, texto: t });
    } else if (!linea.trim()) {
      cerrar();
    } else {
      // Cada minuto nuevo empieza su propio párrafo, aunque venga en la línea siguiente.
      if (MINUTO.test(linea)) cerrar();
      parrafo.push(linea);
    }
  }
  cerrar();
  return salida;
}

/** Corta después del párrafo n.º `n`: lo primero se ve, lo demás va en «Leer toda la clase». */
function partir(bloques: Bloque[], n: number): [Bloque[], Bloque[]] {
  let vistos = 0;
  for (let i = 0; i < bloques.length; i++) {
    if (bloques[i].tipo === "parrafo" && ++vistos === n) return [bloques.slice(0, i + 1), bloques.slice(i + 1)];
  }
  return [bloques, []];
}

function Bloques({ bloques, primero }: { bloques: Bloque[]; primero: boolean }) {
  return (
    <>
      {bloques.map((b, i) => {
        const arriba = primero && i === 0;
        if (b.tipo === "fuente") {
          // En el celular el nombre va entero en su propia línea, bajo el tipo y la duración
          // (en una sola línea se cortaba en «Clase 10 - Oferta …»). Desde 640, todo en una fila.
          return (
            <div
              key={i}
              className={cx(
                "flex flex-wrap items-center gap-x-2.5 gap-y-1.5 font-sans sm:flex-nowrap",
                arriba ? "mb-5" : "mt-10 mb-5",
              )}
            >
              <ChipTipo tipo={b.fuente?.tipo ?? (b.detalle ? "audio" : "texto")} />
              <span className="order-last min-w-0 basis-full text-[14px] leading-5 font-semibold [overflow-wrap:anywhere] text-tinta-2 sm:order-none sm:basis-auto sm:truncate">
                {b.texto}
              </span>
              {b.detalle && (
                <span className="shrink-0 text-meta text-gris">
                  <span className="max-sm:hidden">· </span>
                  {b.detalle}
                </span>
              )}
              <span aria-hidden className="h-px min-w-6 flex-1 bg-[rgb(30_26_22/0.12)]" />
            </div>
          );
        }
        if (b.tipo === "titulo") {
          return b.nivel === 1 ? (
            <h3 key={i} className={cx("titulo text-tarjeta text-tinta", arriba ? "mb-3" : "mt-9 mb-3")}>
              {b.texto}
            </h3>
          ) : (
            <h4 key={i} className={cx("titulo text-[17px] leading-6 text-tinta", arriba ? "mb-2" : "mt-7 mb-2")}>
              {b.texto}
            </h4>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line text-tinta">
            {b.minuto && (
              <span className="cifra relative -top-[0.08em] mr-2 inline-block rounded-md bg-coral-suave px-1.5 py-[3px] align-middle text-[13px] text-coral-oscuro">
                <span className="sr-only">Minuto </span>
                {b.minuto}
              </span>
            )}
            {b.texto}
          </p>
        );
      })}
    </>
  );
}

export function HojaTranscripcion({ clase, className }: { clase: Clase; className?: string }) {
  const [abierta, setAbierta] = useState(false);
  const hoja = useRef<HTMLElement>(null);
  const detalles = useRef<HTMLDetailsElement>(null);
  const boton = useRef<HTMLElement>(null);
  const textoResto = useRef<HTMLDivElement>(null);
  const reducido = useMovimientoReducido();
  const bloques = aBloques(clase.texto ?? "", clase.fuentes);
  const [visibles, resto] = partir(bloques, 3);
  const hayMas = resto.some((b) => b.tipo === "parrafo" || b.tipo === "titulo");
  // Lo que falta, en minutos de lectura (unas 200 palabras por minuto).
  const palabrasMas = resto.reduce((n, b) => n + (b.tipo === "fuente" ? 0 : b.texto.split(/\s+/).length), 0);
  const minutosMas = Math.max(1, Math.round(palabrasMas / 200));

  function cerrar() {
    if (detalles.current) detalles.current.open = false;
    hoja.current?.scrollIntoView({ block: "start", behavior: reducido ? "auto" : "smooth" });
    // «Mostrar menos» se oculta al cerrar: el foco vuelve a «Leer toda la clase».
    boton.current?.focus({ preventScroll: true });
  }

  /** Al abrir, «Leer toda la clase» se oculta: el foco pasa al texto nuevo (sin mover la página). */
  function alCambiar(abiertaAhora: boolean) {
    setAbierta(abiertaAhora);
    const activo = document.activeElement;
    const focoAqui = !activo || activo === document.body || !!detalles.current?.contains(activo);
    if (abiertaAhora && focoAqui) textoResto.current?.focus({ preventScroll: true });
  }

  return (
    <article
      ref={hoja}
      aria-label="El texto de tu clase"
      className={cx(
        "relative max-w-lectura scroll-mt-24 rounded-tarjeta bg-hoja p-6 shadow-hoja sm:p-10 lg:scroll-mt-40",
        className,
      )}
    >
      <Rotulo color="var(--color-coral-oscuro)">El texto de tu clase</Rotulo>
      <div className="lectura texto-clase relative mt-5">
        <Bloques bloques={visibles} primero />
        {hayMas && !abierta && (
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-linear-to-b from-hoja/0 via-hoja/80 to-hoja"
          />
        )}
      </div>

      {hayMas && (
        <details
          ref={detalles}
          onToggle={(e) => alCambiar(e.currentTarget.open)}
          className="group/det"
        >
          <summary
            ref={boton}
            className={cx(
              estiloBoton("secundario", "md"),
              "relative z-10 mt-3 cursor-pointer list-none group-open/det:hidden [&::-webkit-details-marker]:hidden",
            )}
          >
            Leer toda la clase
            <span className="font-medium text-gris">· {minutosMas} min de lectura</span>
          </summary>
          <div ref={textoResto} tabIndex={-1} className="lectura texto-clase outline-none">
            <div className="mt-[0.85em]">
              <Bloques bloques={resto} primero={false} />
            </div>
          </div>
          <div className="mt-8 flex justify-center">
            <button type="button" onClick={cerrar} className={estiloBoton("suave", "md")}>
              Mostrar menos
            </button>
          </div>
        </details>
      )}
    </article>
  );
}
