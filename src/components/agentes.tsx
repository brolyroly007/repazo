import type { AgenteId, Paso } from "@/lib/tipos";
import { RetratoAgente } from "./RetratoAgente";
import { cx } from "./ui";

/*
 * El equipo: nombre, rol y colores de cada agente, y su retrato.
 * Sin "use client": lo importan páginas del servidor. Importa a RetratoAgente (cliente) y este
 * importa AGENTES y Personaje de aquí: el ciclo es a propósito y funciona porque RetratoAgente
 * solo los lee dentro de su función.
 */

export interface InfoAgente {
  id: AgenteId;
  nombre: string;
  rol: string;
  hace: string;
  herramienta: string;
  color: string;
  suave: string;
  oscuro: string;
  /** "/agentes/<id>.webp" (768×768, fondo del color del agente). */
  retrato: string;
  /** Color de texto que va sobre `color`: hoja o tinta. */
  sobreColor: string;
  /** Fondo sólido que admite texto hoja (en el Redactor es mostaza con texto tinta). */
  fuerte: string;
}

const TINTA = "#1E1A16";
const HOJA = "#FFFDF9";

export const AGENTES: Record<AgenteId, InfoAgente> = {
  orquestador: {
    id: "orquestador",
    nombre: "Orquestador",
    rol: "Dirige al equipo",
    hace: "Lee tu clase, encuentra los temas y reparte el trabajo. Después del simulacro decide qué repasar y cuándo volver a evaluarte.",
    herramienta: "Encargos para cada agente",
    color: "#17635D",
    suave: "#D6EBE8",
    oscuro: "#0F4541",
    retrato: "/agentes/orquestador.webp",
    sobreColor: HOJA,
    fuerte: "#17635D",
  },
  transcriptor: {
    id: "transcriptor",
    nombre: "Transcriptor",
    rol: "Escucha la clase",
    hace: "Convierte la grabación en texto y marca el minuto de cada parte.",
    herramienta: "Deepgram (voz a texto)",
    color: "#EF6F57",
    suave: "#FDE3DC",
    oscuro: "#9C3A26",
    retrato: "/agentes/transcriptor.webp",
    sobreColor: TINTA,
    fuerte: "#C2452E",
  },
  lector: {
    id: "lector",
    nombre: "Lector",
    rol: "Lee tus archivos",
    hace: "Saca el contenido de tus PDF, diapositivas y fotos de la pizarra, con fórmulas y tablas.",
    herramienta: "Lectura de PDF e imágenes",
    color: "#3D8FD1",
    suave: "#DCEAFA",
    oscuro: "#1F5A8C",
    retrato: "/agentes/lector.webp",
    sobreColor: TINTA,
    fuerte: "#1F5A8C",
  },
  redactor: {
    id: "redactor",
    nombre: "Redactor",
    rol: "Escribe tu material",
    hace: "Resumen de una página, apuntes por tema y diapositivas. Luego te explica de otra forma lo que fallaste.",
    herramienta: "Archivos Word y PowerPoint",
    color: "#E5A436",
    suave: "#FBEED2",
    oscuro: "#8A5A00",
    retrato: "/agentes/redactor.webp",
    sobreColor: TINTA,
    fuerte: "#E5A436",
  },
  examinador: {
    id: "examinador",
    nombre: "Examinador",
    rol: "Arma tus exámenes",
    hace: "Un simulacro con tiempo, práctica de tus temas flojos y una reevaluación con preguntas nuevas.",
    herramienta: "Cronómetro y preguntas nuevas",
    color: "#46617D",
    suave: "#E1E7EE",
    oscuro: "#2C3E52",
    retrato: "/agentes/examinador.webp",
    sobreColor: HOJA,
    fuerte: "#46617D",
  },
  corrector: {
    id: "corrector",
    nombre: "Corrector",
    rol: "Corrige y explica",
    hace: "Califica al instante la opción múltiple y con criterios las de desarrollo. Mide cuánto dominas cada tema.",
    herramienta: "Nota sobre 20 y dominio por tema",
    color: "#4FA67A",
    suave: "#DCF0E4",
    oscuro: "#22573C",
    retrato: "/agentes/corrector.webp",
    sobreColor: TINTA,
    fuerte: "#2D7350",
  },
  planificador: {
    id: "planificador",
    nombre: "Planificador",
    rol: "Agenda tu repaso",
    // Sin Google Calendar conectado no mira ninguna agenda: usa el horario que eligió quien estudia.
    hace: "Agenda sesiones cortas solo de lo que te falta, en el horario que elegiste y antes del examen.",
    herramienta: "Google Calendar",
    color: "#E0699A",
    suave: "#FBE1EC",
    oscuro: "#93325A",
    retrato: "/agentes/planificador.webp",
    sobreColor: TINTA,
    fuerte: "#B8436F",
  },
};

