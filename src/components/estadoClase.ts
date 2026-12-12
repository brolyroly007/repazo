/*
 * Estado de una clase en datos simples, para que todas las pantallas cuenten lo mismo:
 * la fase del ciclo, las notas, cuántos temas domina, a quién le toca y un dato corto
 * por paso (el que se ve en el riel). Es puro: no lee la fecha de hoy ni el navegador.
 */
import { ZONA_POR_DEFECTO, fechaLegible, hoyEn } from "@/lib/fechas";
import type { Clase, DominioTema, Intento, Paso } from "@/lib/tipos";

export type Fase =
  | "error"
  | "preparando"
  | "simulacro_listo"
  | "corrigiendo"
  | "repaso"
  | "reevaluacion_lista"
  | "listo"
  | "refuerzo"
  | "repasar"
  | "corregido"
  | "nueva";

export interface ResumenClase {
  /** Título de la clase; si falta, «Clase del viernes 11 de diciembre». Nunca el nombre del archivo. */
  titulo: string;
  /** clase.curso || analisis.curso || «Tu clase». */
  curso: string;
  fase: Fase;
  /** Nota del último simulacro corregido (sobre 20). */
  notaSimulacro?: number;
  /** Nota de la última reevaluación corregida (sobre 20). Solo existe si hubo una. */
  notaReevaluacion?: number;
  /** Temas de la clase (los del análisis; si no hay, los medidos). */
  temasTotal?: number;
  /** Temas en «domina» según la última evaluación que incluyó a cada tema. */
  dominados?: number;
  /** Temas en «flojo» en el último simulacro corregido. */
  flojosAntes?: number;
  /** Temas que siguen en «flojo» después de la reevaluación. Solo existe si hubo una reevaluación corregida. */
  flojosAhora?: number;
  /** Temas «en_progreso» según la última evaluación que incluyó a cada tema. */
  aMedias?: number;
  /** Sesiones de repaso de la agenda. */
  sesiones?: { hechas: number; total: number };
  siguientePaso?: "listo_para_examen" | "un_refuerzo_mas" | "repasar_de_nuevo";
  /** Lo que le toca hacer al estudiante (no depende de si hay agentes trabajando: eso lo decide quien lo muestra). */
  teToca?: { titulo: string; detalle: string; paso: Paso };
  /** Un dato corto por paso: «11 min», «7 temas», «14/20», «2 flojos», «1/3», «20/20», «Por rendir»… */
  datoPaso: Record<Paso, string>;
  /** Minutos de grabación (suma de las fuentes de audio y video). */
  minutosAudio?: number;
  /** Palabras del texto de la clase (sin encabezados ni marcas de tiempo). */
  palabras?: number;
}

export const ETIQUETA_PASO: Record<Paso, { largo: string; corto: string }> = {
  captura: { largo: "Tu clase", corto: "Clase" },
  material: { largo: "Material", corto: "Material" },
  simulacro: { largo: "Simulacro", corto: "Simulacro" },
  diagnostico: { largo: "Diagnóstico", corto: "Diagnóstico" },
  repaso: { largo: "Plan de repaso", corto: "Plan" },
  reevaluacion: { largo: "Reevaluación", corto: "Reevaluación" },
};

const PASOS_ORDEN: Paso[] = ["captura", "material", "simulacro", "diagnostico", "repaso", "reevaluacion"];

/* ---------- Ayudas internas ---------- */

/** 13.5 → «13,5»; 14 → «14». */
function numero(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1).replace(".", ",");
}

function contar(n: number, uno: string, varios: string): string {
  return `${n} ${n === 1 ? uno : varios}`;
}

/** Los intentos en el orden en que se rindieron. */
function enOrden(c: Clase): Intento[] {
  return [...c.intentos].sort((a, b) => a.inicio.localeCompare(b.inicio));
}

function ultimoDeTipo(c: Clase, tipo: Intento["tipo"]): Intento | undefined {
  return [...c.intentos].reverse().find((i) => i.tipo === tipo);
}

/** Nivel actual de cada tema: el de la última evaluación corregida que lo incluyó. */
function dominioActual(c: Clase): Map<string, DominioTema> {
  const mapa = new Map<string, DominioTema>();
  for (const i of enOrden(c)) {
    for (const d of i.correccion?.dominio ?? []) mapa.set(d.tema_id, d);
  }
  return mapa;
}

function cuantos(dominio: Iterable<DominioTema>, nivel: DominioTema["nivel"]): number {
  let n = 0;
  for (const d of dominio) if (d.nivel === nivel) n++;
  return n;
}

