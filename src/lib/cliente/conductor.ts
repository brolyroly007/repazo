"use client";

import { upload } from "@vercel/blob/client";
import { useSyncExternalStore } from "react";
import { anotar, cambiarClase, crearClase, leerClase } from "./almacen";
import { llamarAgente } from "./agentes";
import { tokenGoogle } from "./google";
import { sumarDias, ZONA_POR_DEFECTO, hoyEn, duracionLegible } from "../fechas";
import type {
  Ajuste,
  Analisis,
  Apuntes,
  Diagnostico,
  Examen,
  Pregunta,
  Repaso,
  ResumenYDiapositivas,
} from "../esquemas";
import type {
  ActividadAgente,
  Agenda,
  AgenteId,
  Clase,
  Correccion,
  DominioTema,
  EstadoPaso,
  EventoAgente,
  Fuente,
  Intento,
  Paso,
  Preferencias,
  RespuestaPregunta,
  TipoFuente,
} from "../tipos";

/*
 * El "director" del lado del navegador: llama a cada agente en el orden que toca,
 * en paralelo cuando se puede, y guarda cada resultado apenas llega.
 * Las decisiones de contenido (qué temas, cuántas preguntas, qué repasar, cuándo)
 * las toma el Orquestador y el Planificador; este archivo solo las ejecuta.
 */

export const zona = (): string => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || ZONA_POR_DEFECTO;
  } catch {
    return ZONA_POR_DEFECTO;
  }
};

/* ---------- Agentes trabajando ahora (solo en memoria) ---------- */

const activos = new Map<string, Map<AgenteId, number>>();
const oyentesActivos = new Set<() => void>();
const enMarcha = new Set<string>();
let fotoActivos = new Map<string, AgenteId[]>();

function avisarActivos() {
  fotoActivos = new Map([...activos].map(([id, m]) => [id, [...m.keys()]]));
  oyentesActivos.forEach((f) => f());
}

function activar(id: string, agente: AgenteId) {
  if (!activos.has(id)) activos.set(id, new Map());
  const m = activos.get(id)!;
  m.set(agente, (m.get(agente) ?? 0) + 1);
  avisarActivos();
}

function desactivar(id: string, agente: AgenteId) {
  const m = activos.get(id);
  if (!m) return;
  const n = (m.get(agente) ?? 1) - 1;
  if (n <= 0) m.delete(agente);
  else m.set(agente, n);
  avisarActivos();
}

const VACIO: AgenteId[] = [];
export function useAgentesActivos(id: string): AgenteId[] {
  return useSyncExternalStore(
    (f) => {
      oyentesActivos.add(f);
      return () => oyentesActivos.delete(f);
    },
    () => fotoActivos.get(id) ?? VACIO,
    () => VACIO,
  );
}

/* ---------- Utilidades ---------- */

function marcar(id: string, paso: Paso, estado: EstadoPaso, error?: string) {
  cambiarClase(id, (c) => ({
    ...c,
    pasos: { ...c.pasos, [paso]: estado },
    errores: { ...c.errores, [paso]: error },
  }));
}

function registrar(id: string) {
  return (e: EventoAgente) => {
    if (e.t === "progreso") {
      // El avance reemplaza al aviso de avance anterior del mismo agente (no llena la lista).
      cambiarClase(id, (c) => {
        const ultimo = c.actividad.at(-1);
        const nuevo: ActividadAgente = {
          id: crypto.randomUUID(),
          agente: e.agente,
          tipo: "progreso",
          msg: e.msg,
          en: new Date().toISOString(),
        };
        const actividad =
          ultimo && ultimo.tipo === "progreso" && ultimo.agente === e.agente
            ? [...c.actividad.slice(0, -1), nuevo]
            : [...c.actividad.slice(-199), nuevo];
        return { ...c, actividad };
      });
      return;
    }
    if (e.t === "log") anotar(id, { agente: e.agente, tipo: "log", msg: e.msg });
    if (e.t === "herramienta") {
      anotar(id, { agente: e.agente, tipo: "herramienta", msg: e.msg, detalle: e.herramienta });
    }
    if (e.t === "decision") {
      anotar(id, { agente: e.agente, tipo: "decision", msg: e.decision.que, detalle: e.decision.por_que });
    }
  };
}

