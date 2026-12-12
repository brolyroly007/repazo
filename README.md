# Repazo

**Sube tu clase. Repasa solo lo que no entendiste.**

Para estudiantes de colegio, instituto y universidad.

Repazo convierte una clase en un ciclo de estudio completo. Siete agentes de IA trabajan juntos:
escuchan o leen la clase, preparan tu material, te toman un simulacro con tiempo, lo corrigen,
encuentran tus temas flojos y te arman un plan de repaso solo con ellos, agendado en tu calendario
antes del examen. Unos días después, una reevaluación mide cuánto mejoraste y ajusta el plan.

- **Pruébalo:** https://repazo.vercel.app
- **Video (1 min 19 s):** https://drive.google.com/file/d/1ekEwe7n48efkHaV-hP-YjA3DOgu6_92l/view

---

## El problema

Antes de un examen, casi todos hacen lo mismo: releer todo desde el principio. Es lento y no ataca
lo que de verdad no entendiste, porque nadie sabe bien qué es lo que no sabe. Un chat de IA tampoco
lo resuelve solo: tienes que saber qué preguntar, y no te dice dónde estás flojo ni te organiza
el tiempo.

Repazo hace ese trabajo por ti: te mide, te dice qué te falta y te da un plan corto para cerrarlo.

## Cómo se usa

1. **Sube tu clase.** Graba la clase virtual (pantalla y audio) o la presencial (micrófono), sube la
   grabación, un PDF, las diapositivas o fotos de la pizarra, o pega el texto. Pon la fecha del examen.
2. **Revisa tu material.** Resumen de una página, apuntes por tema, diapositivas (se descargan en
   Word y PowerPoint) y una **infografía** de toda la clase en una hoja, que se descarga en PDF.
3. **Rinde el simulacro.** Con tiempo, con preguntas de opción múltiple y abiertas, cada una de un tema.
   Con el **modo oral**, el Examinador te lee cada pregunta en voz alta y respondes hablando.
4. **Mira tu diagnóstico.** Tu nota, cuánto dominas cada tema y qué te conviene repasar.
5. **Sigue tu plan.** Sesiones cortas solo de tus temas flojos, en tu Google Calendar (o en un
   archivo para cualquier calendario). En la fecha indicada haces la reevaluación: Repazo compara
   el antes y el después y, si algo sigue flojo, te agenda un refuerzo.
6. **Sustenta tu clase.** Expón tus diapositivas ante tres profesores en 3D que te hablan y te
   escuchan. Es una conversación: el micrófono se abre solo cuando te preguntan, tu respuesta se
   envía cuando haces una pausa y el profesor reacciona en vivo; si algo quedó flojo, repregunta.
   Eliges el nivel: **básico** (te pide definir y explicar), **intermedio** (relacionar y aplicar a
   un caso) o **avanzado** (repregunta y pone contraejemplos). Preside el profesor del nivel y los
   otros dos preguntan por turnos («le cedo la palabra a…»). Mientras preguntan, la diapositiva salta
   a la que corresponde; al final deliberan en voz baja y te dan una nota sobre 20, pregunta por
   pregunta, con lo que explicaste bien y lo que te falta reforzar.

No necesitas cuenta: tus clases se guardan en tu navegador. Para verlo en un minuto, pulsa
**«Probar con una clase de ejemplo»** en la app (`/app`, el botón «Empezar» de la landing).

La landing (`/`) solo muestra lo que ofrece Repazo: no sube archivos ni llama a los agentes. Todo
el servicio vive en `/app` (nueva clase y tus clases) y en `/clase/[id]` (el espacio de cada clase).

## Los agentes y cómo se reparten el trabajo

| Agente | Qué hace | Con qué |
|---|---|---|
| **Orquestador** | Dirige el ciclo y toma las decisiones: qué temas tiene la clase, qué repasar y cuántas sesiones, y si después de la reevaluación hace falta un refuerzo. Cada decisión se muestra con su «por qué». | Claude |
| **Transcriptor** | Convierte la grabación en texto con marcas de tiempo. En la sustentación, da la voz de cada profesor. | Deepgram nova-3 y Aura-2 |
| **Lector** | Lee PDF, diapositivas, documentos de Word y fotos de la pizarra. | Claude (visión y documentos) |
| **Redactor** | Escribe el resumen, los apuntes por tema y las diapositivas; en el repaso, explica de otra forma lo que no quedó claro. | Claude |
| **Examinador** | Arma el simulacro, las preguntas de práctica y la reevaluación (solo de los temas flojos y distintas a las del simulacro). En la sustentación oral son tres profesores: preguntan según el nivel, reaccionan a cada respuesta (repreguntan o siguen), deliberan y califican. | Claude |
| **Corrector** | Corrige las respuestas, también las abiertas, y calcula cuánto dominas cada tema. | Claude |
| **Planificador** | Revisa tus horas ocupadas y agenda las sesiones y la reevaluación antes del examen. | Claude con herramientas: `ver_agenda`, `agendar_sesion`, `agendar_reevaluacion` (Google Calendar) |

