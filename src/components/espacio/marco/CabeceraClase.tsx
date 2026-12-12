"use client";

import type { ReactNode } from "react";
import { diasEntre, fechaLegible } from "@/lib/fechas";
import type { AgenteId, Clase, Paso } from "@/lib/tipos";
import { AGENTES, AGENTE_DEL_PASO } from "../../agentes";
import { useHoy } from "../../movimiento";
import { RetratoAgente } from "../../RetratoAgente";
import { textoSiguientePaso, type ResumenClase } from "../../estadoClase";
import { Cifra, Icono, Marco, Rotulo, cx, numeroEs } from "../../ui";

/*
 * Cabecera de la clase: marco teñido con el tono del agente del paso que se ve
 * (se funde en 0,6 s al cambiar de paso), el curso, el título, la fecha del examen y, a la
 * derecha, las cifras de la clase. Con `cargando` es la cabecera de «Abriendo tu clase».
 */

// En modo examen el riel se oculta: el marco ya no necesita el hueco inferior donde se apoya.
const PADDING =
  "mt-3 px-5 pt-5 pb-11 sm:mt-4 sm:px-8 sm:pt-8 sm:pb-14 xl:px-10 xl:pt-9 xl:pb-16 [.espacio:has([data-rindiendo])_&]:pb-7";

// Bajo 640 la cabecera solo lleva resultados (nota, temas flojos, sesiones): el examen ya está
// en la meta, quién trabaja en la tira del equipo y los temas en el material. Así el panel del
// paso aparece en la primera pantalla del celular.
const SOLO_DESDE_640 = "max-sm:hidden";

/** Oscuro de la nota según su rango (14+ salvia, 11+ mostaza, si no coral). */
function oscuroNota(n: number): string {
  if (n >= 14) return "var(--color-salvia-oscuro)";
  if (n >= 11) return "var(--color-mostaza-oscuro)";
  return "var(--color-coral-oscuro)";
}

/** «en 6 días» · «es mañana» · «es hoy» · «ya pasó». "" mientras no se sabe la fecha de hoy. */
function cuandoExamen(hoy: string, examen: string): { frase: string; dias: number | null } {
  if (!hoy || !/^\d{4}-\d{2}-\d{2}/.test(examen)) return { frase: "", dias: null };
  const dias = diasEntre(hoy, examen);
  const frase = dias < 0 ? "ya pasó" : dias === 0 ? "es hoy" : dias === 1 ? "es mañana" : `en ${dias} días`;
  return { frase, dias };
}

const CHIP_SIGUIENTE: Record<NonNullable<ResumenClase["siguientePaso"]>, string> = {
  listo_para_examen: "bg-salvia-fuerte text-hoja",
  un_refuerzo_mas: "bg-mostaza text-tinta",
  repasar_de_nuevo: "bg-coral-fuerte text-hoja",
};

export function CabeceraClase({
  clase,
  resumen,
  mostrada,
  activos = [],
  cargando,
}: {
  clase?: Clase;
  resumen?: ResumenClase;
  mostrada?: Paso;
  activos?: AgenteId[];
  cargando?: boolean;
}) {
  const hoy = useHoy();

  if (cargando || !clase || !resumen || !mostrada) {
    return (
      <Marco tono="var(--color-mostaza-suave)" className={PADDING} aria-busy="true">
        <Rotulo color="var(--color-tinta-2)">
          <span aria-hidden>&nbsp;</span>
        </Rotulo>
        <h1 className="titulo mt-2 max-w-[24ch] text-clase text-tinta-2">Abriendo tu clase</h1>
        <p aria-hidden className="mt-3 text-[15px] leading-[22px]">
          &nbsp;
        </p>
      </Marco>
    );
  }

  const tono = AGENTES[AGENTE_DEL_PASO[mostrada]].suave;
  const sinTitulo = !clase.titulo?.trim() && !clase.analisis?.titulo_clase?.trim();
  const capturaEnCurso = clase.pasos.captura === "en_curso";
  const capturaConError = clase.pasos.captura === "error";

  let titulo = resumen.titulo;
  let meta: ReactNode;
  const { frase, dias } = cuandoExamen(hoy, clase.fechaExamen);

  if (capturaConError) {
    if (sinTitulo) titulo = "No pudimos leer tu clase";
    meta = <p className="text-[15px] font-semibold leading-[22px] text-coral-oscuro">Revisa el paso 1.</p>;
  } else if (capturaEnCurso && sinTitulo) {
    titulo = "Preparando tu clase";
    meta = <p className="text-[15px] leading-[22px] text-tinta-2">El Orquestador la lee apenas esté en texto.</p>;
  } else {
    meta = (
      <p className="flex min-w-0 items-start gap-2 text-[15px] leading-[22px] text-tinta-2">
        <Icono nombre="calendario" tamano={16} className="mt-[3px]" />
        <span>
          Examen el {fechaLegible(clase.fechaExamen)}
          {frase && (
            <>
              <span aria-hidden> · </span>
              <span className="sr-only">, </span>
              <b className="font-semibold text-tinta">{frase}</b>
            </>
          )}
        </span>
      </p>
    );
  }

  const siguiente = resumen.siguientePaso;

  return (
    <Marco tono={tono} className={PADDING}>
      <div className="grid gap-4 sm:gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-10">
        <div className="min-w-0">
          <Rotulo color="var(--color-tinta-2)">{resumen.curso}</Rotulo>
          {/* tabIndex -1: Espacio le pasa el foco al entrar desde «Tus clases» (sin contorno: no es un control). */}
          <h1 tabIndex={-1} className="titulo mt-2 max-w-[24ch] text-clase text-tinta outline-none!">
            {titulo}
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2.5">
            {meta}
            {siguiente && (
              <span
                className={cx(
                  "inline-flex h-8 shrink-0 animate-pop items-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold leading-none shadow-suave",
                  CHIP_SIGUIENTE[siguiente],
                )}
              >
                {siguiente === "listo_para_examen" && <Icono nombre="check" tamano={15} />}
                {textoSiguientePaso(siguiente)}
              </span>
            )}
          </div>
        </div>

        <Cifras clase={clase} resumen={resumen} activos={activos} dias={dias} />
      </div>
    </Marco>
  );
}

