"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { archivoDisponible, reintentar } from "@/lib/cliente/conductor";
import { duracionLegible } from "@/lib/fechas";
import type { AgenteId, Clase, Fuente, Paso } from "@/lib/tipos";
import { CabeceraPaso } from "../agentes-piezas";
import { Subrayado } from "../marca";
import { RetratoAgente } from "../RetratoAgente";
import { resumenClase } from "../estadoClase";
import { Barra, Boton, Cifra, FilaCifras, Icono, Rotulo, Tarjeta, cx, estiloBoton, plural } from "../ui";
import { ChipTipo, HojaTranscripcion } from "./material/HojaTranscripcion";

/* Paso 1 · Tu clase: el Transcriptor escucha la grabación y el Lector lee los archivos. */

const esGrabacion = (f: Fuente) => f.tipo === "audio" || f.tipo === "video";
const agenteDe = (f: Fuente): AgenteId => (esGrabacion(f) ? "transcriptor" : "lector");

/** 1134 → «1134»; 12 480 → «12 480» (espacio fino que no se corta, como se escribe en español). */
function miles(n: number): string {
  const s = String(Math.round(n));
  return s.length <= 4 ? s : s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
}

/** Estado de una fuente en una frase (texto quieto: lo vivo es el dato que llega). */
function estadoFuente(f: Fuente): { texto: string; color: string } {
  switch (f.estado) {
    case "pendiente":
      return { texto: "En cola", color: "var(--color-gris)" };
    case "subiendo":
      return { texto: `Subiendo… ${Math.round((f.avance ?? 0) * 100)} %`, color: "var(--color-tinta-2)" };
    case "procesando":
      return {
        texto: esGrabacion(f) ? "El Transcriptor la está escuchando" : "El Lector lo está leyendo",
        color: "var(--color-tinta-2)",
      };
    case "listo":
      return {
        texto: esGrabacion(f) && f.duracionSeg ? `Listo · ${duracionLegible(f.duracionSeg)} de clase` : "Listo",
        color: "var(--color-salvia-oscuro)",
      };
    case "error":
      return { texto: f.error ?? "No se pudo leer", color: "var(--color-coral-oscuro)" };
  }
}

/** Alturas fijas de una onda (32 barras), sacadas del nombre: siempre la misma para el mismo archivo. */
function alturasOnda(nombre: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < nombre.length; i++) {
    h ^= nombre.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Array.from({ length: 32 }, (_, i) => {
    h ^= h << 13;
    h ^= h >>> 17;
    h ^= h << 5;
    const azar = ((h >>> 0) % 1000) / 1000;
    // Una envolvente suave: como una voz que sube y baja, sin picos raros en los extremos.
    const envolvente = 0.45 + 0.55 * Math.sin((Math.PI * (i + 0.5)) / 32);
    return Math.max(3, Math.round((4 + azar * 14) * envolvente));
  });
}

/** Onda dibujada y QUIETA (no es un medidor: es la huella del archivo). */
function Onda({ nombre }: { nombre: string }) {
  const alturas = alturasOnda(nombre);
  return (
    <svg aria-hidden viewBox="0 0 126 18" width={126} height={18} className="mt-2 block">
      {alturas.map((a, i) => (
        <rect key={i} x={i * 4} y={(18 - a) / 2} width={2} height={a} rx={1} fill="var(--color-coral)" fillOpacity={0.45} />
      ))}
    </svg>
  );
}