```mermaid
flowchart LR
  A[Tu clase] --> T[Transcriptor]
  A --> L[Lector]
  T --> O1{{Orquestador<br/>análisis}}
  L --> O1
  O1 --> R[Redactor<br/>resumen, apuntes, diapositivas]
  O1 --> E[Examinador<br/>simulacro]
  E --> S[Simulacro con tiempo]
  S --> C[Corrector]
  C --> O2{{Orquestador<br/>diagnóstico}}
  O2 --> R2[Redactor<br/>explicado de otra forma]
  O2 --> E2[Examinador<br/>práctica y reevaluación]
  O2 --> P[Planificador<br/>Google Calendar]
  P --> V[Reevaluación]
  V --> C2[Corrector]
  C2 --> O3{{Orquestador<br/>ajuste}}
  O3 -- si algo sigue flojo --> P
```

**Cómo se coordinan:**

- Cada agente es su propia ruta (`src/app/api/agentes/<agente>`) y va contando lo que hace mientras
  trabaja. En la pantalla de la clase, **«Tu equipo»** muestra quién está trabajando y cada decisión
  con su motivo.
- El navegador lleva el ciclo (`src/lib/cliente/conductor.ts`): le pasa a cada agente lo que
  produjeron los anteriores y sigue el camino que decide el Orquestador (qué temas, cuántas sesiones,
  si hace falta refuerzo). Las tareas que no dependen entre sí corren en paralelo.
- Las respuestas de los agentes tienen un formato fijo y validado (Zod), así que el siguiente agente
  siempre recibe datos completos. El Planificador usa herramientas de verdad: consulta tu calendario,
  decide los horarios y crea los eventos.

**Modelo:** Claude Sonnet 5.5 (`claude-sonnet-5-5`) con razonamiento adaptativo, salidas estructuradas,
caché del texto de la clase entre agentes y respaldo automático en el servidor si el modelo rechaza
una solicitud. Se puede cambiar con `REPAZO_MODELO`.

## Panel para Deska

