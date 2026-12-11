"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { cargarClase, useClase } from "@/lib/cliente/almacen";
import { revisarInterrumpidos, ultimoIntento, useAgentesActivos, zona } from "@/lib/cliente/conductor";
import { diasEntre, fechaLegible, hoyEn } from "@/lib/fechas";
import { PASOS, type AgenteId, type Clase, type Paso } from "@/lib/tipos";
import { AGENTES, Avatar } from "../agentes";
import { IlusCuadernoVacio } from "../ilustraciones";
import { Logo } from "../marca";
import { Escribiendo, Esqueleto, Icono, cx, estiloBoton } from "../ui";
import { Equipo } from "./Equipo";
import { PanelCaptura } from "./PanelCaptura";
import { PanelDiagnostico, PanelReevaluacion, PanelSimulacro } from "./PanelEvaluacion";
import { PanelMaterial } from "./PanelMaterial";
import { PanelPlan } from "./PanelPlan";

const ETAPAS: Record<Paso, { titulo: string; agente: AgenteId }> = {
  captura: { titulo: "Tu clase", agente: "transcriptor" },
  material: { titulo: "Material", agente: "redactor" },
  simulacro: { titulo: "Simulacro", agente: "examinador" },
  diagnostico: { titulo: "Diagnóstico", agente: "corrector" },
  repaso: { titulo: "Plan de repaso", agente: "planificador" },
  reevaluacion: { titulo: "Reevaluación", agente: "orquestador" },
};

function pasoSugerido(c: Clase): Paso {
  if (c.pasos.captura !== "listo") return "captura";
  const sim = ultimoIntento(c, "simulacro");
  if (!sim) return "material";
  if (!sim.correccion || !c.diagnostico) return "simulacro";
  if (!c.agenda && c.pasos.repaso !== "en_curso") return "diagnostico";
  if (c.examenReevaluacion || ultimoIntento(c, "reevaluacion") || c.pasos.reevaluacion === "en_curso") return "reevaluacion";
  return "repaso";
}