async function llamar<T>(id: string, agente: AgenteId, ruta: string, cuerpo: unknown): Promise<T> {
  activar(id, agente);
  try {
    return await llamarAgente<T>(ruta, cuerpo, registrar(id));
  } catch (err) {
    anotar(id, { agente, tipo: "error", msg: err instanceof Error ? err.message : "Falló este paso." });
    throw err;
  } finally {
    desactivar(id, agente);
  }
}

function mensaje(err: unknown): string {
  return err instanceof Error ? err.message : "Algo salió mal. Vuelve a intentarlo.";
}

async function unaVez(id: string, paso: string, trabajo: () => Promise<void>) {
  const clave = `${id}:${paso}`;
  if (enMarcha.has(clave)) return;
  enMarcha.add(clave);
  try {
    await trabajo();
  } finally {
    enMarcha.delete(clave);
  }
}

export function pasoEnMarcha(id: string, paso: string): boolean {
  return enMarcha.has(`${id}:${paso}`);
}

/** Si se recargó la página a mitad de un paso, ese paso quedó colgado: se marca para reintentar. */
export function revisarInterrumpidos(id: string) {
  const c = leerClase(id);
  if (!c) return;
  for (const [paso, estado] of Object.entries(c.pasos) as [Paso, EstadoPaso][]) {
    if (estado === "en_curso" && ![...enMarcha].some((k) => k.startsWith(`${id}:`))) {
      marcar(id, paso, "error", "Se interrumpió (se cerró o recargó la página). Vuelve a intentarlo.");
    }
  }
}

/* ---------- 1. Captura ---------- */

const archivos = new Map<string, File>();

