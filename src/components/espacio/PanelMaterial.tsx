"use client";

import { useState } from "react";
import { reintentar, ultimoIntento } from "@/lib/cliente/conductor";
import { descargarApuntes, descargarDiapositivas } from "@/lib/cliente/exportar";
import type { Analisis, Apuntes, Diapositiva, ResumenYDiapositivas } from "@/lib/esquemas";
import type { Clase, Paso } from "@/lib/tipos";
import { AGENTES, Avatar } from "../agentes";
import { Aviso, Boton, Chip, Esqueleto, Icono, cx } from "../ui";

const ACENTOS = ["#E5A436", "#EF6F57", "#3D8FD1", "#4FA67A", "#8C7AE6", "#E0699A", "#17635D"];
const IMPORTANCIA = { alta: "#EF6F57", media: "#E5A436", baja: "#9A9083" } as const;

function Cargando({ agente, texto }: { agente: keyof typeof AGENTES; texto: string }) {
  return (
    <div className="rounded-3xl bg-hoja p-6 shadow-suave ring-1 ring-linea">
      <div className="flex items-center gap-3">
        <Avatar id={agente} tamano={40} activo />
        <p className="font-semibold">{texto}</p>
      </div>
      <Esqueleto lineas={5} className="mt-6" />
    </div>
  );
}

function TarjetaAnalisis({ a }: { a: Analisis }) {
  return (
    <div className="overflow-hidden rounded-3xl bg-hoja shadow-media ring-1 ring-linea">
      <div className="px-6 pb-6 pt-7 sm:px-8">
        <div className="flex items-center gap-3">
          <Avatar id="orquestador" tamano={44} />
          <div>
            <p className="titulo text-xl font-bold leading-tight">El Orquestador encontró {a.temas.length} temas</p>
            <p className="text-sm text-gris">Y le dio a cada agente su encargo</p>
          </div>
        </div>
        <p className="mt-4 max-w-2xl leading-relaxed text-tinta-2">{a.resumen_breve}</p>
        <ul className="mt-4 flex flex-wrap gap-2">
          {a.temas.map((t, i) => (
            <li
              key={t.id}
              className="flex items-center gap-2 rounded-xl bg-papel/70 py-1.5 pl-2 pr-3 text-sm ring-1 ring-linea"
              title={t.descripcion}
            >
              <span className="grid h-6 w-6 place-items-center rounded-lg text-xs font-bold text-hoja" style={{ background: ACENTOS[i % ACENTOS.length] }}>
                {i + 1}
              </span>
              <span className="font-medium">{t.nombre}</span>
              <span className="h-1.5 w-1.5 rounded-full" style={{ background: IMPORTANCIA[t.importancia] }} title={`Importancia ${t.importancia}`} />
            </li>
          ))}
        </ul>
      </div>
      <p className="bg-petroleo-suave px-6 py-4 text-[15px] leading-relaxed text-[#0F4541] sm:px-8">{a.mensaje_estudiante}</p>
    </div>
  );
}