function Ciclo({ clase, mostrada, onIr }: { clase: Clase; mostrada: Paso; onIr: (p: Paso) => void }) {
  return (
    <nav aria-label="Pasos" className="barra-fina -mx-5 overflow-x-auto px-5 pb-2 sm:mx-0 sm:px-0">
      <ol className="flex min-w-[640px] items-start">
        {PASOS.map((p, i) => {
          const estado = clase.pasos[p];
          const info = AGENTES[ETAPAS[p].agente];
          const activa = p === mostrada;
          return (
            <li key={p} className="relative flex flex-1 flex-col items-center">
              {i > 0 && (
                <span
                  className="absolute right-1/2 top-[22px] h-[3px] w-full -translate-x-[22px] rounded-full"
                  style={{ background: clase.pasos[PASOS[i - 1]] === "listo" ? info.color : "#E6DCCB" }}
                  aria-hidden
                />
              )}
              <button type="button" onClick={() => onIr(p)} className="group relative z-10 flex flex-col items-center gap-2 px-1" aria-current={activa ? "step" : undefined}>
                <span
                  className={cx(
                    "grid h-11 w-11 place-items-center rounded-full text-sm font-bold transition duration-200",
                    activa ? "scale-110 shadow-media" : "group-hover:scale-105",
                  )}
                  style={{
                    background: estado === "listo" ? info.color : estado === "error" ? "#FDE3DC" : activa ? "#1E1A16" : "#FFFDF9",
                    color: estado === "listo" || activa ? "#FFFDF9" : estado === "error" ? "#9C3A26" : "#6F665B",
                    boxShadow: activa ? `0 0 0 3px #FBF7EF, 0 0 0 5px ${estado === "listo" ? info.color : "#1E1A16"}` : "inset 0 0 0 1.5px rgb(30 26 22 / 0.12)",
                  }}
                >
                  {estado === "listo" ? (
                    <Icono nombre="check" tamano={18} />
                  ) : estado === "en_curso" ? (
                    <Escribiendo />
                  ) : estado === "error" ? (
                    "!"
                  ) : (
                    i + 1
                  )}
                </span>
                <span className={cx("whitespace-nowrap text-[13px]", activa ? "font-bold text-tinta" : "font-medium text-gris")}>{ETAPAS[p].titulo}</span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function Cabecera({ clase }: { clase: Clase }) {
  const dias = diasEntre(hoyEn(zona()), clase.fechaExamen);
  const cuando = dias < 0 ? "ya pasó" : dias === 0 ? "es hoy" : dias === 1 ? "es mañana" : `en ${dias} días`;
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold uppercase tracking-wider text-gris">{clase.curso || clase.analisis?.curso || "Tu clase"}</p>
      {clase.titulo ? (
        <h1 className="titulo text-3xl font-extrabold leading-tight sm:text-4xl">{clase.titulo}</h1>
      ) : (
        <h1 className="titulo flex items-center gap-3 text-3xl font-extrabold leading-tight text-tinta-2 sm:text-4xl">
          Preparando tu clase <Escribiendo className="text-gris" />
        </h1>
      )}
      <p className="flex items-center gap-2 text-tinta-2">
        <Icono nombre="calendario" tamano={17} /> Examen el {fechaLegible(clase.fechaExamen)} · <b className="font-semibold">{cuando}</b>
      </p>
    </div>
  );
}

function EquipoCompacto({ clase }: { clase: Clase }) {
  const activos = useAgentesActivos(clase.id);
  const ultimo = clase.actividad.at(-1);
  if (!activos.length && !ultimo) return null;
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-hoja px-4 py-3 shadow-suave ring-1 ring-linea lg:hidden">
      <div className="flex -space-x-2">
        {(activos.length ? activos : ultimo ? [ultimo.agente] : []).slice(0, 3).map((a) => (
          <Avatar key={a} id={a} tamano={30} className="ring-2 ring-hoja" activo={activos.includes(a)} />
        ))}
      </div>
      <p className="min-w-0 flex-1 truncate text-sm text-tinta-2">
        {ultimo ? (
          <>
            <b className="font-semibold">{AGENTES[ultimo.agente].nombre}:</b> {ultimo.msg}
          </>
        ) : (
          "El equipo está empezando…"
        )}
      </p>
      <a href="#equipo" className="shrink-0 text-sm font-semibold text-petroleo">
        Ver
      </a>
    </div>
  );
}

export function Espacio({ id }: { id: string }) {
  const clase = useClase(id);
  const [estado, setEstado] = useState<"cargando" | "lista" | "no_existe">("cargando");
  const [elegida, setElegida] = useState<Paso | null>(null);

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

  const barra = (
    <header className="sticky top-0 z-30 border-b border-linea bg-papel/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-5 sm:px-8">
        <Link href="/" aria-label="Repazo, inicio">
          <Logo />
        </Link>
        <Link href="/#tus-clases" className={estiloBoton("fantasma", "sm")}>
          <Icono nombre="atras" tamano={16} /> Tus clases
        </Link>
      </div>
    </header>
  );

  if (estado === "no_existe") {
    return (
      <>
        {barra}
        <main className="mx-auto flex max-w-xl flex-1 flex-col items-center px-5 py-20 text-center">
          <IlusCuadernoVacio className="h-36 w-auto" />
          <h1 className="titulo mt-6 text-3xl font-extrabold">Esta clase no está en este navegador</h1>
          <p className="mt-3 text-tinta-2">
            Repazo guarda tus clases solo en el navegador donde las creaste. Ábrela desde ese mismo navegador, o empieza una nueva aquí.
          </p>
          <Link href="/#nueva" className={cx(estiloBoton("principal", "lg"), "mt-8")}>
            Empezar una clase
          </Link>
        </main>
      </>
    );
  }

  if (!clase) {
    return (
      <>
        {barra}
        <main className="mx-auto w-full max-w-7xl flex-1 px-5 py-10 sm:px-8">
          <div className="esqueleto h-5 w-40" />
          <div className="esqueleto mt-4 h-10 w-2/3" />
          <div className="esqueleto mt-10 h-12 w-full" />
          <Esqueleto lineas={6} className="mt-10 max-w-3xl" />
        </main>
      </>
    );
  }

  const mostrada = elegida ?? pasoSugerido(clase);
  const ir = (p: Paso) => {
    setElegida(p);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      {barra}
      <main className="mx-auto w-full max-w-7xl flex-1 px-5 pb-20 pt-8 sm:px-8">
        <Cabecera clase={clase} />
        <div className="mt-8">
          <Ciclo clase={clase} mostrada={mostrada} onIr={ir} />
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0 space-y-6">
            <EquipoCompacto clase={clase} />
            <div key={mostrada} className="animate-aparecer">
              {mostrada === "captura" && <PanelCaptura clase={clase} onIr={ir} />}
              {mostrada === "material" && <PanelMaterial clase={clase} onIr={ir} />}
              {mostrada === "simulacro" && <PanelSimulacro clase={clase} onIr={ir} />}
              {mostrada === "diagnostico" && <PanelDiagnostico clase={clase} onIr={ir} />}
              {mostrada === "repaso" && <PanelPlan clase={clase} onIr={ir} />}
              {mostrada === "reevaluacion" && <PanelReevaluacion clase={clase} onIr={ir} />}
            </div>
          </div>
          <aside id="equipo" className="scroll-mt-24 lg:sticky lg:top-24 lg:self-start">
            <Equipo clase={clase} />
          </aside>
        </div>
      </main>
    </>
  );
}
