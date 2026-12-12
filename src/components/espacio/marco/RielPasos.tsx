"use client";

import { fechaLegible } from "@/lib/fechas";
import { PASOS, type Clase, type EstadoPaso, type Paso } from "@/lib/tipos";
import { AGENTES, AGENTE_DEL_PASO } from "../../agentes";
import { fraccionDe, ultimoDe } from "../../agentes-piezas";
import { ETIQUETA_PASO, type ResumenClase } from "../../estadoClase";
import { RetratoAgente } from "../../RetratoAgente";
import { Tarjeta, cx } from "../../ui";

/*
 * Riel de pasos: la tarjeta que flota sobre el borde de la cabecera de la clase.
 * Seis <button> en el orden de PASOS (el script de capturas los usa) y, al final, la meta
 * «Examen · jue 17», que no es botón. Nunca hace scroll horizontal:
 * ≥1280 en fila con la meta · 1024–1279 seis columnas con el retrato al lado (etiqueta 14 y
 * dato 12) · 640–1023 seis columnas con el retrato arriba (etiqueta 13; dato 12 desde 768) ·
 * <640 rejilla de 3×2 baja (retrato y etiqueta corta).
 * Las esquinas van concéntricas: tarjeta 20/26 px con botones 14/20 px, y píldoras desde 1024.
 */

const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** "2026-12-17" → "jue 17". */
function fechaCorta(fecha: string): string {
  if (!/^\d{4}-\d{2}-\d{2}/.test(fecha)) return "";
  const d = new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10)));
  return `${DIAS_CORTOS[d.getUTCDay()]} ${d.getUTCDate()}`;
}

/** «14/20» → «14 de 20»; lo demás, tal cual y en minúscula. */
function datoEnFrase(dato: string): string {
  return dato.replace(/(\d+(?:,\d+)?)\/(\d+)/, "$1 de $2").toLocaleLowerCase("es");
}

/** Datos que son una palabra de estado (no una cifra): van en el oscuro del agente. */
const DATO_PALABRA = new Set(["Por rendir", "Revisar", "Trabajando"]);

function etiquetaAccesible(i: number, paso: Paso, estado: EstadoPaso, dato: string, avance: string | null): string {
  const nombre = `${i + 1}. ${ETIQUETA_PASO[paso].largo}`;
  if (estado === "error") return `${nombre}: tuvo un problema`;
  if (estado === "en_curso") return `${nombre}: trabajando${avance ? `, ${avance}` : ""}`;
  if (estado === "listo") {
    const extra = dato && dato !== "Listo" && dato !== "Lista" ? `, ${datoEnFrase(dato)}` : "";
    // «paso listo»: «Tu clase: listo» o «Reevaluación: listo» no concuerdan.
    return `${nombre}: paso listo${extra}`;
  }
  return `${nombre}: ${dato === "Por rendir" ? "por rendir" : "por hacer"}`;
}

export function RielPasos({
  clase,
  resumen,
  mostrada,
  onIr,
  className,
}: {
  clase?: Clase;
  resumen?: ResumenClase;
  mostrada?: Paso;
  onIr?: (p: Paso) => void;
  className?: string;
}) {
  const cargando = !clase || !resumen;
  const cierra = resumen?.siguientePaso === "listo_para_examen";
  const fecha = clase ? fechaCorta(clase.fechaExamen) : "";

  return (
    <Tarjeta
      className={cx(
        "relative z-20 mx-2 -mt-7 rounded-[20px] p-1.5 sm:mx-4 sm:rounded-[26px] lg:sticky lg:top-16 lg:rounded-full",
        className,
      )}
    >
      <nav aria-label="Pasos">
        <ol className="grid grid-cols-3 gap-1 sm:grid-cols-6 sm:gap-0.5 xl:flex xl:items-center xl:gap-1">
          {PASOS.map((p, i) => {
            const agente = AGENTE_DEL_PASO[p];
            const a = AGENTES[agente];
            const estado: EstadoPaso = cargando ? "pendiente" : clase.pasos[p];
            const dato = cargando ? "Por hacer" : resumen.datoPaso[p];
            const activa = !cargando && p === mostrada;
            const frac = estado === "en_curso" && clase ? fraccionDe(ultimoDe(clase, agente)?.msg) : null;
            const avance = frac ? `${frac.hecho} de ${frac.total}` : null;
            const porRendir = dato === "Por rendir";
            const resaltar = DATO_PALABRA.has(dato);
            return (
              <li key={p} className="min-w-0 xl:flex-1">
                <button
                  type="button"
                  disabled={cargando}
                  onClick={() => onIr?.(p)}
                  aria-current={activa ? "step" : undefined}
                  aria-label={etiquetaAccesible(i, p, estado, dato, avance)}
                  className={cx(
                    "group flex w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[14px] px-1 text-center",
                    "h-12 sm:h-[72px] sm:rounded-[20px] lg:h-14 lg:flex-row lg:justify-start lg:gap-2.5 lg:rounded-full lg:px-3 lg:text-left",
                    "transition-[background-color,color] duration-200 ease-salida disabled:cursor-default",
                    activa ? "" : "text-tinta-2 hover:bg-papel-2 hover:text-tinta",
                  )}
                  style={activa ? { background: a.suave, color: a.oscuro } : undefined}
                >
                  <RetratoAgente
                    id={agente}
                    tamano={28}
                    encuadre="cara"
                    apagado={estado === "pendiente" && !porRendir}
                    activo={estado === "en_curso"}
                    progreso={frac ? frac.hecho / frac.total : null}
                    listo={estado === "listo"}
                    error={estado === "error"}
                    className="shrink-0"
                  />
                  <span className="flex min-w-0 max-w-full flex-col items-center lg:items-start">
                    <span
                      className={cx(
                        "max-w-full truncate text-[12px] leading-[14px] sm:text-[13px] sm:leading-4 lg:text-[14px] lg:leading-[18px] xl:text-[15px]",
                        activa ? "font-semibold" : "font-medium",
                      )}
                    >
                      <span className="xl:hidden">{ETIQUETA_PASO[p].corto}</span>
                      <span className="hidden xl:inline">{ETIQUETA_PASO[p].largo}</span>
                    </span>
                    <span
                      aria-hidden
                      className={cx(
                        "hidden max-w-full truncate text-[12px] leading-[14px] md:block lg:mt-0.5",
                        resaltar ? "font-semibold" : activa ? "text-gris" : "text-gris-2",
                      )}
                      style={resaltar ? { color: a.oscuro } : undefined}
                    >
                      {dato}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
          {/* pr-1: el anillo mostaza (3 px + 2 de separación) no toca el borde de la tarjeta */}
          <li className="hidden shrink-0 pr-1 xl:block">
            <p
              key={cierra ? "cierra" : "abierta"}
              className={cx(
                "flex h-11 items-center gap-2 rounded-full bg-tinta px-4 text-hoja",
                cierra && "animate-pop ring-[3px] ring-mostaza ring-offset-2 ring-offset-hoja",
              )}
            >
              <span aria-hidden className="text-[13px] font-bold leading-none">
                Examen
              </span>
              <span aria-hidden className="text-[13px] leading-none text-sobre-tinta-2">
                {fecha || "—"}
              </span>
              <span className="sr-only">
                {clase ? `Tu examen: ${fechaLegible(clase.fechaExamen)}` : "Tu examen"}
              </span>
            </p>
          </li>
        </ol>
      </nav>
    </Tarjeta>
  );
}
