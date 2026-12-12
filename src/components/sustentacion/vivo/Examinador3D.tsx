"use client";

import { useEffect, useRef, useState } from "react";
import "./examinador3d.css";

/*
 * El Examinador en 3D: una foto renderizada en Blender que se mueve en el navegador (WebGL). La cabeza,
 * los ojos y las cejas los decide `vida.js`; `caraViva.js` dibuja cada cuadro corriendo los puntos de la
 * foto según su profundidad. La boca sigue lo que dice (`boca()` devuelve 0 cerrada … 6 «u»).
 * Sin WebGL, o con «reducir movimiento», queda la foto con parpadeo y bocas por capas.
 */

export type NivelSustentacion = "basico" | "intermedio" | "avanzado";

export const EXAMINADORES: Record<
  NivelSustentacion,
  { nombre: string; titulo: string; el: string; rasgo: string; cara: string }
> = {
  basico: { nombre: "Lucía Paredes", titulo: "Prof.", el: "la profesora", rasgo: "Cálida", cara: "/examinador/lucia-paredes-cara-192.webp" },
  intermedio: { nombre: "Andrés Salazar", titulo: "Prof.", el: "el profesor", rasgo: "Sereno", cara: "/examinador/andres-salazar-cara-192.webp" },
  avanzado: { nombre: "Ricardo Torres", titulo: "Prof.", el: "el profesor", rasgo: "Exigente", cara: "/examinador/ricardo-torres-cara-192.webp" },
};

type Caja = [number, number, number, number];
interface DatosVida {
  pivote: [number, number];
  metros: [number, number];
  rangoZ: number;
  miradas: Record<string, string>;
  capas: Record<string, Caja>;
}

const MIRADAS = { abajoIzq: "mira1", izq: "mira2", der: "mira3", arribaDer: "mira4", abajoDer: "mira5" };
const VIDA_COMUN = { pivote: [0.5, 0.508] as [number, number], metros: [0.654, 0.3679] as [number, number], rangoZ: 0.4, miradas: MIRADAS };