/* ---------- Cifras de la clase ---------- */

/*
 * Las cifras de la clase van en 34 px desde 640 (22 en el celular): la cosa más grande de la
 * pantalla es la del panel (la nota, el anillo, el titular), no estas. Sin «—»: una ranura sin
 * dato no se muestra.
 */
function Cifras({
  clase,
  resumen: r,
  activos,
  dias,
}: {
  clase: Clase;
  resumen: ResumenClase;
  activos: AgenteId[];
  dias: number | null;
}) {
  const ranuras: ReactNode[] = [];
  let enCelular = 0;

  // Nota
  if (r.notaSimulacro !== undefined && r.notaReevaluacion !== undefined) {
    const antes = numeroEs(r.notaSimulacro);
    const ahora = numeroEs(r.notaReevaluacion);
    enCelular++;
    ranuras.push(
      <Cifra
        key={`nota-${antes}-${ahora}`}
        className="animate-pop"
        antes={antes}
        valor={ahora}
        unidad="/20"
        tono="var(--color-salvia-oscuro)"
        etiqueta="tu nota"
      />,
    );
  } else if (r.notaSimulacro !== undefined) {
    const nota = numeroEs(r.notaSimulacro);
    enCelular++;
    ranuras.push(
      <Cifra
        key={`nota-${nota}`}
        className="animate-pop"
        valor={nota}
        unidad="/20"
        tono={oscuroNota(r.notaSimulacro)}
        etiqueta="tu nota"
      />,
    );
  } else if (activos.length > 0) {
    ranuras.push(
      <Cifra
        key={`activos-${activos.join("-")}`}
        className={cx("animate-pop", SOLO_DESDE_640)}
        valor={
          // align-top: sin él, la línea toma la base del retrato y la cifra baja 5 px respecto de las otras.
          <span className="inline-flex h-[1em] items-center gap-2.5 align-top">
            <span aria-hidden className="flex -space-x-2">
              {activos.slice(0, 3).map((a) => (
                <RetratoAgente key={a} id={a} tamano={26} className="ring-2 ring-hoja" />
              ))}
            </span>
            {activos.length}
          </span>
        }
        etiqueta="trabajando ahora"
      />,
    );
  }

  // Temas flojos
  if (r.flojosAntes !== undefined && r.flojosAhora !== undefined) {
    enCelular++;
    ranuras.push(
      <Cifra
        key={`flojos-${r.flojosAntes}-${r.flojosAhora}`}
        className="animate-pop"
        antes={r.flojosAntes}
        valor={r.flojosAhora}
        tono={r.flojosAhora > 0 ? "var(--color-coral-oscuro)" : "var(--color-salvia-oscuro)"}
        etiqueta="temas flojos"
      />,
    );
  } else if (r.flojosAntes !== undefined) {
    enCelular++;
    ranuras.push(
      <Cifra
        key={`flojos-${r.flojosAntes}`}
        className="animate-pop"
        valor={r.flojosAntes}
        tono={r.flojosAntes > 0 ? "var(--color-coral-oscuro)" : "var(--color-salvia-oscuro)"}
        etiqueta={r.flojosAntes === 1 ? "tema flojo" : "temas flojos"}
      />,
    );
  } else if (clase.analisis?.temas.length) {
    const n = clase.analisis.temas.length;
    ranuras.push(
      <Cifra
        key={`temas-${n}`}
        className={cx("animate-pop", SOLO_DESDE_640)}
        valor={n}
        etiqueta={n === 1 ? "tema en tu clase" : "temas en tu clase"}
      />,
    );
  }

  // Repaso
  if (r.sesiones) {
    enCelular++;
    ranuras.push(
      <Cifra
        key={`repaso-${r.sesiones.hechas}-${r.sesiones.total}`}
        className="animate-pop"
        valor={r.sesiones.hechas}
        unidad={`/${r.sesiones.total}`}
        punto="var(--color-rosa)"
        etiqueta={r.sesiones.total === 1 ? "sesión hecha" : "sesiones hechas"}
      />,
    );
  }

  // Examen
  if (dias !== null) {
    const valor = dias < 0 ? "ya pasó" : dias === 0 ? "hoy" : dias === 1 ? "mañana" : String(dias);
    ranuras.push(
      <Cifra
        key={`examen-${valor}`}
        className={cx("animate-pop", SOLO_DESDE_640)}
        valor={valor}
        unidad={dias > 1 ? "\u00a0días" : undefined}
        etiqueta={dias < 0 ? "tu examen" : dias <= 1 ? "es tu examen" : "para tu examen"}
      />,
    );
  }

  if (!ranuras.length) return null;
  return (
    <div
      className={cx(
        "oculto-en-examen flex flex-wrap gap-x-6 gap-y-3 sm:gap-x-10 sm:gap-y-5 lg:justify-end",
        "[&_.cifra]:text-cifra-s sm:[&_.cifra]:text-cifra-m",
        !enCelular && SOLO_DESDE_640,
      )}
    >
      {ranuras}
    </div>
  );
}
