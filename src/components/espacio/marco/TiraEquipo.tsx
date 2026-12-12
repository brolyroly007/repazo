"use client";

import { useId, useState } from "react";
import { PASOS, type AgenteId, type Clase, type Paso } from "@/lib/tipos";
import { AGENTES, AGENTE_DEL_PASO } from "../../agentes";
import { ultimoDe } from "../../agentes-piezas";
import { ETIQUETA_PASO, type ResumenClase } from "../../estadoClase";
import { RetratoAgente } from "../../RetratoAgente";
import { Icono, cx, estiloBoton, plural } from "../../ui";
import { Equipo } from "../Equipo";

/*
 * Tira del equipo, solo bajo 1024 px: quién trabaja y qué pasó último, en una
 * fila. «Ver tu equipo» despliega ahí mismo el mismo <Equipo> de la columna derecha.
 * La frase va en hasta 2 líneas (en 1 quedaba «Te dejo el resumen de…», que no se entiende).
 * Bajo 640 el botón es solo la flecha (su nombre sigue siendo «Ver tu equipo · …»), para que
 * la tira ocupe una fila y el panel del paso suba.
 */

export function TiraEquipo({
  clase,
  activos,
  teToca,
  onIr,
  className,
}: {
  clase: Clase;
  activos: AgenteId[];
  teToca?: ResumenClase["teToca"];
  onIr?: (p: Paso) => void;
  className?: string;
}) {
  const [abierto, setAbierto] = useState(false);
  const idEquipo = useId();

  const ultimo = clase.actividad.at(-1);
  const ultimaDecision = [...clase.actividad].reverse().find((a) => a.tipo === "decision");
  const decisiones = clase.actividad.filter((a) => a.tipo === "decision").length;
  const pasoConError = PASOS.find((p) => clase.pasos[p] === "error");

  // La línea sigue el mismo orden que el chip de «Tu equipo»: quién trabaja, qué falló, qué te
  // toca y, si no, la última decisión. La cara es siempre la de quien habla en la línea.
  let caras: AgenteId[];
  let quien: string | null = null;
  let texto: string;
  let tono: "normal" | "fuerte" | "error" = "normal";
  if (activos.length) {
    const a = activos[0];
    caras = activos.slice(0, 3);
    quien = AGENTES[a].nombre;
    texto = ultimoDe(clase, a)?.msg ?? "Trabajando en tu clase.";
  } else if (pasoConError) {
    caras = [AGENTE_DEL_PASO[pasoConError]];
    texto = `Algo falló en «${ETIQUETA_PASO[pasoConError].largo}». Ábrelo para ver cómo seguir.`;
    tono = "error";
  } else if (teToca) {
    caras = [AGENTE_DEL_PASO[teToca.paso]];
    texto = teToca.titulo;
    tono = "fuerte";
  } else if (ultimaDecision) {
    caras = [ultimaDecision.agente];
    quien = AGENTES[ultimaDecision.agente].nombre;
    texto = ultimaDecision.msg;
  } else if (ultimo) {
    caras = [ultimo.agente];
    quien = AGENTES[ultimo.agente].nombre;
    texto = ultimo.msg;
  } else {
    caras = ["orquestador"];
    texto = "Aquí verás lo que hace tu equipo con tu clase.";
  }

  const ir = (p: Paso) => {
    setAbierto(false);
    onIr?.(p);
  };

  return (
    <div className={cx("mx-2 mt-3 sm:mx-4", className)}>
      {/* Teñida de petróleo (el color de las decisiones y de «Tu equipo»): así no quedan dos
          tarjetas blancas iguales apiladas bajo la cabecera, y se lee como el mismo equipo que
          se despliega debajo. */}
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 rounded-[20px] bg-[linear-gradient(115deg,var(--color-petroleo-suave)_0%,color-mix(in_oklab,var(--color-petroleo-suave)_55%,var(--color-hoja))_100%)] p-3 shadow-suave">
        <span aria-hidden className="flex -space-x-2.5 pl-0.5">
          {caras.map((a) => (
            <RetratoAgente
              key={a}
              id={a}
              tamano={32}
              encuadre="busto"
              className="ring-2 ring-hoja"
            />
          ))}
        </span>
        {/* Bajo 1024 la columna del equipo no se ve: esta línea es la que avisa del avance. */}
        <p
          aria-live="polite"
          className={cx(
            "line-clamp-2 min-w-0 text-[14px] leading-5",
            tono === "error"
              ? "font-semibold text-coral-oscuro"
              : tono === "fuerte"
                ? "font-semibold text-tinta"
                : "text-tinta-2",
          )}
        >
          {quien && <b className="font-semibold text-tinta">{quien}: </b>}
          {texto}
        </p>
        <button
          type="button"
          aria-expanded={abierto}
          aria-controls={idEquipo}
          onClick={() => setAbierto(!abierto)}
          className={cx(estiloBoton("secundario", "sm"), "max-sm:w-9 max-sm:px-0")}
        >
          <span className="max-sm:sr-only">
            {decisiones > 0 ? `Ver tu equipo · ${plural(decisiones, "decisión", "decisiones")}` : "Ver tu equipo"}
          </span>
          <Icono
            nombre="abajo"
            tamano={16}
            className={cx("transition-transform duration-200", abierto && "rotate-180")}
          />
        </button>
      </div>

      {/* Si el equipo pasa del 70 % de la pantalla, el corte se desvanece (y el pb-6 deja ver
          entero el final del marco cuando se llega abajo). */}
      <div
        id={idEquipo}
        hidden={!abierto}
        className="barra-fina mt-3 max-h-[70vh] overflow-y-auto rounded-marco pb-6 [mask-image:linear-gradient(to_bottom,#000_calc(100%-24px),transparent)]"
      >
        {abierto && <Equipo clase={clase} teToca={teToca} onIr={ir} />}
      </div>
    </div>
  );
}