const FOTOS: Record<NivelSustentacion, { base: string; vida: DatosVida }> = {
  basico: {
    base: "/examinador/lucia-paredes",
    vida: { ...VIDA_COMUN, capas: { ojos1: [0.3885, 0.3324, 0.5984, 0.4657] as Caja, ojos2: [0.388, 0.3324, 0.5984, 0.4657] as Caja, boca1: [0.3745, 0.4898, 0.6214, 0.8463] as Caja, boca2: [0.374, 0.4815, 0.6219, 0.8463] as Caja, boca3: [0.3745, 0.4787, 0.6214, 0.8463] as Caja, boca4: [0.374, 0.4787, 0.6214, 0.8463] as Caja, boca5: [0.3745, 0.4787, 0.6208, 0.8463] as Caja, boca6: [0.375, 0.4787, 0.6208, 0.8463] as Caja, sonrisa: [0.4068, 0.4787, 0.5802, 0.6556] as Caja, cejas1: [0.3688, 0.2926, 0.6094, 0.4] as Caja, cejas2: [0.3682, 0.2926, 0.6094, 0.4] as Caja, cejas3: [0.3672, 0.2815, 0.6141, 0.4028] as Caja, mira1: [0.3891, 0.3324, 0.5865, 0.4648] as Caja, mira2: [0.3974, 0.3426, 0.5771, 0.4509] as Caja, mira3: [0.4005, 0.3426, 0.5818, 0.4509] as Caja, mira4: [0.3896, 0.3333, 0.5833, 0.4556] as Caja, mira5: [0.3891, 0.3324, 0.5922, 0.4639] as Caja, ceja1: [0.3688, 0.2796, 0.6141, 0.4028] as Caja, aprieta: [0.4177, 0.4972, 0.5698, 0.7139] as Caja, entrecierra: [0.3885, 0.3324, 0.5969, 0.4657] as Caja, sorpresa: [0.3672, 0.2787, 0.6141, 0.4657] } },
  },
  intermedio: {
    base: "/examinador/andres-salazar",
    vida: { ...VIDA_COMUN, capas: { ojos1: [0.412, 0.3306, 0.6057, 0.4583] as Caja, ojos2: [0.4109, 0.3306, 0.6062, 0.4583] as Caja, boca1: [0.3698, 0.4907, 0.626, 0.837] as Caja, boca2: [0.3688, 0.4824, 0.6292, 0.838] as Caja, boca3: [0.3693, 0.4796, 0.6281, 0.838] as Caja, boca4: [0.3693, 0.4796, 0.6266, 0.838] as Caja, boca5: [0.3729, 0.4796, 0.6255, 0.8352] as Caja, boca6: [0.3703, 0.4796, 0.6255, 0.8352] as Caja, sonrisa: [0.4245, 0.4796, 0.5927, 0.6528] as Caja, cejas1: [0.3865, 0.288, 0.6276, 0.3917] as Caja, cejas2: [0.3859, 0.288, 0.6276, 0.3917] as Caja, cejas3: [0.3828, 0.2787, 0.6286, 0.3935] as Caja, mira1: [0.412, 0.3324, 0.6052, 0.4574] as Caja, mira2: [0.4167, 0.3407, 0.5948, 0.4463] as Caja, mira3: [0.4224, 0.3389, 0.5984, 0.45] as Caja, mira4: [0.412, 0.3333, 0.6047, 0.4519] as Caja, mira5: [0.412, 0.3324, 0.6052, 0.4583] as Caja, ceja1: [0.3849, 0.2852, 0.6286, 0.3935] as Caja, aprieta: [0.4328, 0.4907, 0.5818, 0.6907] as Caja, entrecierra: [0.412, 0.3324, 0.6047, 0.4583] as Caja, sorpresa: [0.3828, 0.2778, 0.6286, 0.4556] } },
  },
  avanzado: {
    base: "/examinador/ricardo-torres",
    vida: { ...VIDA_COMUN, capas: { ojos1: [0.4161, 0.3269, 0.6115, 0.4574] as Caja, ojos2: [0.4151, 0.3269, 0.6115, 0.4574] as Caja, boca1: [0.3667, 0.4898, 0.6365, 0.8667] as Caja, boca2: [0.3667, 0.4907, 0.6365, 0.8667] as Caja, boca3: [0.3667, 0.475, 0.6365, 0.8667] as Caja, boca4: [0.3667, 0.475, 0.6359, 0.8667] as Caja, boca5: [0.3651, 0.475, 0.6359, 0.8667] as Caja, boca6: [0.3656, 0.475, 0.6359, 0.8667] as Caja, sonrisa: [0.3849, 0.475, 0.6312, 0.7806] as Caja, cejas1: [0.3917, 0.2898, 0.6224, 0.3917] as Caja, cejas2: [0.3917, 0.2898, 0.6276, 0.3917] as Caja, cejas3: [0.3849, 0.2815, 0.6286, 0.3935] as Caja, mira1: [0.4177, 0.3269, 0.6094, 0.4574] as Caja, mira2: [0.4224, 0.3269, 0.5984, 0.4463] as Caja, mira3: [0.426, 0.3269, 0.601, 0.4463] as Caja, mira4: [0.4182, 0.3306, 0.6078, 0.4481] as Caja, mira5: [0.4177, 0.3287, 0.6094, 0.4574] as Caja, ceja1: [0.3849, 0.2861, 0.6286, 0.3935] as Caja, aprieta: [0.4312, 0.475, 0.5938, 0.7722] as Caja, entrecierra: [0.4172, 0.3269, 0.6099, 0.4574] as Caja, sorpresa: [0.3849, 0.2796, 0.6292, 0.4537] } },
  },
};

const EXTRAS = ["boca1", "boca2", "boca3", "boca4", "boca5", "boca6", "cejas3", "sonrisa", "ceja1", "aprieta", "entrecierra", "sorpresa"];
const RITMO = "142053104620"; // la boca cuando no hay texto que seguir: 0,12 s por paso
const RESPALDO = [0, 1, 2, 3, 1, 1, 3]; // sin dibujo vivo hay tres bocas
const MODO: Record<string, string> = { hablando: "habla", escuchando: "escucha", pensando: "piensa" };

const pocoMovimiento = () =>
  typeof window === "undefined" ||
  !window.requestAnimationFrame ||
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

const fuentes = (base: string, sufijo: string) => ({
  src: `${base}${sufijo}-960.webp`,
  srcSet: `${base}${sufijo}-640.webp 640w, ${base}${sufijo}-960.webp 960w, ${base}${sufijo}-1600.webp 1600w`,
  sizes: "(max-width: 700px) 94vw, 720px",
  width: 1600,
  height: 900,
  decoding: "async" as const,
  draggable: false,
});

interface Cara {
  dibujar(pose: unknown, ceno: number): boolean;
  destruir(): void;
}
interface Motor {
  paso(dt: number, e: { modo: string; boca: number; oye: number; ceno: number }): unknown;
}

/** Cada examinador se arma de nuevo al cambiar de nivel (sus imágenes y medidas son otras). */
export function Examinador3D(props: Parameters<typeof Camara>[0]) {
  return <Camara key={props.nivel} {...props} />;
}

