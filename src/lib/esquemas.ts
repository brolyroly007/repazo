import { z } from "zod";

/*
 * Formatos que producen los agentes. Se usan dos veces:
 *  - en el servidor, como "structured outputs" de Claude (la respuesta llega ya validada);
 *  - en el navegador, como tipos de TypeScript.
 * Sin .min()/.max(): los tamaños se piden en la descripción y en el prompt.
 */

export const DecisionSchema = z.object({
  que: z.string().describe("La decisión, en una frase corta y concreta"),
  por_que: z
    .string()
    .describe("La razón, en una frase, apoyada en algo de la clase o del estudiante"),
});

export const TemaSchema = z.object({
  id: z.string().describe('Identificador corto y estable: "t1", "t2", "t3"...'),
  nombre: z.string().describe("Nombre del tema, de 2 a 6 palabras"),
  descripcion: z.string().describe("Una frase: qué abarca este tema en la clase"),
  importancia: z.enum(["alta", "media", "baja"]),
});

/* ---------- Orquestador: lee la clase y reparte el trabajo ---------- */

export const AnalisisSchema = z.object({
  titulo_clase: z.string().describe("Título claro de la clase, máximo 8 palabras"),
  curso: z.string().describe("Curso o materia, deducido de la clase si el estudiante no lo dijo"),
  resumen_breve: z.string().describe("De qué trata la clase, en 1 o 2 frases"),
  temas: z.array(TemaSchema).describe("Entre 3 y 7 temas, en el orden en que se enseñaron"),
  decisiones: z
    .array(DecisionSchema)
    .describe("Entre 3 y 5 decisiones sobre cómo vas a repartir el trabajo"),
  encargo_redactor: z.object({
    enfoque: z.string().describe("Qué debe priorizar el Redactor y por qué"),
    numero_diapositivas: z.number().int().describe("Entre 6 y 12"),
  }),
  encargo_examinador: z.object({
    preguntas: z
      .array(
        z.object({
          tema_id: z.string(),
          opcion_multiple: z.number().int(),
          desarrollo: z.number().int(),
        }),
      )
      .describe("Cuántas preguntas de cada tipo por tema"),
    minutos: z.number().int().describe("Tiempo límite del simulacro, en minutos"),
    enfoque: z.string().describe("Qué debe evaluar el Examinador con más cuidado"),
  }),
  mensaje_estudiante: z
    .string()
    .describe("Mensaje corto (1 o 2 frases) para el estudiante sobre lo que viene"),
});

/* ---------- Redactor ---------- */

export const ResumenSchema = z.object({
  titulo: z.string(),
  idea_central: z.string().describe("La idea más importante de la clase, en 1 o 2 frases"),
  puntos_clave: z.array(z.string()).describe("Entre 5 y 8 puntos, cada uno de 1 o 2 frases"),
  conceptos: z
    .array(z.object({ termino: z.string(), definicion: z.string() }))
    .describe("Entre 4 y 8 conceptos con su definición en una frase"),
  para_recordar: z.string().describe("Una frase final que ayude a fijar lo esencial"),
});

export const DiapositivaSchema = z.object({
  titulo: z.string(),
  puntos: z.array(z.string()).describe("Entre 2 y 5 viñetas cortas (máximo 14 palabras cada una)"),
  nota: z.string().describe("Lo que diría el estudiante al exponer esta diapositiva, 2 o 3 frases"),
  tema_id: z.string().describe('El id del tema, o "" en la portada y el cierre'),
});

export const ResumenYDiapositivasSchema = z.object({
  resumen: ResumenSchema,
  diapositivas: z.array(DiapositivaSchema),
});

export const SeccionApuntesSchema = z.object({
  tema_id: z.string(),
  titulo: z.string(),
  explicacion: z
    .string()
    .describe("Entre 2 y 4 párrafos separados por una línea en blanco, sin viñetas"),
  ideas_clave: z.array(z.string()).describe("Entre 3 y 5 ideas clave"),
  ejemplo: z.string().describe("Un ejemplo concreto, resuelto o explicado"),
  errores_comunes: z.array(z.string()).describe("1 a 3 confusiones típicas de los estudiantes"),
  momento: z
    .string()
    .describe('Minuto de la grabación donde se explicó, como "12:30"; "" si no hay grabación'),
});

export const ApuntesSchema = z.object({
  secciones: z.array(SeccionApuntesSchema).describe("Una sección por tema, en el mismo orden"),
});