/** Una fila por archivo. `compacta`: para la columna angosta junto a la hoja (siempre en 2 columnas). */
function FilaFuente({ f, compacta }: { f: Fuente; compacta?: boolean }) {
  const estado = estadoFuente(f);
  const trabajando = f.estado === "subiendo" || f.estado === "procesando";
  return (
    <li
      className={cx(
        "grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1.5 py-3.5",
        !compacta && "sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-center sm:gap-x-4",
      )}
    >
      <RetratoAgente
        id={agenteDe(f)}
        tamano={36}
        activo={trabajando}
        progreso={f.estado === "subiendo" ? (f.avance ?? 0) : null}
        listo={f.estado === "listo"}
        error={f.estado === "error"}
        apagado={f.estado === "pendiente"}
        className={cx("mt-0.5", !compacta && "sm:mt-0")}
      />
      <div className="min-w-0">
        <div className={cx("flex min-w-0 items-center gap-2", compacta && "flex-wrap gap-y-1")}>
          <ChipTipo tipo={f.tipo} />
          <span
            className={cx(
              "min-w-0 text-[15px] leading-[22px] font-semibold text-tinta",
              // En el celular, 2 líneas en vez de cortarlo en «Clase 10 - Oferta y de…».
              compacta ? "line-clamp-2 [overflow-wrap:anywhere]" : "line-clamp-2 [overflow-wrap:anywhere] sm:block sm:truncate",
            )}
            title={f.nombre}
          >
            {f.nombre}
          </span>
        </div>
        {/* En la columna angosta la onda solo alargaría la fila: ahí va el nombre entero. */}
        {esGrabacion(f) && !compacta && <Onda nombre={f.nombre} />}
      </div>
      <div className={cx("col-start-2 min-w-0", !compacta && "sm:col-start-auto sm:max-w-[260px] sm:text-right")}>
        <p className={cx("text-[14px] leading-5", f.estado === "listo" || f.estado === "error" ? "font-semibold" : "font-medium")} style={{ color: estado.color }}>
          {estado.texto}
        </p>
        {f.estado === "subiendo" && (
          <Barra
            valor={f.avance ?? 0}
            color="var(--color-coral)"
            fondo="var(--color-papel-3)"
            alto={6}
            etiqueta={`Subiendo ${f.nombre}`}
            className={cx("mt-2", !compacta && "sm:ml-auto sm:w-40")}
          />
        )}
      </div>
    </li>
  );
}

function TarjetaFuentes({ clase, pie, compacta }: { clase: Clase; pie?: ReactNode; compacta?: boolean }) {
  const listas = clase.fuentes.filter((f) => f.estado === "listo").length;
  return (
    <Tarjeta className={compacta ? "p-4" : "p-4 sm:p-5"}>
      <div className={cx("flex gap-3 px-1", compacta ? "flex-col gap-0.5" : "items-baseline justify-between")}>
        <Rotulo>Tus archivos</Rotulo>
        <p className="text-meta text-gris">
          {listas} de {plural(clase.fuentes.length, "archivo", "archivos")} en texto
        </p>
      </div>
      <ul className="mt-1 divide-y divide-[rgb(30_26_22/0.09)] px-1">
        {clase.fuentes.map((f) => (
          <FilaFuente key={f.id} f={f} compacta={compacta} />
        ))}
      </ul>
      {pie}
    </Tarjeta>
  );
}