export function tipoDeArchivo(f: File): TipoFuente | null {
  const n = f.name.toLowerCase();
  if (f.type.startsWith("audio/") || /\.(mp3|m4a|wav|ogg|opus|aac|flac|webm)$/.test(n)) {
    return f.type.startsWith("video/") ? "video" : "audio";
  }
  if (f.type.startsWith("video/") || /\.(mp4|mov|mkv|avi)$/.test(n)) return "video";
  if (f.type === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (/^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/.test(n)) return "imagen";
  if (n.endsWith(".pptx")) return "pptx";
  if (n.endsWith(".docx")) return "docx";
  if (f.type === "text/plain" || n.endsWith(".txt")) return "texto";
  return null;
}

const MIME: Partial<Record<TipoFuente, string>> = {
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  texto: "text/plain",
  pdf: "application/pdf",
};

function nombreSeguro(nombre: string): string {
  const limpio = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(-80);
  return limpio || "archivo";
}

export interface DatosNuevaClase {
  curso: string;
  fechaExamen: string;
  preocupacion: string;
  preferencias: Preferencias;
  archivos: File[];
  texto?: string;
  tituloTexto?: string;
}

export async function nuevaClase(d: DatosNuevaClase): Promise<string> {
  const id = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const ahora = new Date().toISOString();
  const fuentes: Fuente[] = [];
  for (const f of d.archivos) {
    const tipo = tipoDeArchivo(f);
    if (!tipo) continue;
    const fid = crypto.randomUUID().slice(0, 8);
    archivos.set(fid, f);
    fuentes.push({ id: fid, tipo, nombre: f.name, tamano: f.size, estado: "pendiente" });
  }
  const textoPegado = d.texto?.trim() ?? "";
  if (textoPegado) {
    fuentes.push({
      id: crypto.randomUUID().slice(0, 8),
      tipo: "texto",
      nombre: d.tituloTexto || "Texto pegado",
      tamano: textoPegado.length,
      estado: "listo",
    });
  }

  const clase: Clase = {
    id,
    creadaEn: ahora,
    actualizadaEn: ahora,
    titulo: "",
    curso: d.curso.trim(),
    fechaExamen: d.fechaExamen,
    preocupacion: d.preocupacion.trim(),
    preferencias: d.preferencias,
    fuentes,
    texto: textoPegado ? `## ${d.tituloTexto || "Texto de la clase"}\n${textoPegado}` : "",
    intentos: [],
    pasos: {
      captura: "en_curso",
      material: "pendiente",
      simulacro: "pendiente",
      diagnostico: "pendiente",
      repaso: "pendiente",
      reevaluacion: "pendiente",
    },
    errores: {},
    actividad: [],
  };
  await crearClase(clase);
  void procesarCaptura(id);
  return id;
}

function cambiarFuente(id: string, fid: string, cambio: Partial<Fuente>) {
  cambiarClase(id, (c) => ({
    ...c,
    fuentes: c.fuentes.map((f) => (f.id === fid ? { ...f, ...cambio } : f)),
  }));
}

async function procesarFuente(id: string, fuente: Fuente): Promise<string> {
  const archivo = archivos.get(fuente.id);
  if (!archivo) throw new Error("El archivo ya no está disponible: vuelve a agregarlo.");
  const esGrabacion = fuente.tipo === "audio" || fuente.tipo === "video";
  const agente: AgenteId = esGrabacion ? "transcriptor" : "lector";

  cambiarFuente(id, fuente.id, { estado: "subiendo", avance: 0, error: undefined });
  anotar(id, {
    agente,
    tipo: "log",
    msg: `Recibí «${fuente.nombre}» (${(fuente.tamano / 1024 / 1024).toFixed(1)} MB). Subiendo…`,
  });
  let ultimo = 0;
  const blob = await upload(`clases/${id}/${nombreSeguro(fuente.nombre)}`, archivo, {
    access: "public",
    handleUploadUrl: "/api/subir",
    multipart: archivo.size > 40 * 1024 * 1024,
    contentType: archivo.type || MIME[fuente.tipo],
    onUploadProgress: ({ percentage }) => {
      if (percentage - ultimo >= 2 || percentage === 100) {
        ultimo = percentage;
        cambiarFuente(id, fuente.id, { avance: percentage / 100 });
      }
    },
  });

  cambiarFuente(id, fuente.id, { estado: "procesando", avance: 1 });
  if (esGrabacion) {
    const r = await llamar<{ texto: string; duracion: number }>(id, "transcriptor", "/api/agentes/transcriptor", {
      url: blob.url,
      nombre: fuente.nombre,
    });
    cambiarFuente(id, fuente.id, { estado: "listo", duracionSeg: r.duracion });
    return `## Grabación de la clase: ${fuente.nombre} (${duracionLegible(r.duracion)})\n${r.texto}`;
  }
  const r = await llamar<{ texto: string }>(id, "lector", "/api/agentes/lector", {
    url: blob.url,
    nombre: fuente.nombre,
    tipo: fuente.tipo,
  });
  cambiarFuente(id, fuente.id, { estado: "listo" });
  archivos.delete(fuente.id);
  return r.texto;
}

export async function procesarCaptura(id: string) {
  await unaVez(id, "captura", async () => {
    marcar(id, "captura", "en_curso");
    const c = leerClase(id);
    if (!c) return;
    const pendientes = c.fuentes.filter((f) => f.estado !== "listo");
    const resultados = await Promise.allSettled(pendientes.map((f) => procesarFuente(id, f)));

    const partes: string[] = [];
    resultados.forEach((r, i) => {
      if (r.status === "fulfilled") partes.push(r.value);
      else cambiarFuente(id, pendientes[i].id, { estado: "error", error: mensaje(r.reason) });
    });

    cambiarClase(id, (clase) => ({
      ...clase,
      texto: [clase.texto, ...partes].filter(Boolean).join("\n\n"),
    }));

    const fallidas = resultados.filter((r) => r.status === "rejected");
    const actual = leerClase(id)!;
    if (actual.texto.trim().length < 40) {
      marcar(
        id,
        "captura",
        "error",
        fallidas.length ? mensaje((fallidas[0] as PromiseRejectedResult).reason) : "No llegó contenido de la clase.",
      );
      return;
    }
    marcar(id, "captura", "listo");
    if (fallidas.length) {
      anotar(id, {
        agente: "orquestador",
        tipo: "log",
        msg: `Sigo con lo que sí llegó: ${fallidas.length} archivo(s) no se pudieron leer.`,
      });
    }
  });
  if (leerClase(id)?.pasos.captura === "listo") await prepararMaterial(id);
}

/* ---------- 2. Material y simulacro ---------- */

function describirMaterial(c: Clase): string {
  const partes = c.fuentes
    .filter((f) => f.estado === "listo")
    .map((f) => {
      if (f.tipo === "audio" || f.tipo === "video") {
        return `grabación de ${f.duracionSeg ? duracionLegible(f.duracionSeg) : "la clase"}`;
      }
      if (f.tipo === "pdf") return `PDF «${f.nombre}»`;
      if (f.tipo === "imagen") return `foto «${f.nombre}»`;
      if (f.tipo === "pptx") return `diapositivas «${f.nombre}»`;
      if (f.tipo === "docx") return `documento «${f.nombre}»`;
      return "texto de la clase";
    });
  return partes.join(" + ") || "texto de la clase";
}

export async function prepararMaterial(id: string) {
  await unaVez(id, "material", async () => {
    const c0 = leerClase(id);
    if (!c0) return;
    marcar(id, "material", "en_curso");
    if (!c0.examen) marcar(id, "simulacro", "en_curso");

    let analisis = c0.analisis;
    if (!analisis) {
      try {
        analisis = await llamar<Analisis>(id, "orquestador", "/api/agentes/orquestador", {
          fase: "analisis",
          texto: c0.texto,
          curso: c0.curso,
          preocupacion: c0.preocupacion,
          fechaExamen: c0.fechaExamen,
          zona: zona(),
          material: describirMaterial(c0),
        });
      } catch (err) {
        marcar(id, "material", "error", mensaje(err));
        if (!c0.examen) marcar(id, "simulacro", "error", mensaje(err));
        return;
      }
      const a = analisis;
      cambiarClase(id, (c) => ({
        ...c,
        analisis: a,
        titulo: a.titulo_clase,
        curso: c.curso || a.curso,
      }));
      const n = a.encargo_examinador.preguntas.reduce((s, p) => s + p.opcion_multiple + p.desarrollo, 0);
      anotar(id, {
        agente: "orquestador",
        tipo: "log",
        msg: `Reparto: el Redactor hace resumen, apuntes y ${a.encargo_redactor.numero_diapositivas} diapositivas; el Examinador, un simulacro de ${n} preguntas.`,
      });
    }

    const c = leerClase(id)!;
    const base = { texto: c.texto, analisis };
    const tareas: Promise<void>[] = [];
    if (!c.material) {
      tareas.push(
        llamar<ResumenYDiapositivas>(id, "redactor", "/api/agentes/redactor", { encargo: "resumen", ...base }).then(
          (material) => cambiarClase(id, (x) => ({ ...x, material })),
        ),
      );
    }
    if (!c.apuntes) {
      tareas.push(
        llamar<Apuntes>(id, "redactor", "/api/agentes/redactor", { encargo: "apuntes", ...base }).then((apuntes) =>
          cambiarClase(id, (x) => ({ ...x, apuntes })),
        ),
      );
    }
    const examenTarea = c.examen
      ? Promise.resolve()
      : llamar<Examen>(id, "examinador", "/api/agentes/examinador", { encargo: "simulacro", ...base }).then(
          (examen) => {
            cambiarClase(id, (x) => ({ ...x, examen }));
            marcar(id, "simulacro", "pendiente");
          },
        );

    const [material, simulacro] = await Promise.all([
      Promise.allSettled(tareas),
      Promise.allSettled([examenTarea]),
    ]);
    const fallo = material.find((r) => r.status === "rejected") as PromiseRejectedResult | undefined;
    if (fallo) marcar(id, "material", "error", mensaje(fallo.reason));
    else marcar(id, "material", "listo");
    if (simulacro[0].status === "rejected") marcar(id, "simulacro", "error", mensaje(simulacro[0].reason));
  });
}

/* ---------- 3. Simulacro, corrección y diagnóstico ---------- */

export function ultimoIntento(c: Clase, tipo: Intento["tipo"]): Intento | undefined {
  return [...c.intentos].reverse().find((i) => i.tipo === tipo);
}

export async function entregarSimulacro(
  id: string,
  respuestas: Record<string, RespuestaPregunta>,
  inicio: string,
) {
  const c = leerClase(id);
  if (!c?.examen) return;
  const intento: Intento = {
    id: crypto.randomUUID().slice(0, 8),
    tipo: "simulacro",
    examen: c.examen,
    respuestas,
    inicio,
    fin: new Date().toISOString(),
  };
  cambiarClase(id, (x) => ({ ...x, intentos: [...x.intentos, intento] }));
  await corregirYDiagnosticar(id);
}

export async function corregirYDiagnosticar(id: string) {
  await unaVez(id, "simulacro", async () => {
    const c = leerClase(id);
    const intento = c && ultimoIntento(c, "simulacro");
    if (!c?.analisis || !intento) return;
    if (!intento.correccion) {
      marcar(id, "simulacro", "en_curso");
      try {
        const correccion = await llamar<Correccion>(id, "corrector", "/api/agentes/corrector", {
          texto: c.texto,
          analisis: c.analisis,
          examen: intento.examen,
          respuestas: intento.respuestas,
        });
        cambiarClase(id, (x) => ({
          ...x,
          intentos: x.intentos.map((i) => (i.id === intento.id ? { ...i, correccion } : i)),
        }));
        marcar(id, "simulacro", "listo");
      } catch (err) {
        marcar(id, "simulacro", "error", mensaje(err));
        return;
      }
    }
  });
  const c = leerClase(id);
  if (c?.pasos.simulacro === "listo" && !c.diagnostico) await diagnosticar(id);
}

export async function diagnosticar(id: string) {
  await unaVez(id, "diagnostico", async () => {
    const c = leerClase(id);
    const intento = c && ultimoIntento(c, "simulacro");
    if (!c?.analisis || !intento?.correccion) return;
    marcar(id, "diagnostico", "en_curso");
    try {
      const diagnostico = await llamar<Diagnostico>(id, "orquestador", "/api/agentes/orquestador", {
        fase: "diagnostico",
        texto: c.texto,
        analisis: c.analisis,
        intento: { examen: intento.examen, respuestas: intento.respuestas, correccion: intento.correccion },
        fechaExamen: c.fechaExamen,
        zona: zona(),
        preferencias: c.preferencias,
      });
      cambiarClase(id, (x) => ({ ...x, diagnostico }));
      marcar(id, "diagnostico", "listo");
    } catch (err) {
      marcar(id, "diagnostico", "error", mensaje(err));
    }
  });
  if (leerClase(id)?.pasos.diagnostico === "listo") await armarRepaso(id);
}

/* ---------- 4. Repaso: contenido, práctica y agenda ---------- */

function temasFlojos(c: Clase): DominioTema[] {
  const intento = ultimoIntento(c, "simulacro");
  const dominio = intento?.correccion?.dominio ?? [];
  const pedidos = c.diagnostico?.temas_a_repasar.map((t) => t.tema_id) ?? [];
  const flojos = dominio.filter((d) => pedidos.includes(d.tema_id));
  if (flojos.length) return flojos;
  const ids = new Set(c.diagnostico?.sesiones.flatMap((s) => s.tema_ids) ?? []);
  return dominio.filter((d) => ids.has(d.tema_id));
}

export async function armarRepaso(id: string, opciones: { reagendar?: boolean } = {}) {
  await unaVez(id, "repaso", async () => {
    const c = leerClase(id);
    const intento = c && ultimoIntento(c, "simulacro");
    if (!c?.analisis || !c.diagnostico || !intento?.correccion) return;
    marcar(id, "repaso", "en_curso");

    const flojos = temasFlojos(c);
    const intentoEntrada = {
      examen: intento.examen,
      respuestas: intento.respuestas,
      correccion: intento.correccion,
    };
    const base = { texto: c.texto, analisis: c.analisis };
    const tareas: Promise<void>[] = [];

    if (!opciones.reagendar) {
      anotar(id, {
        agente: "orquestador",
        tipo: "log",
        msg: flojos.length
          ? "Reparto el repaso: el Redactor explica de nuevo, el Examinador crea práctica y el Planificador lo agenda."
          : "Dominas todo: el Planificador agenda una sesión corta de consolidación.",
      });
    }

    if (flojos.length && !c.repaso) {
      tareas.push(
        llamar<Repaso>(id, "redactor", "/api/agentes/redactor", {
          encargo: "repaso",
          ...base,
          flojos,
          intento: intentoEntrada,
        }).then((repaso) => cambiarClase(id, (x) => ({ ...x, repaso }))),
      );
    }
    if (flojos.length && !c.practica) {
      tareas.push(
        llamar<{ preguntas: Pregunta[] }>(id, "examinador", "/api/agentes/examinador", {
          encargo: "practica",
          ...base,
          temaIds: flojos.map((f) => f.tema_id),
          cantidad: Math.min(Math.max(flojos.length * 3, 3), 9),
          vistas: intento.examen.preguntas,
          intento: intentoEntrada,
        }).then(({ preguntas }) => cambiarClase(id, (x) => ({ ...x, practica: preguntas }))),
      );
    }
    if (!c.agenda || opciones.reagendar) {
      tareas.push(
        llamar<Agenda>(id, "planificador", "/api/agentes/planificador", {
          claseId: id,
          analisis: c.analisis,
          diagnostico: c.diagnostico,
          fechaExamen: c.fechaExamen,
          zona: zona(),
          preferencias: c.preferencias,
          tokenGoogle: tokenGoogle(),
        }).then((agenda) => cambiarClase(id, (x) => ({ ...x, agenda }))),
      );
    }

    const r = await Promise.allSettled(tareas);
    const fallo = r.find((x) => x.status === "rejected") as PromiseRejectedResult | undefined;
    if (fallo) marcar(id, "repaso", "error", mensaje(fallo.reason));
    else marcar(id, "repaso", "listo");
  });
}

export function marcarSesionHecha(id: string, eventoId: string, hecha: boolean) {
  cambiarClase(id, (c) =>
    c.agenda
      ? {
          ...c,
          agenda: {
            ...c.agenda,
            eventos: c.agenda.eventos.map((e) => (e.id === eventoId ? { ...e, hecha } : e)),
          },
        }
      : c,
  );
}

/* ---------- 5. Reevaluación y ajuste ---------- */

function temasAReevaluar(c: Clase): string[] {
  const deAjuste = c.ajuste?.temas.filter((t) => t.estado !== "dominado").map((t) => t.tema_id);
  if (deAjuste?.length) return deAjuste;
  const flojos = temasFlojos(c).map((d) => d.tema_id);
  if (flojos.length) return flojos;
  return c.analisis?.temas.slice(0, 2).map((t) => t.id) ?? [];
}

export async function prepararReevaluacion(id: string) {
  await unaVez(id, "reevaluacion", async () => {
    const c = leerClase(id);
    const intento = c && ultimoIntento(c, "simulacro");
    if (!c?.analisis || !intento?.correccion) return;
    marcar(id, "reevaluacion", "en_curso");
    const vistas = [
      ...c.intentos.flatMap((i) => i.examen.preguntas),
      ...(c.practica ?? []),
    ].slice(-60);
    try {
      const examen = await llamar<Examen>(id, "examinador", "/api/agentes/examinador", {
        encargo: "reevaluacion",
        texto: c.texto,
        analisis: c.analisis,
        temaIds: temasAReevaluar(c),
        cantidad: Math.min(Math.max(c.diagnostico?.reevaluacion.numero_preguntas ?? 5, 4), 8),
        vistas,
        intento: { examen: intento.examen, respuestas: intento.respuestas, correccion: intento.correccion },
      });
      cambiarClase(id, (x) => ({ ...x, examenReevaluacion: examen, ajuste: undefined }));
      marcar(id, "reevaluacion", "pendiente");
    } catch (err) {
      marcar(id, "reevaluacion", "error", mensaje(err));
    }
  });
}

export async function entregarReevaluacion(
  id: string,
  respuestas: Record<string, RespuestaPregunta>,
  inicio: string,
) {
  const c = leerClase(id);
  if (!c?.examenReevaluacion) return;
  const intento: Intento = {
    id: crypto.randomUUID().slice(0, 8),
    tipo: "reevaluacion",
    examen: c.examenReevaluacion,
    respuestas,
    inicio,
    fin: new Date().toISOString(),
  };
  cambiarClase(id, (x) => {
    // La reevaluación agendada más próxima queda hecha.
    const pendiente = x.agenda?.eventos
      .filter((e) => e.tipo === "reevaluacion" && !e.hecha)
      .sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
    return {
      ...x,
      intentos: [...x.intentos, intento],
      examenReevaluacion: undefined,
      agenda:
        x.agenda && pendiente
          ? { ...x.agenda, eventos: x.agenda.eventos.map((e) => (e.id === pendiente.id ? { ...e, hecha: true } : e)) }
          : x.agenda,
    };
  });
  await cerrarCiclo(id);
}

/** Antes: el último resultado de cada tema antes de esta reevaluación. */
export function dominioAntes(c: Clase, reevaluacion: Intento): DominioTema[] {
  const previos = c.intentos.filter((i) => i.correccion && i.inicio < reevaluacion.inicio);
  const mapa = new Map<string, DominioTema>();
  for (const i of previos) for (const d of i.correccion!.dominio) mapa.set(d.tema_id, d);
  return [...mapa.values()];
}

export async function cerrarCiclo(id: string) {
  await unaVez(id, "reevaluacion", async () => {
    const c = leerClase(id);
    const reev = c && ultimoIntento(c, "reevaluacion");
    const simulacro = c && ultimoIntento(c, "simulacro");
    if (!c?.analisis || !reev || !simulacro?.correccion) return;
    marcar(id, "reevaluacion", "en_curso");
    try {
      let correccion = reev.correccion;
      if (!correccion) {
        correccion = await llamar<Correccion>(id, "corrector", "/api/agentes/corrector", {
          texto: c.texto,
          analisis: c.analisis,
          examen: reev.examen,
          respuestas: reev.respuestas,
        });
        const cc = correccion;
        cambiarClase(id, (x) => ({
          ...x,
          intentos: x.intentos.map((i) => (i.id === reev.id ? { ...i, correccion: cc } : i)),
        }));
      }

      const antes = dominioAntes(c, reev).filter((d) =>
        correccion!.dominio.some((x) => x.tema_id === d.tema_id),
      );
      const ajuste = await llamar<Ajuste>(id, "orquestador", "/api/agentes/orquestador", {
        fase: "ajuste",
        texto: c.texto,
        analisis: c.analisis,
        antes,
        despues: correccion.dominio,
        fechaExamen: c.fechaExamen,
        zona: zona(),
      });
      cambiarClase(id, (x) => ({ ...x, ajuste }));

      const pendientes = ajuste.temas.filter((t) => t.estado !== "dominado").map((t) => t.tema_id);
      const hoy = hoyEn(zona());
      if (ajuste.siguiente_paso !== "listo_para_examen" && pendientes.length && c.fechaExamen > hoy) {
        const nombres = pendientes
          .map((tid) => c.analisis!.temas.find((t) => t.id === tid)?.nombre ?? tid)
          .join(", ");
        const refuerzo: Diagnostico = {
          temas_a_repasar: pendientes.map((tema_id) => ({ tema_id, prioridad: "alta", motivo: "Sigue debajo de 80 %." })),
          sesiones: [
            {
              titulo: `Refuerzo: ${nombres}`.slice(0, 110),
              tema_ids: pendientes,
              duracion_min: c.preferencias.minutosSesion,
              objetivo: "Volver a practicar lo que todavía falla, con las preguntas que fallaste.",
            },
          ],
          reevaluacion: {
            fecha: sumarDias(c.fechaExamen, -1) > hoy ? sumarDias(c.fechaExamen, -1) : hoy,
            numero_preguntas: 4,
            motivo: "Confirmar que ya lo dominas antes del examen.",
          },
          decisiones: [],
          mensaje_estudiante: "",
        };
        anotar(id, {
          agente: "orquestador",
          tipo: "log",
          msg: `Pido al Planificador un refuerzo de ${nombres} y una última reevaluación.`,
        });
        const agenda = await llamar<Agenda>(id, "planificador", "/api/agentes/planificador", {
          claseId: id,
          analisis: c.analisis,
          diagnostico: refuerzo,
          fechaExamen: c.fechaExamen,
          zona: zona(),
          preferencias: c.preferencias,
          tokenGoogle: tokenGoogle(),
          soloRefuerzo: true,
        });
        cambiarClase(id, (x) => ({
          ...x,
          agenda: x.agenda
            ? {
                ...x.agenda,
                eventos: [
                  ...x.agenda.eventos,
                  ...agenda.eventos.map((e, i) => ({ ...e, id: `rf${x.intentos.length}-${i}` })),
                ].sort((a, b) => a.inicio.localeCompare(b.inicio)),
                resumen: agenda.resumen,
                conGoogle: x.agenda.conGoogle || agenda.conGoogle,
              }
            : agenda,
        }));
      }
      marcar(id, "reevaluacion", "listo");
    } catch (err) {
      marcar(id, "reevaluacion", "error", mensaje(err));
    }
  });
}

/* ---------- Reintentos ---------- */

export async function reintentar(id: string, paso: Paso) {
  const c = leerClase(id);
  if (!c) return;
  if (paso === "captura") {
    cambiarClase(id, (x) => ({
      ...x,
      fuentes: x.fuentes.map((f) => (f.estado === "error" ? { ...f, estado: "pendiente" } : f)),
    }));
    return procesarCaptura(id);
  }
  if (paso === "material") return prepararMaterial(id);
  if (paso === "simulacro") {
    if (!c.examen) return prepararMaterial(id);
    return corregirYDiagnosticar(id);
  }
  if (paso === "diagnostico") return diagnosticar(id);
  if (paso === "repaso") return armarRepaso(id);
  if (paso === "reevaluacion") {
    const reev = ultimoIntento(c, "reevaluacion");
    if (reev && !c.ajuste && !c.examenReevaluacion) return cerrarCiclo(id);
    return prepararReevaluacion(id);
  }
}

export function archivoDisponible(fuenteId: string): boolean {
  return archivos.has(fuenteId);
}