/* ---------- Examinador ---------- */

export const PreguntaSchema = z.object({
  id: z.string().describe('Identificador corto: "p1", "p2"...'),
  tema_id: z.string(),
  tipo: z.enum(["opcion_multiple", "desarrollo"]),
  enunciado: z.string(),
  opciones: z
    .array(z.string())
    .describe("Exactamente 4 opciones si es de opción múltiple; lista vacía si es de desarrollo"),
  correcta: z
    .number()
    .int()
    .describe("Índice 0-3 de la opción correcta; -1 si es de desarrollo"),
  respuesta_modelo: z.string().describe("La respuesta esperada, completa y breve"),
  criterios: z
    .array(z.string())
    .describe("Para desarrollo: 2 a 4 criterios de corrección; lista vacía en opción múltiple"),
  explicacion: z.string().describe("Por qué esa es la respuesta correcta, en 1 a 3 frases"),
  dificultad: z.enum(["basica", "media", "alta"]),
  puntos: z.number().int().describe("1 en opción múltiple; 2 a 4 en desarrollo"),
});

export const ExamenSchema = z.object({
  titulo: z.string(),
  minutos: z.number().int(),
  instrucciones: z.string().describe("1 o 2 frases para el estudiante antes de empezar"),
  preguntas: z.array(PreguntaSchema),
});

export const PracticaSchema = z.object({
  preguntas: z.array(PreguntaSchema),
});

/* ---------- Corrector ---------- */

export const CorreccionIASchema = z.object({
  preguntas: z.array(
    z.object({
      id: z.string(),
      puntaje: z.number().describe("Puntos obtenidos, entre 0 y el máximo de la pregunta"),
      veredicto: z.enum(["correcta", "parcial", "incorrecta", "sin_responder"]),
      comentario: z
        .string()
        .describe(
          "Para el estudiante: qué estuvo bien o qué falló y por qué. Vacío si acertó una de opción múltiple",
        ),
    }),
  ),
  temas: z.array(
    z.object({
      tema_id: z.string(),
      diagnostico: z.string().describe("Qué entiende y qué no de este tema, en 1 o 2 frases"),
    }),
  ),
  resumen: z.string().describe("Lectura general del resultado, en 2 frases, sin regaños"),
});

/* ---------- Orquestador: diagnóstico y ajuste ---------- */

export const DiagnosticoSchema = z.object({
  temas_a_repasar: z.array(
    z.object({
      tema_id: z.string(),
      prioridad: z.enum(["alta", "media"]),
      motivo: z.string().describe("Por qué hay que repasarlo, con datos del simulacro"),
    }),
  ),
  sesiones: z
    .array(
      z.object({
        titulo: z.string().describe("Título corto de la sesión"),
        tema_ids: z.array(z.string()),
        duracion_min: z.number().int().describe("Entre 15 y 45 minutos"),
        objetivo: z.string().describe("Qué debe lograr el estudiante en esta sesión"),
      }),
    )
    .describe("Entre 1 y 4 sesiones, de la más urgente a la menos urgente"),
  reevaluacion: z.object({
    fecha: z.string().describe("Fecha sugerida, AAAA-MM-DD, antes del examen"),
    numero_preguntas: z.number().int().describe("Entre 4 y 8"),
    motivo: z.string(),
  }),
  decisiones: z.array(DecisionSchema).describe("Entre 2 y 4 decisiones"),
  mensaje_estudiante: z.string().describe("1 o 2 frases, honestas y motivadoras"),
});

export const RepasoSchema = z.object({
  temas: z.array(
    z.object({
      tema_id: z.string(),
      explicacion: z
        .string()
        .describe("Explicación corta (1 o 2 párrafos) desde un ángulo distinto al de la clase"),
      analogia: z.string().describe("Una analogía cotidiana que lo haga fácil de recordar"),
      ejemplos: z
        .array(z.object({ planteamiento: z.string(), solucion: z.string() }))
        .describe("2 ejemplos resueltos paso a paso"),
      consejo: z.string().describe("Un consejo práctico para no volver a fallar"),
    }),
  ),
});