export function PanelCaptura({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const estado = clase.pasos.captura;
  const r = resumenClase(clase);
  const hayGrabacion = clase.fuentes.some(esGrabacion);
  const hayArchivos = clase.fuentes.some((f) => !esGrabacion(f) && f.tipo !== "texto");
  const faltanArchivos = clase.fuentes.some(
    (f) => f.estado === "error" && f.tipo !== "texto" && !archivoDisponible(f.id),
  );

  /* ---------- No se pudo leer ---------- */
  if (estado === "error") {
    return (
      <CabeceraPaso
        agentes={["transcriptor", "lector"]}
        tono="var(--color-coral-suave)"
        rotulo="Paso 1 · Tu clase"
        titulo="No pudimos leer tu clase"
        // role="alert": el lector de pantalla anuncia que falló (como el Aviso de error de los demás pasos).
        bajada={<p role="alert">{clase.errores.captura ?? "Algo falló al pasar tus archivos a texto."}</p>}
        acciones={
          <>
            {!faltanArchivos && (
              <Boton tamano="lg" onClick={() => void reintentar(clase.id, "captura")}>
                <Icono nombre="reintentar" /> Reintentar
              </Boton>
            )}
            <Link href="/app#nueva" className={estiloBoton("secundario", "lg")}>
              Empezar de nuevo
            </Link>
          </>
        }
      >
        <TarjetaFuentes
          clase={clase}
          pie={
            faltanArchivos && (
              <p className="mt-3 rounded-caja bg-papel px-4 py-3 text-[14px] leading-5 text-gris">
                Si recargaste la página, vuelve a elegir tus archivos: no se guardan hasta que se leen.
              </p>
            )
          }
        />
      </CabeceraPaso>
    );
  }

  /* ---------- Listo: la hoja con el texto ---------- */
  if (estado === "listo") {
    // Solo cuenta lo que de verdad pasó a texto: un PDF con error no es un «archivo leído».
    const archivos = clase.fuentes.filter((f) => f.tipo !== "texto");
    const leidos = archivos.filter((f) => f.estado === "listo").length;
    const sinLeer = archivos.filter((f) => f.estado === "error").length;
    return (
      <CabeceraPaso
        agentes={["transcriptor", "lector"]}
        rotulo="Paso 1 · Tu clase"
        titulo={
          <>
            Tu clase ya está en{" "}
            <Subrayado color="#EF6F57" forma={2}>
              texto
            </Subrayado>
          </>
        }
        bajada={
          hayGrabacion
            ? "Con este texto trabaja tu equipo. Cada parte lleva el minuto de la grabación: si guardaste el archivo, te sirve para ubicar ese momento y volver a oírlo."
            : "Con este texto trabaja tu equipo para armar tu material."
        }
        cifras={
          // Bajo 640 CabeceraPaso pone los retratos arriba: las cifras usan todo el ancho del marco.
          <FilaCifras className="max-sm:grid-cols-3">
            {r.palabras !== undefined && <Cifra valor={miles(r.palabras)} etiqueta="palabras" />}
            {r.minutosAudio !== undefined && <Cifra valor={r.minutosAudio} unidad="min" etiqueta="de grabación" />}
            {(leidos > 0 || sinLeer > 0) && (
              <Cifra
                valor={leidos}
                // Con alguno que falló: «1 de 2 archivos leídos · 1 no se pudo leer».
                unidad={sinLeer > 0 ? `de ${leidos + sinLeer}` : undefined}
                etiqueta={(sinLeer > 0 ? leidos + sinLeer : leidos) === 1 ? "archivo leído" : "archivos leídos"}
                nota={
                  sinLeer > 0 && (
                    <span className="font-semibold text-coral-oscuro">
                      {sinLeer === 1 ? "1 no se pudo leer" : `${sinLeer} no se pudieron leer`}
                    </span>
                  )
                }
              />
            )}
          </FilaCifras>
        }
      >
        {/* Con el panel ancho (1366 px en adelante), la hoja no deja un hueco a su derecha: al
            lado van tus archivos y el paso que sigue, fijos mientras se lee. Se mide el panel
            (consulta de contenedor), no la pantalla. */}
        <div className="@container">
          <div className="grid grid-cols-1 items-start gap-6 @[52rem]:grid-cols-[minmax(0,680px)_minmax(260px,1fr)]">
            <HojaTranscripcion clase={clase} />
            <aside
              aria-label="Tus archivos"
              className="hidden space-y-4 @[52rem]:sticky @[52rem]:top-[148px] @[52rem]:block"
            >
              <TarjetaFuentes clase={clase} compacta />
              <Boton tamano="lg" className="w-full" onClick={() => onIr("material")}>
                Ver mi material <Icono nombre="flecha" />
              </Boton>
            </aside>
          </div>
          {/* Con el panel angosto no hay columna al lado: si un archivo no se pudo leer, su
              fila con el motivo va aquí, antes de seguir (si no, quedaría escondido). */}
          {sinLeer > 0 && (
            <div className="mt-5 max-w-lectura @[52rem]:hidden">
              <TarjetaFuentes clase={clase} />
            </div>
          )}
          <div className="mt-5 flex max-w-lectura justify-end @[52rem]:hidden">
            <Boton tamano="lg" onClick={() => onIr("material")}>
              Ver mi material <Icono nombre="flecha" />
            </Boton>
          </div>
        </div>
      </CabeceraPaso>
    );
  }

  /* ---------- Trabajando (o en cola) ---------- */
  const quienes = [
    hayGrabacion && "el Transcriptor escucha tu grabación",
    (hayArchivos || !hayGrabacion) && "el Lector lee tus archivos",
  ].filter(Boolean) as string[];
  const frase = quienes.join(" y ");

  return (
    <CabeceraPaso
      agentes={["transcriptor", "lector"]}
      rotulo="Paso 1 · Tu clase"
      titulo={
        <>
          Pasando tu clase a{" "}
          <Subrayado color="#EF6F57" forma={2}>
            texto
          </Subrayado>
        </>
      }
      bajada={`${frase.charAt(0).toUpperCase()}${frase.slice(1)}. Apenas esté en texto, el Orquestador arma tu material.`}
    >
      <TarjetaFuentes clase={clase} />
    </CabeceraPaso>
  );
}