/** «Clase del viernes 11 de diciembre», con la fecha de creación en la zona del estudiante. */
function tituloDeRespaldo(c: Clase): string {
  const momento = new Date(c.creadaEn);
  if (Number.isNaN(momento.getTime())) return "Tu clase";
  try {
    return `Clase del ${fechaLegible(hoyEn(c.agenda?.zona || ZONA_POR_DEFECTO, momento))}`;
  } catch {
    return `Clase del ${fechaLegible(c.creadaEn.slice(0, 10))}`;
  }
}

function contarPalabras(texto: string): number {
  return texto
    .split("\n")
    .filter((l) => !/^\s*#{1,6}\s/.test(l)) // encabezados que agrega la app («## Grabación de la clase…»)
    .join(" ")
    .replace(/\[\d{1,2}:\d{2}(?::\d{2})?\]/g, " ") // marcas de tiempo [0:32]
    .split(/\s+/)
    .filter((p) => /[\p{L}\p{N}]/u.test(p)).length;
}

/* ---------- Resumen ---------- */

export function resumenClase(c: Clase): ResumenClase {
  const pasos = c.pasos;
  const simulacro = ultimoDeTipo(c, "simulacro");
  const reev = ultimoDeTipo(c, "reevaluacion");
  const simCorregido = simulacro?.correccion;
  const reevCorregida = reev?.correccion;

  // Notas y dominio
  const notaSimulacro = simCorregido?.nota20;
  const notaReevaluacion = reevCorregida?.nota20;
  const actual = dominioActual(c);
  const medidos = [...actual.values()];
  const hayMedicion = medidos.length > 0;
  const temasTotal = c.analisis?.temas.length || (hayMedicion ? medidos.length : undefined);
  const flojosAntes = simCorregido ? cuantos(simCorregido.dominio, "flojo") : undefined;
  const flojosAhora = reevCorregida ? cuantos(medidos, "flojo") : undefined;
  const dominados = hayMedicion ? cuantos(medidos, "domina") : undefined;
  const aMedias = hayMedicion ? cuantos(medidos, "en_progreso") : undefined;

  // Agenda
  const eventos = c.agenda?.eventos ?? [];
  const sesionesAgenda = eventos.filter((e) => e.tipo === "sesion");
  const sesiones = sesionesAgenda.length
    ? { hechas: sesionesAgenda.filter((e) => e.hecha).length, total: sesionesAgenda.length }
    : undefined;
  const reevAgendada = eventos
    .filter((e) => e.tipo === "reevaluacion" && !e.hecha)
    .sort((a, b) => a.inicio.localeCompare(b.inicio))[0];

  // Grabación y texto
  const segundos = c.fuentes
    .filter((f) => f.tipo === "audio" || f.tipo === "video")
    .reduce((s, f) => s + (f.duracionSeg ?? 0), 0);
  const minutosAudio = segundos > 0 ? Math.max(1, Math.round(segundos / 60)) : undefined;
  const palabras = c.texto?.trim() ? contarPalabras(c.texto) : undefined;
  const archivos = c.fuentes.filter((f) => f.tipo !== "texto").length;

  // Estados derivados
  const simulacroPorRendir = !!c.examen && !simulacro && pasos.simulacro === "pendiente";
  const reevPorRendir = !!c.examenReevaluacion && pasos.reevaluacion === "pendiente";
  const siguientePaso = c.ajuste?.siguiente_paso;

  // Fase (en el orden de la especificación)
  let fase: Fase;
  if (PASOS_ORDEN.some((p) => pasos[p] === "error")) fase = "error";
  else if (PASOS_ORDEN.some((p) => pasos[p] === "en_curso")) fase = "preparando";
  else if (siguientePaso === "listo_para_examen") fase = "listo";
  else if (siguientePaso === "un_refuerzo_mas") fase = "refuerzo";
  else if (siguientePaso === "repasar_de_nuevo") fase = "repasar";
  else if (c.examenReevaluacion) fase = "reevaluacion_lista";
  else if (reevAgendada) fase = "repaso";
  else if (simulacro && !simCorregido) fase = "corrigiendo";
  else if (c.examen && !simulacro) fase = "simulacro_listo";
  else if (simCorregido) fase = "corregido";
  else fase = "nueva";

  // Te toca
  let teToca: ResumenClase["teToca"];
  const sesionesPendientes = sesionesAgenda.filter(
    (e) => !e.hecha && (!reevAgendada || e.inicio <= reevAgendada.inicio),
  ).length;
  const cicloCerrado = siguientePaso === "listo_para_examen";
  if (simulacroPorRendir) {
    teToca = {
      titulo: "Te toca: tu simulacro",
      detalle: "Tu simulacro está listo. Cuando lo rindas, el Corrector lo califica.",
      paso: "simulacro",
    };
  } else if (reevPorRendir && sesionesPendientes > 0) {
    teToca = {
      titulo: "Te toca: tu reevaluación",
      detalle: "Tus preguntas nuevas ya están listas. Mide si de verdad mejoraste.",
      paso: "reevaluacion",
    };
  } else if (!cicloCerrado && sesionesPendientes > 0 && (reevAgendada || !reev)) {
    teToca = {
      titulo: "Te toca: tu sesión de repaso",
      detalle: `Tienes ${contar(sesionesPendientes, "sesión", "sesiones")} por hacer antes de tu reevaluación.`,
      paso: "repaso",
    };
  } else if (reevPorRendir || (!cicloCerrado && reevAgendada && pasos.reevaluacion !== "en_curso")) {
    teToca = {
      titulo: "Te toca: tu reevaluación",
      detalle: "Ya hiciste tus sesiones. Mide si de verdad mejoraste.",
      paso: "reevaluacion",
    };
  }

  // Un dato por paso
  const comun = (p: Paso): string | null =>
    pasos[p] === "error" ? "Revisar" : pasos[p] === "en_curso" ? "Trabajando" : null;

  const datoPaso = {} as Record<Paso, string>;
  for (const p of PASOS_ORDEN) {
    const fijo = comun(p);
    if (fijo) {
      datoPaso[p] = fijo;
      continue;
    }
    const listo = pasos[p] === "listo";
    switch (p) {
      case "captura":
        datoPaso[p] = listo
          ? minutosAudio
            ? `${minutosAudio} min`
            : archivos
              ? contar(archivos, "archivo", "archivos")
              : "Lista"
          : "Por hacer";
        break;
      case "material":
        datoPaso[p] = listo
          ? c.analisis?.temas.length
            ? contar(c.analisis.temas.length, "tema", "temas")
            : "Listo"
          : "Por hacer";
        break;
      case "simulacro":
        datoPaso[p] =
          listo && notaSimulacro !== undefined
            ? `${numero(notaSimulacro)}/20`
            : simulacroPorRendir
              ? "Por rendir"
              : listo
                ? "Listo"
                : "Por hacer";
        break;
      case "diagnostico":
        datoPaso[p] = listo
          ? flojosAntes !== undefined
            ? contar(flojosAntes, "flojo", "flojos")
            : "Listo"
          : "Por hacer";
        break;
      case "repaso":
        datoPaso[p] = listo ? (sesiones ? `${sesiones.hechas}/${sesiones.total}` : "Listo") : "Por hacer";
        break;
      case "reevaluacion":
        datoPaso[p] = reevPorRendir
          ? "Por rendir"
          : listo && notaReevaluacion !== undefined
            ? `${numero(notaReevaluacion)}/20`
            : listo
              ? "Listo"
              : "Por hacer";
        break;
    }
  }

  return {
    titulo: c.titulo?.trim() || c.analisis?.titulo_clase?.trim() || tituloDeRespaldo(c),
    curso: c.curso?.trim() || c.analisis?.curso?.trim() || "Tu clase",
    fase,
    notaSimulacro,
    notaReevaluacion,
    temasTotal,
    dominados,
    flojosAntes,
    flojosAhora,
    aMedias,
    sesiones,
    siguientePaso,
    teToca,
    datoPaso,
    minutosAudio,
    palabras,
  };
}

/* ---------- Textos ---------- */

/** «Dominas 5 de 7 temas. Te faltan 2.» Solo cuenta como faltante lo que está en «flojo». */
export function titularDominio(dominio: DominioTema[]): string {
  const t = dominio.length;
  if (!t) return "";
  const d = cuantos(dominio, "domina");
  const f = cuantos(dominio, "flojo");
  const m = cuantos(dominio, "en_progreso");
  const base = `Dominas ${d} de ${t} ${t === 1 ? "tema" : "temas"}.`;
  const medias = m > 0 ? ` Y ${m} a medias.` : "";
  if (f >= 2) return `${base} Te faltan ${f}.${medias}`;
  if (f === 1) return `${base} Te falta 1.${medias}`;
  if (m > 0) return `${base} ${m} a medias.`;
  return t === 1 ? "Dominas el tema." : `Dominas los ${t} temas.`;
}

/** «Listo para el examen» · «Un refuerzo más» · «Repasar de nuevo» («» si no hay). */
export function textoSiguientePaso(s: ResumenClase["siguientePaso"]): string {
  if (s === "listo_para_examen") return "Todo listo para el examen";
  if (s === "un_refuerzo_mas") return "Un refuerzo más";
  if (s === "repasar_de_nuevo") return "Repasar de nuevo";
  return "";
}
