"use client";

import { reintentar } from "@/lib/cliente/conductor";
import type { Clase, Paso } from "@/lib/tipos";
import { fraccionDe, ultimoDe } from "../../agentes-piezas";
import { RetratoAgente } from "../../RetratoAgente";
import { AnilloAvance, Boton, Icono, Rotulo, cx, plural } from "../../ui";

/*
 * Aviso del simulacro dentro del material (§9.2): bloque pizarra que se monta sobre el borde de
 * la cabecera. Se muestra mientras el simulacro no se haya rendido. Reemplaza al banner morado de antes.
 */

const LUZ_CIELO = "radial-gradient(60% 90% at 100% 0%, rgb(61 143 209 / .35), transparent 70%)";

export function AvisoSimulacro({
  clase,
  onIr,
  className,
}: {
  clase: Clase;
  onIr: (p: Paso) => void;
  className?: string;
}) {
  const examen = clase.examen;
  const fallo = !examen && clase.pasos.simulacro === "error";
  const ultimo = ultimoDe(clase, "examinador");
  const frac = !examen && !fallo ? fraccionDe(ultimo?.msg) : null;

  let rotulo: string;
  let titulo: string;
  let detalle: string | null;
  if (examen) {
    const desarrollo = examen.preguntas.filter((p) => p.tipo === "desarrollo").length;
    rotulo = "Simulacro listo";
    titulo = "Tu simulacro está listo";
    detalle = [
      plural(examen.preguntas.length, "pregunta", "preguntas"),
      plural(examen.minutos, "minuto", "minutos"),
      desarrollo > 0 && `${desarrollo} de desarrollo`,
    ]
      .filter((t): t is string => !!t)
      // Cada dato se queda entero en su línea («3 de desarrollo» no se parte): solo se corta en « · ».
      .map((t) => t.replace(/ /g, " "))
      .join(" · ");
  } else if (fallo) {
    rotulo = "Simulacro";
    titulo = "No se pudo armar tu simulacro";
    detalle = clase.errores.simulacro ?? "El Examinador tuvo un problema al armar tus preguntas.";
  } else {
    rotulo = "Simulacro";
    titulo = "El Examinador está armando tu simulacro";
    detalle = ultimo?.msg ?? "Arma preguntas de cada tema de tu clase.";
  }

  return (
    <section
      aria-label="Tu simulacro"
      className={cx(
        "sobre-oscuro grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-5 rounded-marco bg-pizarra p-5 text-hoja shadow-flotante sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:gap-x-6 sm:p-7",
        className,
      )}
      style={{ backgroundImage: LUZ_CIELO }}
    >
      <RetratoAgente
        id="examinador"
        forma="cuadro"
        tamano={72}
        error={fallo}
        className="ring-2 ring-hoja/25"
      />

      <div className="min-w-0">
        <Rotulo color="var(--color-pizarra-suave)">{rotulo}</Rotulo>
        <h3
          className={cx(
            "titulo mt-1 text-hoja",
            // El aviso grande es el de «listo» (lo que toca hacer); las esperas van un punto más chicas.
            examen ? "text-panel" : "text-tarjeta sm:text-[24px] sm:leading-[30px]",
          )}
        >
          {titulo}
        </h3>
        {/* La región «viva» queda fija; lo que cambia es el párrafo de adentro (así se anuncia). */}
        <div aria-live={examen ? undefined : "polite"}>
          {detalle && (
            <p
              key={detalle}
              className={cx(
                "mt-1.5 text-[15px] leading-[22px] text-pizarra-suave",
                !examen && !fallo && "animate-aparecer",
              )}
            >
              {detalle}
            </p>
          )}
        </div>
      </div>

      {(examen || fallo || frac) && (
        <div
          className={cx(
            "flex sm:col-span-1 sm:col-start-auto sm:justify-end",
            examen ? "col-span-2" : "col-start-2",
          )}
        >
          {examen ? (
            <Boton variante="acento" tamano="lg" onClick={() => onIr("simulacro")} className="w-full sm:w-auto">
              Empezar simulacro <Icono nombre="flecha" />
            </Boton>
          ) : fallo ? (
            <Boton variante="claro" tamano="md" onClick={() => void reintentar(clase.id, "simulacro")}>
              <Icono nombre="reintentar" /> Reintentar
            </Boton>
          ) : frac ? (
            <AnilloAvance
              valor={frac.hecho / frac.total}
              etiqueta={`Pregunta ${frac.hecho} de ${frac.total}`}
              tamano={44}
              grosor={5}
              color="var(--color-hoja)"
              fondo="var(--color-pizarra-oscuro)"
            >
              <span className="cifra text-[11px] text-hoja">
                {frac.hecho}/{frac.total}
              </span>
            </AnilloAvance>
          ) : null}
        </div>
      )}
    </section>
  );
}
