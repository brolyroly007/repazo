"use client";

import type { CSSProperties, ReactNode } from "react";
import { dominioAntes } from "@/lib/cliente/conductor";
import { ZONA_POR_DEFECTO, ahoraEn, fechaHoraCorta, fechaLegible } from "@/lib/fechas";
import type { Ajuste } from "@/lib/esquemas";
import type { Clase, Intento, Paso } from "@/lib/tipos";
import { RetratoAgente } from "../../RetratoAgente";
import { TarjetaDecision } from "../../agentes-piezas";
import { resumenClase, textoSiguientePaso } from "../../estadoClase";
import { Subrayado } from "../../marca";
import { Aparecer, Contador, Sello } from "../../movimiento";
import { Barra, BarraDoble, Boton, Icono, Marco, Rotulo, Tarjeta, cx, numeroEs, plural } from "../../ui";
import { LineaNodos, type Nodo } from "./PlanPropuesto";
import { AnilloNota, COMPOSICION_NOTA, claseCifraAnillo, nombreTema, porcentaje, sinCortes } from "./ResultadoSimulacro";

/*
 * Cierre del ciclo. Sin confeti: todo son eventos de una sola vez y en orden.
 * El anillo se llena y el contador sube (1,2 s) → el subrayado se dibuja (desde 900 ms)
 * → el sello se estampa (1,4 s).
 * La nota sale una sola vez en grande (el anillo): el sello lleva un visto (o «+1» si toca
 * un refuerzo) y «Tu ciclo completo» es solo la línea de hitos, sin repetir las cifras.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string>;
type Siguiente = Ajuste["siguiente_paso"];

const VARIANTES: Record<
  Siguiente,
  {
    bloque: string;
    luz: string;
    oscuro: boolean;
    /** Texto principal y secundario sobre el bloque. */
    texto: string;
    suave: string;
    anillo: string;
    pista: string;
    sello: string;
    /** Centro del sello: sin centro lleva un visto. */
    selloCentro?: string;
    selloFondo: string;
  }
> = {
  listo_para_examen: {
    bloque: "bg-salvia-fuerte text-hoja",
    luz: "radial-gradient(50% 70% at 100% 0%, rgb(79 166 122 / .55), transparent 70%), radial-gradient(60% 70% at 0% 100%, rgb(15 69 65 / .28), transparent 70%)",
    oscuro: true,
    texto: "var(--color-hoja)",
    suave: "var(--color-salvia-suave)",
    anillo: "var(--color-hoja)",
    pista: "rgb(255 255 255 / .18)",
    sello: "TODO LISTO PARA EL EXAMEN · ",
    selloFondo: "var(--color-salvia-fuerte)",
  },
  un_refuerzo_mas: {
    bloque: "bg-mostaza text-tinta",
    luz: "radial-gradient(50% 70% at 100% 0%, rgb(255 253 249 / .35), transparent 70%), radial-gradient(60% 70% at 0% 100%, rgb(138 90 0 / .18), transparent 70%)",
    oscuro: false,
    texto: "var(--color-tinta)",
    suave: "var(--color-tinta-2)",
    anillo: "var(--color-tinta)",
    pista: "rgb(30 26 22 / .14)",
    sello: "UN REFUERZO MÁS · REPAZO · ",
    selloCentro: "+1",
    selloFondo: "var(--color-mostaza)",
  },
  repasar_de_nuevo: {
    bloque: "bg-coral-fuerte text-hoja",
    luz: "radial-gradient(50% 70% at 100% 0%, rgb(239 111 87 / .55), transparent 70%), radial-gradient(60% 70% at 0% 100%, rgb(110 30 18 / .25), transparent 70%)",
    oscuro: true,
    texto: "var(--color-hoja)",
    suave: "var(--color-hoja)",
    anillo: "var(--color-hoja)",
    pista: "rgb(255 255 255 / .2)",
    sello: "REPASAR DE NUEVO · REPAZO · ",
    selloCentro: "+1",
    selloFondo: "var(--color-coral-fuerte)",
  },
};

/** "2026-12-15T19:00" → «mar 15». */
function diaCorto(local: string): string {
  return fechaHoraCorta(local).split(" ").slice(0, 2).join(" ");
}

/** «vie 11, sáb 12 y dom 13». */
function enumerar(lista: string[]): string {
  if (lista.length <= 1) return lista.join("");
  return `${lista.slice(0, -1).join(", ")} y ${lista.at(-1)}`;
}