function VistaResumen({ m }: { m: ResumenYDiapositivas }) {
  const r = m.resumen;
  return (
    <article className="rounded-3xl bg-hoja p-6 shadow-media ring-1 ring-linea sm:p-10">
      <p className="text-sm font-semibold uppercase tracking-wider text-[#8A5A00]">Resumen de una página</p>
      <p className="mt-4 rounded-2xl bg-mostaza-suave px-5 py-4 text-lg font-medium leading-relaxed">{r.idea_central}</p>
      <ol className="mt-7 space-y-3">
        {r.puntos_clave.map((p, i) => (
          <li key={i} className="flex gap-3">
            <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-tinta text-sm font-bold text-hoja">{i + 1}</span>
            <span className="leading-relaxed">{p}</span>
          </li>
        ))}
      </ol>
      <h4 className="titulo mt-9 text-lg font-bold">Conceptos</h4>
      <dl className="mt-3 grid gap-3 sm:grid-cols-2">
        {r.conceptos.map((c) => (
          <div key={c.termino} className="rounded-2xl bg-papel/70 p-4 ring-1 ring-linea">
            <dt className="font-semibold">{c.termino}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-tinta-2">{c.definicion}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-8 border-l-4 border-mostaza pl-4 text-[17px] font-medium italic leading-relaxed text-tinta-2">{r.para_recordar}</p>
    </article>
  );
}

function VistaApuntes({ a }: { a: Apuntes }) {
  const [abierta, setAbierta] = useState(0);
  return (
    <div className="space-y-3">
      {a.secciones.map((s, i) => {
        const open = abierta === i;
        const color = ACENTOS[i % ACENTOS.length];
        return (
          <section key={s.tema_id + i} className="overflow-hidden rounded-3xl bg-hoja shadow-suave ring-1 ring-linea">
            <button
              type="button"
              onClick={() => setAbierta(open ? -1 : i)}
              className="flex w-full items-center gap-4 px-5 py-4 text-left sm:px-6"
              aria-expanded={open}
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-sm font-bold text-hoja" style={{ background: color }}>
                {i + 1}
              </span>
              <span className="titulo flex-1 text-lg font-bold leading-snug">{s.titulo}</span>
              {s.momento && <Chip className="hidden sm:inline-flex">min {s.momento}</Chip>}
              <Icono nombre="abajo" className={cx("transition", open && "rotate-180")} />
            </button>
            {open && (
              <div className="border-t border-linea px-5 pb-6 pt-5 sm:px-6">
                <div className="space-y-3 leading-relaxed text-tinta-2">
                  {s.explicacion.split(/\n\s*\n/).map((p, j) => (
                    <p key={j}>{p.trim()}</p>
                  ))}
                </div>
                <h5 className="mt-6 text-sm font-bold uppercase tracking-wider" style={{ color }}>
                  Ideas clave
                </h5>
                <ul className="mt-2 space-y-1.5">
                  {s.ideas_clave.map((x, j) => (
                    <li key={j} className="flex gap-2.5 leading-relaxed">
                      <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} />
                      {x}
                    </li>
                  ))}
                </ul>
                <div className="mt-6 rounded-2xl bg-papel-2/70 p-4">
                  <p className="text-sm font-bold">Ejemplo</p>
                  <p className="mt-1 whitespace-pre-line leading-relaxed text-tinta-2">{s.ejemplo}</p>
                </div>
                {s.errores_comunes.length > 0 && (
                  <div className="mt-4 rounded-2xl bg-coral-suave/70 p-4">
                    <p className="text-sm font-bold text-[#8a2f1d]">Cuidado con</p>
                    <ul className="mt-1 space-y-1 text-tinta-2">
                      {s.errores_comunes.map((x, j) => (
                        <li key={j}>{x}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}

function MiniDiapositiva({ d, i, total, curso, temas }: { d: Diapositiva; i: number; total: number; curso: string; temas: Analisis["temas"] }) {
  const portada = i === 0;
  const cierre = i === total - 1 && total > 2;
  const it = temas.findIndex((t) => t.id === d.tema_id);
  const color = ACENTOS[(it >= 0 ? it : i) % ACENTOS.length];
  if (portada) {
    return (
      <div className="relative flex aspect-video flex-col justify-end overflow-hidden rounded-2xl bg-tinta p-[6%] text-hoja shadow-media">
        <p className="absolute left-[6%] top-[8%] text-[10px] font-bold uppercase tracking-wider text-[#b8af9f]">{curso}</p>
        <p className="titulo text-[clamp(15px,2.2vw,22px)] font-bold leading-tight">{d.titulo}</p>
        <span className="mt-2 block h-1.5 w-1/4 rounded-full bg-mostaza" />
        <p className="mt-2 line-clamp-2 text-[11px] text-[#d9d2c5]">{d.puntos.join(" · ")}</p>
      </div>
    );
  }
  return (
    <div className={cx("relative aspect-video overflow-hidden rounded-2xl p-[6%] pl-[8%] shadow-media ring-1 ring-linea", cierre ? "bg-[#F3ECDF]" : "bg-hoja")}>
      <span className="absolute inset-y-0 left-0 w-[2.5%]" style={{ background: color }} />
      <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color }}>
        {cierre ? "Para no olvidar" : it >= 0 ? temas[it].nombre : ""}
      </p>
      <p className="titulo mt-1 line-clamp-2 text-[clamp(13px,1.7vw,17px)] font-bold leading-tight">{d.titulo}</p>
      <ul className="mt-2 space-y-1">
        {d.puntos.slice(0, 4).map((p, j) => (
          <li key={j} className="flex gap-1.5 text-[11px] leading-snug text-tinta-2">
            <span className="mt-[5px] h-1 w-1 shrink-0 rounded-full bg-tinta-2" />
            <span className="line-clamp-2">{p}</span>
          </li>
        ))}
      </ul>
      <span className="absolute bottom-[5%] right-[4%] text-[9px] text-gris">{i + 1}</span>
    </div>
  );
}

function VistaDiapositivas({ clase }: { clase: Clase }) {
  const m = clase.material!;
  const temas = clase.analisis?.temas ?? [];
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {m.diapositivas.map((d, i) => (
          <figure key={i}>
            <MiniDiapositiva d={d} i={i} total={m.diapositivas.length} curso={clase.curso} temas={temas} />
            <figcaption className="mt-2 px-1 text-[13px] leading-snug text-gris">
              <span className="font-semibold text-tinta-2">Qué decir: </span>
              {d.nota}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}

type Pestana = "resumen" | "apuntes" | "diapositivas";

export function PanelMaterial({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const [pestana, setPestana] = useState<Pestana>("resumen");
  const [bajando, setBajando] = useState<string | null>(null);
  const estado = clase.pasos.material;
  const a = clase.analisis;
  const sim = ultimoIntento(clase, "simulacro");

  async function bajar(tipo: "docx" | "pptx") {
    setBajando(tipo);
    try {
      if (tipo === "docx") await descargarApuntes(clase);
      else await descargarDiapositivas(clase);
    } finally {
      setBajando(null);
    }
  }

  if (!a) {
    if (estado === "error") {
      return (
        <div className="space-y-3">
          <Aviso tipo="error">{clase.errores.material ?? "No se pudo preparar tu material."}</Aviso>
          <Boton onClick={() => void reintentar(clase.id, "material")}>
            <Icono nombre="reintentar" /> Reintentar
          </Boton>
        </div>
      );
    }
    if (clase.pasos.captura !== "listo") {
      return (
        <div className="rounded-3xl bg-hoja/70 p-8 text-center ring-1 ring-linea">
          <p className="font-semibold">Tu material aparecerá aquí</p>
          <p className="mt-1 text-sm text-gris">Primero el equipo tiene que terminar de leer tu clase.</p>
        </div>
      );
    }
    return <Cargando agente="orquestador" texto="El Orquestador está leyendo tu clase y repartiendo el trabajo…" />;
  }

  const pestanas: { id: Pestana; texto: string; listo: boolean }[] = [
    { id: "resumen", texto: "Resumen", listo: !!clase.material },
    { id: "apuntes", texto: "Apuntes por tema", listo: !!clase.apuntes },
    { id: "diapositivas", texto: "Diapositivas", listo: !!clase.material },
  ];

  return (
    <div className="space-y-6">
      <TarjetaAnalisis a={a} />

      {!sim && (
        <div className="flex flex-col gap-4 rounded-3xl bg-lavanda p-6 text-hoja shadow-media sm:flex-row sm:items-center sm:p-7">
          <Avatar id="examinador" tamano={56} className="ring-4 ring-white/30" />
          <div className="flex-1">
            {clase.examen ? (
              <>
                <p className="titulo text-xl font-bold">Tu simulacro está listo</p>
                <p className="text-[15px] text-[#f1eeff]">
                  {clase.examen.preguntas.length} preguntas · {clase.examen.minutos} minutos. Léete el material y cuando quieras,
                  ponte a prueba.
                </p>
              </>
            ) : clase.pasos.simulacro === "error" ? (
              <>
                <p className="titulo text-xl font-bold">No se pudo armar tu simulacro</p>
                <p className="text-[15px] text-[#f1eeff]">{clase.errores.simulacro}</p>
              </>
            ) : (
              <>
                <p className="titulo text-xl font-bold">El Examinador está armando tu simulacro</p>
                <p className="text-[15px] text-[#f1eeff]">Mientras tanto, revisa tu resumen y tus apuntes.</p>
              </>
            )}
          </div>
          {clase.examen ? (
            <Boton variante="secundario" tamano="lg" onClick={() => onIr("simulacro")}>
              Empezar simulacro <Icono nombre="flecha" />
            </Boton>
          ) : clase.pasos.simulacro === "error" ? (
            <Boton variante="secundario" onClick={() => void reintentar(clase.id, "simulacro")}>
              <Icono nombre="reintentar" /> Reintentar
            </Boton>
          ) : null}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-papel-2/80 p-1">
          {pestanas.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setPestana(p.id)}
              className={cx(
                "inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-semibold transition",
                pestana === p.id ? "bg-hoja text-tinta shadow-suave" : "text-gris hover:text-tinta",
              )}
            >
              {p.texto}
              {!p.listo && estado === "en_curso" && <span className="h-1.5 w-1.5 rounded-full bg-mostaza" />}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Boton variante="secundario" tamano="sm" disabled={!clase.apuntes && !clase.material} onClick={() => void bajar("docx")}>
            <Icono nombre="descargar" tamano={16} /> {bajando === "docx" ? "Preparando…" : "Apuntes (Word)"}
          </Boton>
          <Boton variante="secundario" tamano="sm" disabled={!clase.material} onClick={() => void bajar("pptx")}>
            <Icono nombre="descargar" tamano={16} /> {bajando === "pptx" ? "Preparando…" : "Diapositivas"}
          </Boton>
        </div>
      </div>

      {estado === "error" && (
        <div className="space-y-3">
          <Aviso tipo="error">{clase.errores.material ?? "Una parte del material no se pudo preparar."}</Aviso>
          <Boton variante="secundario" onClick={() => void reintentar(clase.id, "material")}>
            <Icono nombre="reintentar" /> Reintentar lo que faltó
          </Boton>
        </div>
      )}

      {pestana === "resumen" &&
        (clase.material ? <VistaResumen m={clase.material} /> : estado !== "error" && <Cargando agente="redactor" texto="El Redactor está escribiendo tu resumen…" />)}
      {pestana === "apuntes" &&
        (clase.apuntes ? <VistaApuntes a={clase.apuntes} /> : estado !== "error" && <Cargando agente="redactor" texto="El Redactor está escribiendo tus apuntes por tema…" />)}
      {pestana === "diapositivas" &&
        (clase.material ? <VistaDiapositivas clase={clase} /> : estado !== "error" && <Cargando agente="redactor" texto="El Redactor está armando tus diapositivas…" />)}
    </div>
  );
}