export const ORDEN_AGENTES: AgenteId[] = [
  "orquestador",
  "transcriptor",
  "lector",
  "redactor",
  "examinador",
  "corrector",
  "planificador",
];

/** El agente de cada paso (no cambia): su retrato va en el riel y su color tiñe la cabecera. */
export const AGENTE_DEL_PASO: Record<Paso, AgenteId> = {
  captura: "transcriptor",
  material: "redactor",
  simulacro: "examinador",
  diagnostico: "corrector",
  repaso: "planificador",
  reevaluacion: "orquestador",
};

function Cuerpo({ color }: { color: string }) {
  return (
    <>
      <ellipse cx="32" cy="58.5" rx="15" ry="2.4" fill={TINTA} opacity=".1" />
      <path
        d="M32 9c13.3 0 23 9.6 23 23.2v5.6C55 50 45.4 57 32 57S9 50 9 37.8v-5.6C9 18.6 18.7 9 32 9z"
        fill={color}
      />
      <path
        d="M17.5 21.5c3.2-4.6 8-7.6 13.5-8.4"
        stroke="#fff"
        strokeOpacity=".42"
        strokeWidth="3"
        strokeLinecap="round"
        fill="none"
      />
    </>
  );
}

function Cara() {
  return (
    <g>
      <circle cx="25.5" cy="32" r="2.7" fill={TINTA} />
      <circle cx="38.5" cy="32" r="2.7" fill={TINTA} />
      <circle cx="26.4" cy="31.1" r=".8" fill="#fff" />
      <circle cx="39.4" cy="31.1" r=".8" fill="#fff" />
      <path d="M27.8 39c2.4 2.3 6 2.3 8.4 0" stroke={TINTA} strokeWidth="2.3" strokeLinecap="round" fill="none" />
      <ellipse cx="20.2" cy="38" rx="3.2" ry="2" fill="#fff" opacity=".32" />
      <ellipse cx="43.8" cy="38" rx="3.2" ry="2" fill="#fff" opacity=".32" />
    </g>
  );
}