function Camara({
  nivel,
  hablando,
  boca,
  estado,
  className = "",
}: {
  nivel: NivelSustentacion;
  hablando: boolean;
  boca?: () => number;
  estado?: "hablando" | "escuchando" | "pensando";
  className?: string;
}) {
  const foto = FOTOS[nivel];
  const lienzo = useRef<HTMLCanvasElement>(null);
  const [vida, setVida] = useState<"probando" | "viva" | "no">("probando");
  const ahora = useRef({ hablando, boca, estado });
  useEffect(() => {
    ahora.current = { hablando, boca, estado };
  });

  useEffect(() => {
    if (pocoMovimiento()) {
      queueMicrotask(() => setVida("no"));
      return;
    }
    const el = lienzo.current;
    let cortado = false;
    let cara: Cara | null = null;
    let id = 0;
    let antes = 0;
    Promise.all([import("./caraViva"), import("./vida")])
      .then(async ([c, v]) => {
        if (cortado || !el) return;
        const hecha: Cara = await c.crearCaraViva(el, {
          base: foto.base,
          ancho: c.anchoPara(el),
          datos: foto.vida,
          miradas: foto.vida.miradas,
          extras: EXTRAS as never[],
        });
        if (cortado) {
          hecha.destruir();
          return;
        }
        cara = hecha;
        const motor: Motor = v.crearVida({
          semilla: Math.floor(Math.random() * 1e6) + 1,
          miradas: Object.keys(foto.vida.miradas),
        });
        let primero = true;
        let forma = 0;
        let desde = 0;
        const cuadro = (t: number) => {
          id = window.requestAnimationFrame(cuadro);
          const dt = antes ? (t - antes) / 1000 : 0;
          antes = t;
          const e = ahora.current;
          const modo = (e.estado && MODO[e.estado]) || (e.hablando ? "habla" : "espera");
          let pide = 0;
          if (e.hablando) {
            if (typeof e.boca === "function") {
              try {
                pide = e.boca() | 0;
              } catch {
                pide = 0;
              }
            } else pide = Number(RITMO[Math.floor(t / 120) % RITMO.length]);
          }
          if (pide !== forma && t - desde > 55) {
            forma = pide;
            desde = t;
          }
          if (!cara || !cara.dibujar(motor.paso(dt, { modo, boca: forma, oye: 0, ceno: 0 }), 0)) {
            window.cancelAnimationFrame(id);
            setVida("no");
            return;
          }
          if (primero) {
            primero = false;
            setVida("viva");
          }
        };
        id = window.requestAnimationFrame(cuadro);
      })
      .catch(() => {
        if (!cortado) setVida("no");
      });
    return () => {
      cortado = true;
      window.cancelAnimationFrame(id);
      cara?.destruir();
    };
  }, [foto]);

  // Sin dibujo vivo: capas de boca que siguen `boca()` cuadro a cuadro.
  const capas = useRef<(HTMLImageElement | null)[]>([]);
  const sigue = vida === "no" && hablando && typeof boca === "function";
  useEffect(() => {
    if (!sigue || pocoMovimiento()) return;
    const imgs = capas.current;
    let id = 0;
    let actual = -1;
    let desde = 0;
    const paso = (t: number) => {
      let forma = 0;
      try {
        forma = RESPALDO[ahora.current.boca?.() ?? 0] ?? 0;
      } catch {
        forma = 0;
      }
      if (forma !== actual && t - desde > 55) {
        actual = forma;
        desde = t;
        imgs.forEach((img, i) => {
          if (img) img.style.opacity = i + 1 === forma ? "1" : "0";
        });
      }
      id = window.requestAnimationFrame(paso);
    };
    id = window.requestAnimationFrame(paso);
    return () => {
      window.cancelAnimationFrame(id);
      imgs.forEach((img) => {
        if (img) img.style.opacity = "";
      });
    };
  }, [sigue]);

  const habla = hablando && !sigue ? " ex-habla" : "";
  return (
    <div className={`ex-camara ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="ex-foto" alt="" aria-hidden {...fuentes(foto.base, "")} loading="eager" />
      <canvas ref={lienzo} className={`ex-foto ex-lienzo${vida === "viva" ? " ex-on" : ""}`} aria-hidden />
      {vida === "no" && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ex-foto ex-capa ex-ojo1" alt="" aria-hidden {...fuentes(foto.base, "-ojos1")} loading="lazy" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="ex-foto ex-capa ex-ojo2" alt="" aria-hidden {...fuentes(foto.base, "-ojos2")} loading="lazy" />
          {["boca1", "boca2", "boca3"].map((nombre, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={nombre}
              ref={(img) => {
                capas.current[i] = img;
              }}
              className={`ex-foto ex-capa ex-b${i + 1}${habla}`}
              alt=""
              aria-hidden
              {...fuentes(foto.base, `-${nombre}`)}
              loading="lazy"
            />
          ))}
        </>
      )}
    </div>
  );
}
