import type {
  Ajuste,
  Analisis,
  Apuntes,
  Decision,
  Diagnostico,
  Examen,
  Pregunta,
  Repaso,
  PreguntaOral,
  ResumenYDiapositivas,
  SustentacionEvaluacion,
} from "./esquemas";

/* El equipo de agentes de Repazo. */
export type AgenteId =
  | "orquestador"
  | "transcriptor"
  | "lector"
  | "redactor"
  | "examinador"
  | "corrector"
  | "planificador";

/* Lo que viaja del servidor al navegador mientras un agente trabaja (una línea JSON por evento). */
export type EventoAgente =
  | { t: "log"; agente: AgenteId; msg: string }
  | { t: "progreso"; agente: AgenteId; msg: string; valor?: number }
  | { t: "herramienta"; agente: AgenteId; herramienta: string; msg: string }
  | { t: "decision"; agente: AgenteId; decision: Decision }
  | { t: "resultado"; data: unknown }
  | { t: "error"; msg: string }
  | { t: "ping" };

export type TipoFuente = "audio" | "video" | "pdf" | "imagen" | "texto" | "pptx" | "docx";

export interface Fuente {
  id: string;
  tipo: TipoFuente;
  nombre: string;
  tamano: number;
  url?: string; // dirección temporal del archivo subido; se borra al procesarlo
  duracionSeg?: number;
  estado: "pendiente" | "subiendo" | "procesando" | "listo" | "error";
  avance?: number; // 0..1 al subir
  error?: string;
}

export type Paso = "captura" | "material" | "simulacro" | "diagnostico" | "repaso" | "reevaluacion";
export type EstadoPaso = "pendiente" | "en_curso" | "listo" | "error";

export interface ActividadAgente {
  id: string;
  agente: AgenteId;
  tipo: "log" | "progreso" | "herramienta" | "decision" | "error";
  msg: string;
  detalle?: string; // p. ej. la razón de una decisión o el nombre de la herramienta
  en: string; // ISO
}

export interface RespuestaPregunta {
  opcion?: number; // índice elegido en opción múltiple
  texto?: string; // respuesta de desarrollo
}

export interface CorreccionPregunta {
  id: string;
  tema_id: string;
  puntaje: number;
  maximo: number;
  veredicto: "correcta" | "parcial" | "incorrecta" | "sin_responder";
  comentario: string;
}

export interface DominioTema {
  tema_id: string;
  porcentaje: number; // 0..100
  nivel: "domina" | "en_progreso" | "flojo";
  diagnostico: string;
}

export interface Correccion {
  puntaje: number;
  maximo: number;
  nota20: number; // escala vigesimal, la que usan en el Perú
  preguntas: CorreccionPregunta[];
  dominio: DominioTema[];
  resumen: string;
}

export interface Intento {
  id: string;
  tipo: "simulacro" | "reevaluacion";
  examen: Examen;
  respuestas: Record<string, RespuestaPregunta>;
  inicio: string;
  fin?: string;
  correccion?: Correccion;
}

export interface EventoAgenda {
  id: string;
  tipo: "sesion" | "reevaluacion";
  titulo: string;
  tema_ids: string[];
  inicio: string; // "AAAA-MM-DDTHH:mm" en la zona del estudiante
  fin: string;
  objetivo?: string;
  enlace?: string; // enlace al evento en Google Calendar
  calendario: "google" | "repazo";
  hecha?: boolean;
}

export interface Agenda {
  eventos: EventoAgenda[];
  resumen: string;
  zona: string;
  conGoogle: boolean;
}

export interface Preferencias {
  franja: "manana" | "tarde" | "noche";
  minutosSesion: number;
}

export type NivelOral = "basico" | "intermedio" | "avanzado";

/** Una sustentación oral con el Examinador: sus preguntas, lo que se respondió y la nota. */
export interface Sustentacion {
  id: string;
  nivel: NivelOral;
  en: string; // ISO
  preguntas: PreguntaOral[];
  respuestas: Record<string, string>;
  evaluacion: SustentacionEvaluacion;
}

export interface Clase {
  id: string;
  creadaEn: string;
  actualizadaEn: string;
  titulo: string;
  curso: string;
  fechaExamen: string; // AAAA-MM-DD
  preocupacion: string;
  preferencias: Preferencias;
  fuentes: Fuente[];
  texto: string; // todo el contenido de la clase ya en texto (transcripción + lecturas)
  analisis?: Analisis;
  material?: ResumenYDiapositivas;
  apuntes?: Apuntes;
  examen?: Examen;
  intentos: Intento[];
  diagnostico?: Diagnostico;
  repaso?: Repaso;
  practica?: Pregunta[];
  agenda?: Agenda;
  examenReevaluacion?: Examen;
  ajuste?: Ajuste;
  sustentaciones?: Sustentacion[];
  pasos: Record<Paso, EstadoPaso>;
  errores: Partial<Record<Paso, string>>;
  actividad: ActividadAgente[];
}

export const PASOS: Paso[] = [
  "captura",
  "material",
  "simulacro",
  "diagnostico",
  "repaso",
  "reevaluacion",
];