function Accesorio({ id }: { id: AgenteId }) {
  switch (id) {
    case "orquestador":
      return (
        <g>
          <path d="M25.5 47.6l5.4 3-5.4 3z M38.5 47.6l-5.4 3 5.4 3z" fill={TINTA} />
          <circle cx="32" cy="50.6" r="1.8" fill={TINTA} />
          <path d="M50.5 45L60 31" stroke={TINTA} strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="50.5" cy="45" r="2.6" fill={HOJA} stroke={TINTA} strokeWidth="1.6" />
          <path d="M57.5 20.5l1.1 2.5 2.5 1.1-2.5 1.1-1.1 2.5-1.1-2.5-2.5-1.1 2.5-1.1z" fill="#E5A436" />
        </g>
      );
    case "transcriptor":
      return (
        <g>
          <path d="M13.5 31c0-10.8 8.3-18.6 18.5-18.6S50.5 20.2 50.5 31" stroke={TINTA} strokeWidth="3.4" fill="none" strokeLinecap="round" />
          <rect x="7.5" y="26.5" width="8.5" height="14" rx="4.2" fill={TINTA} />
          <rect x="48" y="26.5" width="8.5" height="14" rx="4.2" fill={TINTA} />
          <path d="M53.5 40.5c1.2 4.6-1.6 8.6-6.3 9.2" stroke={TINTA} strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <circle cx="46.2" cy="49.8" r="2.3" fill={TINTA} />
        </g>
      );
    case "lector":
      return (
        <g>
          <circle cx="25.5" cy="32" r="6.4" fill="none" stroke={TINTA} strokeWidth="2.1" />
          <circle cx="38.5" cy="32" r="6.4" fill="none" stroke={TINTA} strokeWidth="2.1" />
          <path d="M31.9 31.4c.1-.3 0.1-.3.2 0" stroke={TINTA} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M19.1 31l-3.4-1.6M44.9 31l3.4-1.6" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
          <path
            d="M19 47.2c4.4-1.8 8.7-1.8 13 0 4.3-1.8 8.6-1.8 13 0v9.6c-4.4-1.8-8.7-1.8-13 0-4.3-1.8-8.6-1.8-13 0z"
            fill={HOJA}
            stroke={TINTA}
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M32 47.2v9.6" stroke={TINTA} strokeWidth="1.6" />
        </g>
      );
    case "redactor":
      return (
        <g transform="rotate(38 48 16)">
          <rect x="44.8" y="3" width="6.4" height="19" rx="1.2" fill={HOJA} stroke={TINTA} strokeWidth="1.8" />
          <rect x="44.8" y="3" width="6.4" height="4.4" rx="1.2" fill="#EF6F57" stroke={TINTA} strokeWidth="1.8" />
          <path d="M44.8 22h6.4L48 28.2z" fill={HOJA} stroke={TINTA} strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M47 26.1h2l-1 1.9z" fill={TINTA} />
        </g>
      );
    case "examinador":
      return (
        <g>
          <rect x="46.4" y="35.6" width="5.2" height="3.4" rx="1" fill={TINTA} />
          <circle cx="49" cy="48" r="9" fill={HOJA} stroke={TINTA} strokeWidth="2" />
          <path d="M49 48v-5.2M49 48l3.2 2" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
        </g>
      );
    case "corrector":
      return (
        <g>
          <circle cx="49" cy="48" r="9" fill={HOJA} stroke={TINTA} strokeWidth="2" />
          <path d="M44.6 48.3l3.1 3.1 5.8-6.2" stroke="#2F7D55" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      );
    case "planificador":
      return (
        <g>
          <rect x="39.5" y="40" width="19" height="16.5" rx="3" fill={HOJA} stroke={TINTA} strokeWidth="2" />
          <path d="M39.5 45.6h19" stroke={TINTA} strokeWidth="2" />
          <path d="M44.3 37.6v4.4M53.7 37.6v4.4" stroke={TINTA} strokeWidth="2" strokeLinecap="round" />
          <circle cx="49" cy="50.8" r="2.3" fill="#E0699A" />
        </g>
      );
  }
}

/** Personaje de un agente, dibujado a mano en SVG. */
export function Personaje({ id, tamano = 48, className }: { id: AgenteId; tamano?: number; className?: string }) {
  const a = AGENTES[id];
  return (
    <svg viewBox="0 0 64 64" width={tamano} height={tamano} className={cx("shrink-0 overflow-visible", className)} aria-hidden>
      <Cuerpo color={a.color} />
      <Cara />
      <Accesorio id={id} />
    </svg>
  );
}

/**
 * El retrato del agente en un círculo. Conserva la firma de siempre: todos los usos
 * anteriores reciben el retrato nuevo sin cambiar nada.
 */
export function Avatar({
  id,
  tamano = 44,
  activo = false,
  className,
}: {
  id: AgenteId;
  tamano?: number;
  activo?: boolean;
  className?: string;
}) {
  return <RetratoAgente id={id} forma="circulo" tamano={tamano} activo={activo} className={className} />;
}