export const AjusteSchema = z.object({
  veredicto: z.string().describe("Titular de 4 a 10 palabras sobre cómo le fue"),
  temas: z.array(
    z.object({
      tema_id: z.string(),
      estado: z.enum(["dominado", "mejoro", "sigue_flojo"]),
      comentario: z.string(),
    }),
  ),
  siguiente_paso: z.enum(["listo_para_examen", "un_refuerzo_mas", "repasar_de_nuevo"]),
  decisiones: z.array(DecisionSchema),
  mensaje_estudiante: z.string(),
});

/* ---------- Examinador · sustentación oral ---------- */

export const PreguntaOralSchema = z.object({
  id: z.string().describe('Identificador: "o1", "o2", "o3"...'),
  diapositiva: z
    .number()
    .int()
    .describe("Índice (desde 0) de la diapositiva de la que sale la pregunta; nunca la portada (0)"),
  tema_id: z.string().describe("El id del tema de esa diapositiva"),
  pregunta: z
    .string()
    .describe("La pregunta tal como se dice en voz alta: una o dos frases, sin viñetas, sin comillas raras ni markdown"),
  que_espera: z.string().describe("Qué debe contener una buena respuesta, en una frase (no se lee en voz alta)"),
});

export const SustentacionPreguntasSchema = z.object({
  saludo: z
    .string()
    .describe("Saludo hablado de 1 a 3 frases: quién eres (y quiénes te acompañan) y qué van a hacer. Sin nombre del estudiante"),
  preguntas: z.array(PreguntaOralSchema).describe("Exactamente 5 preguntas, en el orden de las diapositivas"),
});

export const SustentacionEvaluacionSchema = z.object({
  nota20: z.number().describe("Nota de 0 a 20 en escala vigesimal, con a lo más un decimal"),
  preguntas: z.array(
    z.object({
      id: z.string(),
      veredicto: z.enum(["bien", "a_medias", "falta"]),
      comentario: z.string().describe("Una o dos frases: qué estuvo bien y qué faltó decir"),
    }),
  ),
  fortalezas: z.array(z.string()).describe("2 o 3 cosas que se explicaron bien, una frase cada una"),
  reforzar: z.array(z.string()).describe("2 o 3 cosas concretas que hay que reforzar, una frase cada una"),
  cierre: z
    .string()
    .describe("Lo que le dices al terminar, en voz alta: 2 o 3 frases con la nota y el consejo principal"),
  deliberacion: z
    .array(
      z.object({
        quien: z.enum(["basico", "intermedio", "avanzado"]).describe("Clave del profesor que lo dice"),
        dice: z.string().describe("Una frase corta, dicha en voz baja entre colegas; sin la nota"),
      }),
    )
    .describe("Lo que comentan los profesores en voz baja antes de dar la nota (vacía si tomó uno solo)"),
});

export const SustentacionTurnoSchema = z.object({
  accion: z
    .enum(["repregunta", "siguiente"])
    .describe("repregunta: vuelves a preguntar sobre lo mismo; siguiente: pasas a la próxima pregunta"),
  dice: z
    .string()
    .describe("Lo que dices ahora en voz alta: tu reacción y, si repreguntas, la repregunta. Máximo 45 palabras"),
});

export type Decision = z.infer<typeof DecisionSchema>;
export type Tema = z.infer<typeof TemaSchema>;
export type Analisis = z.infer<typeof AnalisisSchema>;
export type Resumen = z.infer<typeof ResumenSchema>;
export type Diapositiva = z.infer<typeof DiapositivaSchema>;
export type ResumenYDiapositivas = z.infer<typeof ResumenYDiapositivasSchema>;
export type SeccionApuntes = z.infer<typeof SeccionApuntesSchema>;
export type Apuntes = z.infer<typeof ApuntesSchema>;
export type Pregunta = z.infer<typeof PreguntaSchema>;
export type Examen = z.infer<typeof ExamenSchema>;
export type Practica = z.infer<typeof PracticaSchema>;
export type CorreccionIA = z.infer<typeof CorreccionIASchema>;
export type Diagnostico = z.infer<typeof DiagnosticoSchema>;
export type Repaso = z.infer<typeof RepasoSchema>;
export type Ajuste = z.infer<typeof AjusteSchema>;
export type PreguntaOral = z.infer<typeof PreguntaOralSchema>;
export type SustentacionPreguntas = z.infer<typeof SustentacionPreguntasSchema>;
export type SustentacionEvaluacion = z.infer<typeof SustentacionEvaluacionSchema>;
export type SustentacionTurno = z.infer<typeof SustentacionTurnoSchema>;
