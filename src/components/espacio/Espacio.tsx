"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cargarClase, useClase } from "@/lib/cliente/almacen";
import { revisarInterrumpidos, ultimoIntento, useAgentesActivos } from "@/lib/cliente/conductor";
import type { Clase, Paso } from "@/lib/tipos";
import { ETIQUETA_PASO, resumenClase } from "../estadoClase";
import { IlusCuadernoVacio } from "../ilustraciones";
import { useMovimientoReducido } from "../movimiento";
import { Marco, cx, estiloBoton } from "../ui";
import { Equipo } from "./Equipo";
import { CabeceraClase } from "./marco/CabeceraClase";
import { RielPasos } from "./marco/RielPasos";
import { TiraEquipo } from "./marco/TiraEquipo";
import { PanelCaptura } from "./PanelCaptura";
import { PanelDiagnostico, PanelReevaluacion, PanelSimulacro } from "./PanelEvaluacion";
import { PanelMaterial } from "./PanelMaterial";
import { PanelPlan } from "./PanelPlan";

/*
 * Espacio de una clase (SPEC §8): cabecera teñida del paso que se ve, riel de pasos que flota
 * sobre su borde, el panel del paso y el equipo (columna fija desde 1024; tira desplegable
 * debajo del riel en pantallas más chicas).
 * Contrato del modo examen (§8.6): `espacio` en <main>, `rejilla-espacio` en la rejilla y
 * `oculto-en-examen` en el riel, la tira, la columna del equipo y las cifras de la cabecera.
 */

const MAIN = "espacio mx-auto w-full max-w-espacio flex-1 px-3 pb-24 sm:px-6 xl:px-8";

function pasoSugerido(c: Clase): Paso {
  if (c.pasos.captura !== "listo") return "captura";
  const sim = ultimoIntento(c, "simulacro");
  if (!sim) return "material";
  if (!sim.correccion || !c.diagnostico) return "simulacro";
  if (!c.agenda && c.pasos.repaso !== "en_curso") return "diagnostico";
  if (c.examenReevaluacion || ultimoIntento(c, "reevaluacion") || c.pasos.reevaluacion === "en_curso") return "reevaluacion";
  return "repaso";
}

/**
 * Si el inicio del panel quedó arriba (fuera de la vista o bajo la cabecera y el riel fijos),
 * lo trae a la vista. Se mide la rejilla y no el panel: el panel recién montado entra con
 * `animate-aparecer` (translate 8 px) y quedaría 8 px más arriba, pegado bajo el riel.
 */
function subirAlPanel(el: HTMLElement | null, reducido: boolean) {
  if (!el) return;
  const arriba = (el.parentElement ?? el).getBoundingClientRect().top;
  const margen = parseFloat(getComputedStyle(el).scrollMarginTop) || 0;
  if (arriba < margen - 1) {
    window.scrollTo({ top: window.scrollY + arriba - margen, behavior: reducido ? "auto" : "smooth" });
  }
}

/** Mientras se abre la clase (servidor, `fallback` del Suspense y lectura de IndexedDB). */
export function EspacioCargando() {
  return (
    <main className={MAIN}>
      <CabeceraClase cargando />
      <RielPasos />
    </main>
  );
}

export function Espacio({ id }: { id: string }) {
  const clase = useClase(id);
  const activos = useAgentesActivos(id);
  const reducido = useMovimientoReducido();
  const [estado, setEstado] = useState<"cargando" | "lista" | "no_existe">("cargando");
  const [elegida, setElegida] = useState<Paso | null>(null);
  const panel = useRef<HTMLElement | null>(null);
  const anterior = useRef<Paso | null>(null);

  useEffect(() => {
    let vivo = true;
    cargarClase(id).then((c) => {
      if (!vivo) return;
      if (!c) {
        setEstado("no_existe");
        return;
      }
      setEstado("lista");
      revisarInterrumpidos(id);
    });
    return () => {
      vivo = false;
    };
  }, [id]);

  const mostrada: Paso | null = clase ? (elegida ?? pasoSugerido(clase)) : null;

  // Al cambiar de paso, el panel nuevo se trae a la vista si su inicio quedó arriba.
  // Al volver a mostrar la ruta (<Activity>) no se mueve nada: `anterior` ya es el mismo paso.
  useEffect(() => {
    if (!mostrada) return;
    const antes = anterior.current;
    anterior.current = mostrada;
    if (!antes || antes === mostrada) return;
    subirAlPanel(panel.current, reducido);
  }, [mostrada, reducido]);

  if (estado === "no_existe" && !clase) {
    return (
      <main className={MAIN}>
        <Marco className="mx-auto mt-10 max-w-[560px] p-10 text-center">
          <IlusCuadernoVacio className="mx-auto h-auto w-[200px]" />
          <h1 className="titulo mt-6 text-panel text-tinta">Esta clase no está en este navegador</h1>
          <p className="mt-3 text-[16px] leading-[1.6] text-gris">
            Las clases se guardan en el navegador donde las creaste.
          </p>
          <Link href="/#nueva" className={cx(estiloBoton("principal", "lg"), "mt-8")}>
            Empezar una clase
          </Link>
        </Marco>
      </main>
    );
  }

  if (!clase || !mostrada) return <EspacioCargando />;

  const resumen = resumenClase(clase);
  const teToca = activos.length ? undefined : resumen.teToca;
  // «Ir al simulacro» (equipo) cuando el simulacro ya está abierto no cambia de paso: igual
  // lleva al inicio del panel, para que el botón nunca quede sin efecto.
  const ir = (p: Paso) => {
    if (p === mostrada) subirAlPanel(panel.current, reducido);
    else setElegida(p);
  };

  return (
    <main className={MAIN}>
      <CabeceraClase clase={clase} resumen={resumen} mostrada={mostrada} activos={activos} />
      <RielPasos clase={clase} resumen={resumen} mostrada={mostrada} onIr={ir} className="oculto-en-examen" />
      <TiraEquipo
        clase={clase}
        activos={activos}
        teToca={teToca}
        onIr={ir}
        className="oculto-en-examen lg:hidden"
      />

      <div className="rejilla-espacio mt-6 grid gap-8 lg:mt-8 lg:grid-cols-[minmax(0,1fr)_340px] xl:grid-cols-[minmax(0,1fr)_380px] xl:gap-10">
        <section
          key={mostrada}
          ref={panel}
          id="panel-paso"
          aria-label={ETIQUETA_PASO[mostrada].largo}
          className="min-w-0 animate-aparecer scroll-mt-[72px] lg:scroll-mt-[160px] xl:scroll-mt-[140px]"
        >
          {mostrada === "captura" && <PanelCaptura clase={clase} onIr={ir} />}
          {mostrada === "material" && <PanelMaterial clase={clase} onIr={ir} />}
          {mostrada === "simulacro" && <PanelSimulacro clase={clase} onIr={ir} />}
          {mostrada === "diagnostico" && <PanelDiagnostico clase={clase} onIr={ir} />}
          {mostrada === "repaso" && <PanelPlan clase={clase} onIr={ir} />}
          {mostrada === "reevaluacion" && <PanelReevaluacion clase={clase} onIr={ir} />}
        </section>
        <aside aria-label="Tu equipo" className="oculto-en-examen hidden lg:block">
          <Equipo clase={clase} teToca={teToca} onIr={ir} />
        </aside>
      </div>
    </main>
  );
}