La carpeta [`deska-panel/`](deska-panel) es un panel para [Deska](https://deska.dev) que pone tu
plan de repaso en el escritorio:

- **Qué te toca:** la próxima sesión, con su hora, temas y objetivo, y el botón «Ya la hice».
- **Cuánto dominas cada tema**, con barras de color.
- **Práctica rápida** con las preguntas de tu clase, empezando por tu tema más flojo.
- Un aviso en la campana de Deska el día que te toca repasar.

### Acciones para otros agentes

Los agentes de tu escritorio pueden usar el plan con estas acciones (en Deska aparecen como
`repazo__<acción>`):

| Acción | Tipo | Qué hace |
|---|---|---|
| `ver_plan` | lectura | Curso, fecha del examen, dominio de cada tema y todas las sesiones. |
| `que_toca_hoy` | lectura | La próxima sesión pendiente, con hora, temas y objetivo. |
| `pregunta_de_practica` | lectura | Una pregunta de opción múltiple (sin la respuesta), del tema pedido o del más flojo. |
| `revisar_respuesta` | lectura | Revisa la opción elegida, guarda el resultado y devuelve la explicación. |
| `marcar_sesion_hecha` | escritura | Marca una sesión como hecha. |
| `registrar_resultado` | escritura | Guarda cuánto domina el estudiante un tema (0 a 100). |
| `agregar_tema_flojo` | escritura | Agrega un tema que el estudiante dice no entender. |

Por ejemplo, puedes pedirle a un agente: *«¿Qué me toca repasar hoy?»* o *«Tómame tres preguntas
de mi tema más flojo»*.

### Instalarlo

1. Descarga este repositorio (o solo la carpeta `deska-panel`).
2. En Deska, abre la biblioteca de panels (`Ctrl+Shift+E`; en Mac, `Cmd+Shift+E`) y entra a
   **Build a panel** (en el Marketplace: **Yours › My panels › Create a panel**).
3. Elige **Load a folder** y selecciona la carpeta `deska-panel`.
4. En Repazo, abre tu clase, entra a **Plan de repaso** y pulsa **«Llevar a Deska»** (se copia solo).
5. Pégalo en el panel y pulsa **«Guardar mi plan»**.

Si un agente no ve las acciones, revisa en Deska que el MCP del panel esté activado.

> **¿Por qué se pega y no se conecta solo?** Deska no permite que un panel con acciones para agentes
> use internet. Por eso el plan viaja copiado y se queda en tu computadora.

## Correrlo en tu computadora

Necesitas Node.js 20.9 o más reciente.

```bash
git clone https://github.com/brolyroly007/repazo.git
cd repazo
npm install
cp .env.example .env.local   # y completa las llaves
npm run dev
```

Abre http://localhost:3000 (la landing) o http://localhost:3000/app (la app).

### Variables de entorno

| Variable | ¿Obligatoria? | Para qué |
|---|---|---|
| `ANTHROPIC_API_KEY` | Sí | Los agentes (Claude). |
| `DEEPGRAM_API_KEY` | Para grabaciones y voz | Transcribir audio y video, y la voz natural de los profesores. |
| `BLOB_READ_WRITE_TOKEN` | Para subir archivos | Guardar los archivos mientras se procesan (Vercel Blob). |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | No | Agendar directo en Google Calendar. |
| `REPAZO_MODELO` | No | Modelo de los agentes (por defecto `claude-sonnet-5-5`; `claude-opus-5-5` da más calidad y cuesta el doble). |
| `DEEPGRAM_MODELO`, `DEEPGRAM_IDIOMA` | No | Por defecto `nova-3` y `es`. |
| `REPAZO_LLAMADAS_POR_HORA` | No | Límite de llamadas a los agentes por hora y por dirección IP (por defecto 60). |
| `GEMINI_API_KEY` | No | La sustentación **en vivo**: voz a voz con la Prof. Lucía Paredes (Gemini Live). Sin ella, esa opción no aparece. |
| `REPAZO_LIVE_MODELO` / `REPAZO_VIVO_POR_HORA` | No | Modelo de Gemini Live (por defecto `gemini-3.8-live`) y sesiones en vivo por hora y por IP (por defecto 6). |
| `REPAZO_VOZ_CARACTERES_POR_HORA` | No | Límite de texto leído con voz natural por hora y por dirección IP (por defecto 30 000). |

Con solo `ANTHROPIC_API_KEY` ya funcionan la clase de ejemplo y la opción de pegar texto. Sin el ID
de Google, el plan igual se agenda: se descarga como archivo `.ics` o se añade a Google Calendar
evento por evento. La app (`/app`) avisa qué falta configurar.

## Desplegarlo en Vercel

1. Importa el repositorio en Vercel.
2. En **Storage**, crea un almacén **Blob** y conéctalo al proyecto (la variable
   `BLOB_READ_WRITE_TOKEN` se crea sola).
3. Agrega `ANTHROPIC_API_KEY` y `DEEPGRAM_API_KEY` en **Settings › Environment Variables**.
4. Despliega. Cada agente puede trabajar hasta 300 segundos, lo que cabe en el plan gratuito.
5. Opcional, Google Calendar: en Google Cloud activa la **Google Calendar API**, crea un ID de cliente
   OAuth de tipo **Aplicación web** con tu dominio en **Orígenes autorizados de JavaScript**, guárdalo
   en `NEXT_PUBLIC_GOOGLE_CLIENT_ID` y vuelve a desplegar.

## Privacidad

- No hay cuentas: tus clases, notas y planes se guardan en tu navegador.
- Para preparar tu material, el texto de la clase pasa por Claude y el audio por Deepgram.
- Los archivos que subes se guardan solo mientras se procesan y luego se borran.
- El dictado usa el reconocimiento de voz de tu navegador: en Chrome y Edge pasa por su servicio de
  voz; en Firefox puedes escribir tus respuestas. En la sustentación, lo que dicen los profesores se
  convierte en voz con Deepgram (desde nuestro servidor; tu micrófono no se envía). Si esa voz no
  carga, se usa la del navegador.
- En la sustentación **en vivo**, tu micrófono y la clase van directo de tu navegador a Gemini Live
  (Google) durante la llamada, con un permiso de un solo uso que da nuestro servidor; la llave nunca
  llega al navegador. Si la llave es del nivel gratuito, Google puede usar lo conversado para mejorar
  sus servicios.
- El permiso de Google Calendar se queda en tu navegador y vence solo. Repazo solo consulta tus horas
  ocupadas y crea sus propios eventos de repaso.

## Con qué está hecho

Next.js 16 · React 19 · TypeScript · Tailwind CSS 4 · Claude (Anthropic SDK) · Deepgram · Gemini Live ·
Vercel Blob · Google Calendar API · Zod · pptxgenjs · docx · Web Speech API · WebGL

```
src/app/api/agentes/   una ruta por agente
src/lib/servidor/      Claude, Deepgram, instrucciones de cada agente, calendario y límites
src/lib/cliente/       el ciclo, el guardado en el navegador, la grabación y las descargas
src/components/        las pantallas (landing/, espacio/ de cada clase, sustentacion/)
deska-panel/           el panel para Deska
```

## Imágenes, videos y tipografías

- Los retratos de los siete agentes (`public/agentes/`) y los dos videos de `public/video/` se
  generaron con IA para Repazo. La landing usa sus cuadros fijos (`.webp`) como fotos de fondo.
- Los tres profesores de la sustentación (`public/examinador/`) son retratos renderizados en 3D
  con Blender (malla base CC0 «Human Base Meshes» de Blender Studio), con capas para la boca, los
  ojos y las cejas, y un mapa de profundidad para mover la cabeza en el navegador con WebGL.
- Las ilustraciones de las opciones y de los vacíos están dibujadas en SVG dentro del código.
- Tipografías: Bricolage Grotesque, Figtree, Literata, Roboto Serif e Inter (Google Fonts, licencia OFL).
