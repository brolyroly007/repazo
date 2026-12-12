"use client";

import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { reintentar, ultimoIntento } from "@/lib/cliente/conductor";
import type { ActividadAgente, AgenteId, Clase, Paso } from "@/lib/tipos";
import { CabeceraPaso, TrabajandoAgente } from "../agentes-piezas";
import { Subrayado } from "../marca";
import { RetratoAgente } from "../RetratoAgente";
import { Aviso, Cifra, FilaCifras, Icono, Marco, Pestanas, cx, estiloBoton, idPanel, idPestana, plural } from "../ui";
import { OtraForma } from "./plan/OtraForma";
import { Practica } from "./plan/Practica";
import { Salidas } from "./plan/Salidas";
import { Semana, fechaCorta, minutosDe } from "./plan/Semana";

/* Paso 5 · Plan de repaso (SPEC §9.5): cabecera rosa del Planificador y, montada sobre su
   borde, una superficie con pestañas (Agenda · Explicado de otra forma · Práctica) que toma
   el color del agente que hizo cada parte. Las tarjetas blancas van siempre sobre ese color. */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;
type IdPestana = "agenda" | "explicado" | "practica";

const TONO: Record<IdPestana, string> = {
  agenda: "var(--color-rosa-suave)",
  explicado: "var(--color-mostaza-suave)",
  practica: "var(--color-pizarra-suave)",
};

/** Lo que hizo el equipo desde que el Orquestador repartió el repaso (para no mostrar mensajes viejos). */
function movimientosDelRepaso(c: Clase): ActividadAgente[] {
  for (let i = c.actividad.length - 1; i >= 0; i--) {
    const a = c.actividad[i];
    if (a.agente === "orquestador" && a.tipo === "log" && /^(Reparto el repaso|Dominas todo)/.test(a.msg)) {
      return c.actividad.slice(i + 1);
    }
  }
  return [];
}

function ultimoMsg(movs: ActividadAgente[], agente: AgenteId): string | null {
  for (let i = movs.length - 1; i >= 0; i--) {
    if (movs[i].agente === agente && movs[i].tipo !== "decision") return movs[i].msg;
  }
  return null;
}

/** Un hueco dentro de la superficie cuando una parte todavía no está (o falló). */
function ParteVacia({ agente, texto, error }: { agente: AgenteId; texto: string; error?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-tarjeta bg-hoja/70 px-6 py-8 text-center">
      <RetratoAgente id={agente} forma="cuadro" tamano={56} apagado={!error} error={error} />
      <p className={cx("max-w-[44ch] text-[15px] leading-[22px]", error ? "text-coral-oscuro" : "text-tinta-2")}>{texto}</p>
    </div>
  );
}

function NotaAgente({ agente, children }: { agente: AgenteId; children: ReactNode }) {
  return (
    <div className="flex items-start gap-3 px-2 pb-1 sm:px-3">
      <RetratoAgente id={agente} tamano={32} encuadre="cara" className="mt-0.5" />
      <p className="max-w-[60ch] text-[14px] leading-5 text-tinta-2">{children}</p>
    </div>
  );
}

