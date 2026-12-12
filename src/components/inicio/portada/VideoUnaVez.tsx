"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import { useMovimientoReducido } from "@/components/movimiento";
import { Icono, cx } from "@/components/ui";

/*
 * Video ilustrativo de la portada.
 * - Se reproduce UNA vez cuando se ve al 50 % y queda en su último cuadro (sin `loop`).
 * - Un ref recuerda que ya terminó: al volver con <Activity> no se repite.
 * - Se pausa en la limpieza de useLayoutEffect y desconecta el observador.
 * - Con movimiento reducido solo se muestra el póster.
 * - Botón «Pausar video» / «Reproducir video» (WCAG 2.2.2) y la etiqueta «Video ilustrativo».
 *   No aparece mientras el video espera a verse (no hay nada que pausar: el póster está quieto);
 *   sale con «Pausar» cuando arranca. Su foco va en dos tonos (hoja + tinta): el video cambia de
 *   luz cuadro a cuadro y un contorno de un solo color se perdía sobre el último cuadro oscuro.
 * Quien lo usa le da el tamaño con `className` (aspect-ratio, radio, sombra).
 */

type Estado = "espera" | "reproduciendo" | "pausado" | "terminado";

export function VideoUnaVez({
  src,
  poster,
  etiqueta,
  className,
}: {
  src: string;
  poster: string;
  etiqueta: string;
  className?: string;
}) {
  const reducido = useMovimientoReducido();
  const ref = useRef<HTMLVideoElement>(null);
  /** Ya terminó, o la persona lo pausó: no vuelve a arrancar solo. */
  const cerrado = useRef(false);
  const [estado, setEstado] = useState<Estado>("espera");

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducido) return;
    el.muted = true;

    const alTerminar = () => {
      cerrado.current = true;
      setEstado("terminado");
    };
    const alReproducir = () => setEstado("reproduciendo");
    // Al terminar, «pause» llega antes que «ended»: ahí ya `el.ended` es true.
    const alPausar = () => {
      if (!el.ended) setEstado("pausado");
    };
    el.addEventListener("ended", alTerminar);
    el.addEventListener("play", alReproducir);
    el.addEventListener("pause", alPausar);

    let obs: IntersectionObserver | null = null;
    if (!cerrado.current && typeof IntersectionObserver !== "undefined") {
      obs = new IntersectionObserver(
        (entradas) => {
          if (cerrado.current) return;
          const visible = entradas.some((e) => e.isIntersecting && e.intersectionRatio >= 0.5);
          if (visible && el.paused) {
            el.muted = true;
            el.play().catch((e: unknown) => {
              // Lo cortó una pausa mientras arrancaba (la ruta se ocultó): se reintenta al verse.
              if (e instanceof DOMException && e.name === "AbortError") return;
              // Sin códec o sin permiso: se queda el póster, sin ruido en la consola.
              cerrado.current = true;
              setEstado("terminado");
            });
          }
        },
        { threshold: [0, 0.5] },
      );
      obs.observe(el);
    }

    return () => {
      obs?.disconnect();
      el.removeEventListener("ended", alTerminar);
      el.removeEventListener("play", alReproducir);
      el.removeEventListener("pause", alPausar);
      if (!el.paused) {
        el.pause();
        // Se ocultó la ruta a medio video (no lo pausó la persona): al volver, sigue cuando se vea.
        if (!cerrado.current) setEstado("espera");
      }
    };
  }, [reducido]);

  function alternar() {
    const el = ref.current;
    if (!el) return;
    if (estado === "reproduciendo") {
      cerrado.current = true;
      el.pause();
      setEstado("pausado");
      return;
    }
    if (el.ended) el.currentTime = 0;
    el.muted = true;
    el.play().catch(() => setEstado("pausado"));
  }

  const enMovimiento = estado === "reproduciendo";

  return (
    <div
      className={cx(
        "relative isolate overflow-hidden bg-[linear-gradient(135deg,#f4ede0,#fbeed2)]",
        className,
      )}
    >
      {reducido ? (
        <Image
          src={poster}
          alt=""
          fill
          loading="eager"
          sizes="(min-width: 1280px) 50vw, 100vw"
          className="object-cover"
        />
      ) : (
        <video
          ref={ref}
          src={src}
          poster={poster}
          muted
          playsInline
          preload="none"
          disablePictureInPicture
          aria-label={etiqueta}
          className="absolute inset-0 size-full object-cover"
        />
      )}
      {/* Etiqueta y botón juntos arriba a la izquierda: en los collages de la portada las
          tarjetas se montan sobre las esquinas de abajo y la de arriba a la derecha. */}
      <div className="absolute top-0 left-0 z-10 m-3 flex items-center gap-2">
        <span className="inline-flex h-6 items-center rounded-full bg-tinta/70 px-2.5 text-[12px] font-semibold text-hoja">
          Video ilustrativo
        </span>
        {!reducido && estado !== "espera" && (
          <button
            type="button"
            onClick={alternar}
            aria-label={enMovimiento ? "Pausar video" : "Reproducir video"}
            className="grid size-8 place-items-center rounded-full bg-hoja/85 text-tinta shadow-suave backdrop-blur-sm transition-colors duration-200 hover:bg-hoja focus-visible:outline-hoja! focus-visible:shadow-[0_0_0_8px_var(--color-tinta)]"
          >
            <Icono nombre={enMovimiento ? "pausa" : "reproducir"} tamano={16} />
          </button>
        )}
      </div>
    </div>
  );
}