function Titular({ siguiente, color }: { siguiente: Siguiente; color: string }) {
  if (siguiente === "listo_para_examen") {
    return (
      <>
        Ya puedes rendir tu{" "}
        <span className="whitespace-nowrap">
          <Subrayado color={color} retraso={900} forma={2}>
            examen
          </Subrayado>
          .
        </span>
      </>
    );
  }
  if (siguiente === "un_refuerzo_mas") {
    return (
      <>
        Un refuerzo más antes del{" "}
        <span className="whitespace-nowrap">
          <Subrayado color={color} retraso={900} forma={2}>
            examen
          </Subrayado>
          .
        </span>
      </>
    );
  }
  return (
    <>
      Toca{" "}
      <Subrayado color={color} retraso={900} forma={2}>
        repasar
      </Subrayado>{" "}
      de nuevo.
    </>
  );
}

export function CierreCiclo({
  clase,
  reev,
  onIr,
  otraReevaluacion,
  correccion,
}: {
  clase: Clase;
  /** La reevaluación corregida que cierra el ciclo. */
  reev: Intento;
  onIr: (p: Paso) => void;
  /** Botón «Otra reevaluación» (lanza agentes: lo arma el panel). */
  otraReevaluacion?: ReactNode;
  /** «Ver la corrección de tu reevaluación» (ResultadoExamen). */
  correccion?: ReactNode;
}) {
  const ajuste = clase.ajuste!;
  const temas = clase.analisis?.temas ?? [];
  const r = resumenClase(clase);
  const v = VARIANTES[ajuste.siguiente_paso] ?? VARIANTES.listo_para_examen;
  const listo = ajuste.siguiente_paso === "listo_para_examen";
  const zona = clase.agenda?.zona || ZONA_POR_DEFECTO;

  const notaReev = reev.correccion?.nota20 ?? r.notaReevaluacion ?? 0;
  const notaSim = r.notaSimulacro;
  const diaReev = (() => {
    const d = new Date(reev.inicio);
    return Number.isNaN(d.getTime()) ? "" : ahoraEn(zona, d);
  })();

  // Antes y después, tema por tema
  const antes = dominioAntes(clase, reev);
  const despues = reev.correccion?.dominio ?? [];
  // Sin medición (un tema que el simulacro no midió) no se inventa un 0 %: queda «—» y sin delta.
  const filas = (ajuste.temas.length ? ajuste.temas.map((t) => t.tema_id) : despues.map((d) => d.tema_id)).map(
    (id) => {
      const a = antes.find((x) => x.tema_id === id)?.porcentaje ?? null;
      const h = despues.find((x) => x.tema_id === id)?.porcentaje ?? null;
      const t = ajuste.temas.find((x) => x.tema_id === id);
      return {
        id,
        a,
        h,
        delta: a !== null && h !== null ? Math.round(h - a) : null,
        sigueFlojo: t?.estado === "sigue_flojo",
        comentario: t?.comentario,
      };
    },
  );

  // Ciclo completo
  const sesionesAgenda = (clase.agenda?.eventos ?? [])
    .filter((e) => e.tipo === "sesion")
    .sort((x, y) => x.inicio.localeCompare(y.inicio));
  const sesionesPlan = clase.diagnostico?.sesiones ?? [];
  const nSesiones = sesionesAgenda.length || sesionesPlan.length;
  const duraciones = sesionesPlan.map((s) => s.duracion_min);
  const duracionUnica = duraciones.length > 0 && duraciones.every((x) => x === duraciones[0]) ? duraciones[0] : null;

  const hitos: Nodo[] = [
    ...(notaSim !== undefined
      ? [{ titulo: "Simulacro", detalle: `${numeroEs(notaSim)}/20`, color: "var(--color-pizarra)" }]
      : []),
    ...(nSesiones > 0
      ? [
          {
            titulo: `${plural(nSesiones, "sesión", "sesiones")}${duracionUnica ? ` · ${duracionUnica} min` : ""}`,
            detalle: sesionesAgenda.length ? enumerar(sesionesAgenda.map((e) => diaCorto(e.inicio))) : undefined,
            color: "var(--color-rosa)",
          },
        ]
      : []),
    { titulo: "Reevaluación", detalle: diaReev ? diaCorto(diaReev) : undefined, color: "var(--color-pizarra)" },
    { titulo: `${numeroEs(notaReev)}/20`, detalle: textoSiguientePaso(ajuste.siguiente_paso), color: "var(--color-salvia)" },
  ];

  const luz: ConVariables = { backgroundImage: v.luz, "--sobre": v.suave };

  return (
    <div className="space-y-8">
      {/* 1 · Bloque sólido con la nota, el titular y el sello */}
      <div>
        <section
          aria-label="Cierre del ciclo"
          className={cx(
            "relative rounded-marco p-6 pb-16 shadow-flotante sm:p-10 sm:pb-20",
            // El espacio entre columnas deja lugar al sello, que sobresale 64 px del anillo.
            "grid @xl:gap-x-20 @2xl:gap-x-24",
            COMPOSICION_NOTA.rejilla,
            v.bloque,
            v.oscuro && "sobre-oscuro",
          )}
          style={luz}
        >
          <div className={cx("relative mb-8 w-fit", COMPOSICION_NOTA.anillo)}>
            <AnilloNota
              valor={notaReev / 20}
              etiqueta={`Nota de tu reevaluación: ${numeroEs(notaReev)} de 20`}
              color={v.anillo}
              fondo={v.pista}
              colorTexto={v.texto}
              colorDe20={v.suave}
              centro={
                notaSim !== undefined ? (
                  <Contador
                    desde={notaSim}
                    hasta={notaReev}
                    ms={1200}
                    decimales={Number.isInteger(notaReev) ? 0 : 1}
                    className={claseCifraAnillo(notaReev)}
                  />
                ) : (
                  <span className={claseCifraAnillo(notaReev)}>{numeroEs(notaReev)}</span>
                )
              }
            />
            {/* En la esquina, sin tapar la nota: se estampa al final (1,4 s). */}
            <div className="absolute -top-3 -right-16 size-[120px] origin-top-right scale-[0.8] @2xl:-top-6 @2xl:scale-100">
              <Sello
                texto={v.sello}
                centro={v.selloCentro}
                color={v.texto}
                fondo={v.selloFondo}
                tamano={120}
                retraso={1400}
              />
            </div>
          </div>

          <div className={cx("min-w-0", COMPOSICION_NOTA.cabeza)}>
            <Rotulo color={v.suave}>
              Reevaluación{diaReev ? ` · ${fechaLegible(diaReev.slice(0, 10))}` : ""}
            </Rotulo>
            <h2 className="titulo mt-3 text-seccion" style={{ color: v.texto }}>
              <Titular siguiente={ajuste.siguiente_paso} color={v.texto} />
            </h2>
          </div>
          {(ajuste.veredicto || ajuste.mensaje_estudiante) && (
            <div className={cx("mt-5 min-w-0 @xl:mt-7 @2xl:mt-5", COMPOSICION_NOTA.cuerpo)}>
              {ajuste.veredicto && (
                <p className="text-[20px] leading-7 font-semibold" style={{ color: v.texto }}>
                  {sinCortes(ajuste.veredicto)}
                </p>
              )}
              {ajuste.mensaje_estudiante && (
                <p
                  className={cx("max-w-[58ch] text-[17px] leading-[27px]", ajuste.veredicto && "mt-2")}
                  style={{ color: v.suave }}
                >
                  {sinCortes(ajuste.mensaje_estudiante)}
                </p>
              )}
            </div>
          )}
        </section>

        {/* 2 · Antes y después, montado sobre el borde */}
        {filas.length > 0 && (
          <div className="relative z-10 -mt-10 px-2 sm:px-4">
            <Tarjeta className="p-5 sm:p-7">
              <h3 className="titulo text-tarjeta text-tinta">Antes y después</h3>
              <ul className="mt-5 space-y-6">
                {filas.map((f, i) => {
                  const nombre = nombreTema(temas, f.id);
                  const sube = f.delta !== null ? f.delta > 0 && !f.sigueFlojo : !f.sigueFlojo;
                  const colorAhora = sube ? "var(--color-salvia)" : "var(--color-coral)";
                  const textoA = f.a !== null ? porcentaje(f.a) : "—";
                  const textoH = f.h !== null ? porcentaje(f.h) : "—";
                  return (
                    <li key={f.id}>
                      <div className="flex items-baseline justify-between gap-4">
                        <p className="min-w-0 text-[16px] leading-6 font-semibold text-tinta">{nombre}</p>
                        {f.delta !== null && (
                          <p
                            className={cx(
                              "cifra shrink-0 text-[24px]",
                              sube ? "text-salvia-oscuro" : "text-coral-oscuro",
                            )}
                          >
                            {f.delta > 0 ? "+" : f.delta < 0 ? "−" : "+"}
                            {porcentaje(Math.abs(f.delta))}
                          </p>
                        )}
                      </div>
                      <div className="mt-2.5 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                        <span className="text-meta whitespace-nowrap text-gris">Antes {textoA}</span>
                        {f.a !== null && f.h !== null ? (
                          <BarraDoble
                            antes={f.a / 100}
                            ahora={f.h / 100}
                            alto={14}
                            colorAhora={colorAhora}
                            retraso={400 + i * 120}
                            etiqueta={`${nombre}: de ${textoA} a ${textoH}`}
                          />
                        ) : (
                          // Sin una de las dos mediciones: una barra simple con la que hay, sin muñón de «venía de cero».
                          <Barra
                            valor={(f.h ?? f.a ?? 0) / 100}
                            color={f.h !== null ? colorAhora : "var(--color-previo)"}
                            fondo="var(--color-papel-3)"
                            alto={14}
                            animada
                            retraso={400 + i * 120}
                            etiqueta={`${nombre}: antes ${f.a !== null ? textoA : "sin medir"}, ahora ${f.h !== null ? textoH : "sin medir"}`}
                          />
                        )}
                        <span className="text-meta whitespace-nowrap text-gris">Ahora {textoH}</span>
                      </div>
                      {f.comentario && <p className="mt-2 text-[14px] leading-5 text-tinta-2">{sinCortes(f.comentario)}</p>}
                    </li>
                  );
                })}
              </ul>
            </Tarjeta>
          </div>
        )}
      </div>

      {/* 5 · Si no está listo: el refuerzo que agregó el Planificador */}
      {!listo && (
        <Marco tono="var(--color-rosa-suave)" className="flex flex-col gap-5 p-6 sm:p-7 @xl:flex-row @xl:items-center">
          <RetratoAgente id="planificador" forma="cuadro" tamano={56} encuadre="busto" />
          <div className="min-w-0 flex-1">
            <p className="text-[16px] leading-6 font-semibold text-tinta">El Planificador agregó un refuerzo antes del examen</p>
            <p className="mt-1 text-[15px] leading-[22px] text-tinta-2">
              Solo de lo que sigue flojo. Cuando lo hagas, vuelve a medirte.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Boton variante="secundario" onClick={() => onIr("repaso")}>
              Ver mi plan
            </Boton>
            {otraReevaluacion}
          </div>
        </Marco>
      )}

      {/* 3 · Tu ciclo completo */}
      <Marco as="section" diagonal tono="var(--color-salvia-suave)" className="p-6 sm:p-8" aria-label="Tu ciclo completo">
        {/* Solo la línea de hitos: las cifras ya están en la cabecera de la clase y en el bloque de arriba. */}
        <Rotulo color="var(--color-salvia-oscuro)">Tu ciclo completo</Rotulo>
        <Aparecer className="mt-6">
          <LineaNodos nodos={hitos} linea="var(--color-salvia)" etiqueta="Tu ciclo, de principio a fin" />
        </Aparecer>
      </Marco>

      {/* 4 · Lo que decidió el Orquestador */}
      {ajuste.decisiones.length > 0 && (
        <Marco as="section" tono="var(--color-petroleo-suave)" className="p-5 sm:p-7" aria-label="Lo que decidió el Orquestador">
          <div className="flex items-center gap-3">
            <RetratoAgente id="orquestador" tamano={32} />
            <h3 className="titulo text-tarjeta text-tinta">Lo que decidió el Orquestador</h3>
          </div>
          <ul className="mt-5 grid gap-3 sm:gap-4 @3xl:grid-cols-2">
            {ajuste.decisiones.map((x, i) => (
              <li key={i} className="grid">
                <TarjetaDecision agente="orquestador" que={sinCortes(x.que)} porQue={sinCortes(x.por_que)} />
              </li>
            ))}
          </ul>
        </Marco>
      )}

      {/* 6 · La corrección de la reevaluación */}
      {correccion && reev.correccion && (
        <details className="group rounded-marco bg-pizarra-suave/55">
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-marco p-4 sm:p-5 [&::-webkit-details-marker]:hidden">
            <span className="cifra rounded-full bg-hoja px-3 py-2 text-[17px] text-tinta shadow-suave">
              {numeroEs(reev.correccion.nota20)}/20
            </span>
            <span className="min-w-0 flex-1 text-[16px] leading-6 font-semibold text-tinta">
              Ver la corrección de tu reevaluación
            </span>
            <Icono nombre="abajo" className="text-tinta-2 transition-[rotate] duration-200 group-open:rotate-180" />
          </summary>
          <div className="px-3 pb-3 sm:px-5 sm:pb-5">{correccion}</div>
        </details>
      )}
    </div>
  );
}