export function PanelPlan({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const idBase = useId();
  const [pestana, setPestana] = useState<IdPestana>("agenda");

  const temas = clase.analisis?.temas ?? [];
  const nombre = (id: string) => temas.find((t) => t.id === id)?.nombre ?? id;
  const sim = ultimoIntento(clase, "simulacro");
  const diag = clase.diagnostico;
  const estado = clase.pasos.repaso;

  /* ---------- Pendiente: todavía no hay de qué armar un plan ---------- */
  if (!sim?.correccion || !diag) {
    const falta = sim?.correccion ? "diagnostico" : "simulacro";
    return (
      <Marco tono="var(--color-papel-2)" className="p-8 text-center sm:p-10">
        <div className="flex justify-center">
          <RetratoAgente id="planificador" forma="cuadro" tamano={72} apagado />
        </div>
        <h2 className="titulo mt-5 text-panel text-tinta">
          {falta === "simulacro"
            ? "Tu plan aparecerá después de tu simulacro."
            : "Tu plan aparecerá cuando esté tu diagnóstico."}
        </h2>
        <p className="mx-auto mt-2 max-w-[48ch] text-[16px] leading-[26px] text-tinta-2">
          Con tu nota, el Planificador agenda sesiones cortas solo de los temas que necesites repasar, antes de tu
          examen.
        </p>
        <button type="button" className={cx(estiloBoton("principal", "md"), "mt-6")} onClick={() => onIr(falta)}>
          {falta === "simulacro" ? "Ir al simulacro" : "Ver mi diagnóstico"} <Icono nombre="flecha" tamano={18} />
        </button>
      </Marco>
    );
  }

  const agenda = clase.agenda;
  const trabajando = estado === "en_curso";
  const conError = estado === "error";
  const flojos = diag.temas_a_repasar.length;
  const movs = movimientosDelRepaso(clase);

  /* ---------- Cifras de la cabecera ---------- */
  const sesiones = (agenda?.eventos ?? []).filter((e) => e.tipo === "sesion");
  const total = sesiones.length || diag.sesiones.length;
  const hechas = sesiones.filter((e) => e.hecha).length;
  const minutos = sesiones.length
    ? sesiones.reduce((s, e) => s + minutosDe(e), 0)
    : diag.sesiones.reduce((s, x) => s + x.duracion_min, 0);
  const examen = /^\d{4}-\d{2}-\d{2}$/.test(clase.fechaExamen) ? fechaCorta(clase.fechaExamen) : "";

  const cifras = (
    <FilaCifras>
      {total > 0 && (
        <Cifra
          valor={
            <span key={hechas} className="inline-block animate-pop">
              {hechas}
            </span>
          }
          unidad={` de ${total}`}
          etiqueta={total === 1 ? "sesión hecha" : "sesiones hechas"}
          punto="var(--color-salvia)"
        />
      )}
      {minutos > 0 && <Cifra valor={minutos} unidad=" min" etiqueta="de repaso" punto="var(--color-rosa)" />}
      {examen && <Cifra valor={examen} etiqueta="tu examen" punto="var(--color-tinta)" />}
    </FilaCifras>
  );

  const bajada =
    agenda?.resumen ||
    (trabajando
      ? `El Planificador está acomodando ${plural(total, "sesión corta", "sesiones cortas")} antes de tu examen, solo de lo que fallaste.`
      : "Sesiones cortas solo de lo que fallaste, antes de tu examen.");

  /* ---------- Pestañas ---------- */
  const verExplicado = !!clase.repaso || (flojos > 0 && (trabajando || conError));
  const verPractica = !!clase.practica?.length || (flojos > 0 && (trabajando || conError));
  const conPestanas = verExplicado || verPractica;
  const marca = (listo: boolean): "trabajando" | "error" | undefined =>
    listo ? undefined : trabajando ? "trabajando" : conError ? "error" : undefined;

  const opciones: { id: IdPestana; texto: string; corto?: string; cuenta?: number; marca?: "trabajando" | "error" }[] = [
    { id: "agenda", texto: "Agenda", marca: marca(!!agenda) },
  ];
  if (verExplicado) {
    opciones.push({ id: "explicado", texto: "Explicado de otra forma", corto: "Explicado", marca: marca(!!clase.repaso) });
  }
  if (verPractica) {
    opciones.push({
      id: "practica",
      texto: "Práctica",
      cuenta: clase.practica?.length || undefined,
      marca: marca(!!clase.practica?.length),
    });
  }
  const activa: IdPestana = opciones.some((o) => o.id === pestana) ? pestana : "agenda";

  const propsPanel = (id: IdPestana) =>
    conPestanas
      ? {
          role: "tabpanel" as const,
          id: idPanel(idBase, id),
          "aria-labelledby": idPestana(idBase, id),
          hidden: activa !== id,
          tabIndex: 0,
        }
      : {};

  /* ---------- Contenido de cada parte ---------- */
  const temasFlojos = diag.temas_a_repasar.map((t) => nombre(t.tema_id));
  const programados = movs.filter((m) => m.agente === "planificador" && m.tipo === "herramienta").map((m) => m.msg);
  const programado = (titulo: string) => programados.find((m) => m.startsWith(`${titulo} →`));

  let contenidoAgenda: ReactNode;
  if (agenda) {
    contenidoAgenda = (
      <>
        <Semana clase={clase} agenda={agenda} onIr={onIr} />
        <Salidas clase={clase} agenda={agenda} />
      </>
    );
  } else if (trabajando) {
    const reev = programado("Reevaluación");
    contenidoAgenda = (
      <TrabajandoAgente
        agente="planificador"
        titulo="El Planificador está buscando tus horas libres"
        detalle={ultimoMsg(movs, "planificador")}
        entregables={[
          ...diag.sesiones.map((s) => {
            const m = programado(s.titulo);
            return { texto: m ? m.replace(" → ", " · ") : `${s.titulo} · ${s.duracion_min} min`, listo: !!m };
          }),
          {
            texto: reev ? reev.replace(" → ", " · ") : `Reevaluación · ${fechaCorta(diag.reevaluacion.fecha)}`,
            listo: !!reev,
          },
        ]}
      />
    );
  } else {
    contenidoAgenda = (
      <ParteVacia
        agente="planificador"
        error={conError}
        texto={conError ? "No se pudo armar tu agenda." : "Tu agenda todavía no está lista."}
      />
    );
  }

  let contenidoExplicado: ReactNode = null;
  if (clase.repaso) {
    const dominio = sim.correccion.dominio;
    contenidoExplicado = (
      <>
        <NotaAgente agente="redactor">
          El Redactor volvió a explicar solo lo que fallaste, desde otro ángulo y con ejemplos nuevos.
        </NotaAgente>
        <OtraForma
          repaso={clase.repaso}
          nombre={nombre}
          porcentaje={(id) => dominio.find((d) => d.tema_id === id)?.porcentaje}
        />
      </>
    );
  } else if (trabajando) {
    contenidoExplicado = (
      <TrabajandoAgente
        agente="redactor"
        titulo="El Redactor está escribiendo una explicación nueva"
        detalle={ultimoMsg(movs, "redactor")}
        entregables={temasFlojos.map((t) => ({ texto: t, listo: false }))}
      />
    );
  } else if (conError) {
    contenidoExplicado = <ParteVacia agente="redactor" error texto="No se pudo escribir la explicación nueva." />;
  }

  let contenidoPractica: ReactNode = null;
  if (clase.practica?.length) {
    contenidoPractica = <Practica preguntas={clase.practica} nombre={nombre} />;
  } else if (trabajando) {
    contenidoPractica = (
      <TrabajandoAgente
        agente="examinador"
        titulo="El Examinador está creando tu práctica"
        detalle={ultimoMsg(movs, "examinador")}
        entregables={temasFlojos.map((t) => ({ texto: `Preguntas de ${t}`, listo: false }))}
      />
    );
  } else if (conError) {
    contenidoPractica = <ParteVacia agente="examinador" error texto="No se pudo crear tu práctica." />;
  }

  const estiloSuperficie: ConVariables = {
    "--tono": TONO[activa],
    backgroundColor: "color-mix(in oklab, var(--tono) 60%, var(--color-papel))",
    transition: "--tono 600ms ease",
  };
  const reevaluada = clase.pasos.reevaluacion === "listo";

  return (
    <CabeceraPaso
      agentes={["planificador"]}
      rotulo="Paso 5 · Tu plan"
      titulo={
        <>
          Tu plan hasta el{" "}
          <Subrayado color="#E0699A" forma={2}>
            examen
          </Subrayado>
        </>
      }
      bajada={bajada}
      cifras={cifras}
    >
      {conError && (
        <Aviso tipo="error" titulo="Faltó una parte de tu plan" className="shadow-flotante">
          <p>{clase.errores.repaso ?? "Una parte de tu plan no se pudo preparar."}</p>
          <button
            type="button"
            className={cx(estiloBoton("secundario", "sm"), "mt-3")}
            onClick={() => void reintentar(clase.id, "repaso")}
          >
            <Icono nombre="reintentar" tamano={16} /> Reintentar lo que faltó
          </button>
        </Aviso>
      )}

      <div
        className="rounded-marco p-2 shadow-[0_1px_2px_rgb(74_46_20/0.05),0_20px_40px_-24px_rgb(74_46_20/0.35),inset_0_1px_0_rgb(255_255_255/0.6)] sm:p-4"
        style={estiloSuperficie}
      >
        {conPestanas && (
          <div className="px-1 pb-3 pt-1 sm:px-0.5 sm:pb-4 sm:pt-0">
            <Pestanas
              etiqueta="Tu plan"
              idBase={idBase}
              opciones={opciones}
              valor={activa}
              onCambio={(id) => setPestana(id as IdPestana)}
              claro
              className="sm:auto-cols-auto!"
            />
          </div>
        )}

        <div {...propsPanel("agenda")} className="space-y-3 outline-offset-4 sm:space-y-4">
          {contenidoAgenda}
        </div>
        {verExplicado && (
          <div {...propsPanel("explicado")} className="space-y-4 outline-offset-4">
            {contenidoExplicado}
          </div>
        )}
        {verPractica && (
          <div {...propsPanel("practica")} className="outline-offset-4">
            {contenidoPractica}
          </div>
        )}
      </div>

      {agenda && (
        <div className="flex justify-end pt-1">
          <button type="button" className={estiloBoton("principal", "lg")} onClick={() => onIr("reevaluacion")}>
            {reevaluada ? "Ver mi reevaluación" : "Ir a mi reevaluación"} <Icono nombre="flecha" tamano={18} />
          </button>
        </div>
      )}
    </CabeceraPaso>
  );
}
