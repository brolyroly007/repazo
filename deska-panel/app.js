// Repazo para Deska: el plan de repaso del estudiante en su escritorio.
// - Muestra qué le toca hoy, cuánto domina cada tema y una práctica rápida.
// - Otros agentes de Deska pueden leer el plan, tomarle preguntas y registrar avances
//   con las acciones declaradas en panel.json.
// El plan llega desde Repazo (botón «Llevar a Deska»): este panel no usa internet.

const CLAVE = 'plan'
const MAX_TEMAS = 20
const MAX_SESIONES = 40
const MAX_PREGUNTAS = 40

const $ = (id) => document.getElementById(id)
const app = $('app')

const ui = {
  doc: null,
  cargado: false,
  error: '',
  pregunta: null, // id de la pregunta de práctica en pantalla
  elegida: null, // opción elegida en pantalla
  reimportar: false,
}

/* ---------------- Utilidades ---------------- */

const esc = (t) =>
  String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

const corto = (t, n) => {
  const s = String(t ?? '').trim()
  return s.length > n ? s.slice(0, n - 1) + '…' : s
}

const dos = (n) => String(n).padStart(2, '0')

function hoy(d = new Date()) {
  return `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`
}

function ahora(d = new Date()) {
  return `${hoy(d)}T${dos(d.getHours())}:${dos(d.getMinutes())}`
}

function diasEntre(desde, hasta) {
  const a = Date.UTC(+desde.slice(0, 4), +desde.slice(5, 7) - 1, +desde.slice(8, 10))
  const b = Date.UTC(+hasta.slice(0, 4), +hasta.slice(5, 7) - 1, +hasta.slice(8, 10))
  return Math.round((b - a) / 86400000)
}

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

function hora(local) {
  const h = +local.slice(11, 13)
  const m = local.slice(14, 16)
  return `${h % 12 === 0 ? 12 : h % 12}:${m} ${h < 12 ? 'a. m.' : 'p. m.'}`
}

function cuando(local) {
  const f = local.slice(0, 10)
  const d = diasEntre(hoy(), f)
  if (d === 0) return `Hoy, ${hora(local)}`
  if (d === 1) return `Mañana, ${hora(local)}`
  const dia = new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10))).getUTCDay()
  return `${DIAS[dia]} ${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1]}, ${hora(local)}`
}

function minutos(s) {
  if (!s.fin) return 0
  const a = new Date(`${s.inicio}:00Z`).getTime()
  const b = new Date(`${s.fin}:00Z`).getTime()
  return Math.min(600, Math.max(0, Math.round((b - a) / 60000)))
}

function nivel(dominio) {
  if (dominio === null || dominio === undefined) return 'sin_medir'
  if (dominio >= 80) return 'domina'
  if (dominio >= 60) return 'en_progreso'
  return 'flojo'
}

const COLOR_NIVEL = {
  domina: 'var(--salvia)',
  en_progreso: 'var(--mostaza)',
  flojo: 'var(--coral)',
  sin_medir: 'var(--texto-3)',
}

function avisar(texto) {
  const a = $('aviso')
  a.textContent = texto
  a.classList.add('visible')
  clearTimeout(avisar.t)
  avisar.t = setTimeout(() => a.classList.remove('visible'), 2400)
}

/* ---------------- Datos ---------------- */

async function leer() {
  try {
    const d = await deska.storage.get(CLAVE)
    return d && d.version === 1 ? d : null
  } catch {
    return null
  }
}

async function guardar(doc) {
  await deska.storage.set(CLAVE, doc)
  ui.doc = doc
  render()
}

/** Convierte lo que se copió en Repazo en el plan que guarda el panel. */
function importar(texto) {
  let d
  try {
    d = JSON.parse(texto.trim())
  } catch {
    throw new Error('Eso no parece un plan de Repazo. Vuelve a copiarlo desde Repazo.')
  }
  if (!d || d.repazo !== 1 || !Array.isArray(d.temas) || !Array.isArray(d.sesiones)) {
    throw new Error('Eso no parece un plan de Repazo. Vuelve a copiarlo desde Repazo.')
  }
  const temas = d.temas.slice(0, MAX_TEMAS).map((t, i) => ({
    id: corto(t.id || `t${i + 1}`, 40),
    nombre: corto(t.nombre || `Tema ${i + 1}`, 120),
    dominio: typeof t.dominio === 'number' ? Math.max(0, Math.min(100, Math.round(t.dominio))) : null,
  }))
  const fecha = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/
  const sesiones = d.sesiones
    .filter((s) => fecha.test(s.inicio || ''))
    .slice(0, MAX_SESIONES)
    .map((s, i) => ({
      id: corto(s.id || `s${i + 1}`, 40),
      tipo: s.tipo === 'reevaluacion' ? 'reevaluacion' : 'sesion',
      titulo: corto(s.titulo || 'Sesión de repaso', 200),
      inicio: s.inicio,
      fin: fecha.test(s.fin || '') ? s.fin : '',
      temas: Array.isArray(s.temas) ? s.temas.slice(0, 10).map((x) => corto(x, 40)) : [],
      objetivo: corto(s.objetivo || '', 600),
      hecha: !!s.hecha,
    }))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
  const practica = (Array.isArray(d.practica) ? d.practica : [])
    .filter((p) => Array.isArray(p.opciones) && p.opciones.length >= 2 && Number.isInteger(p.correcta))
    .slice(0, MAX_PREGUNTAS)
    .map((p, i) => ({
      id: corto(p.id || `q${i + 1}`, 40),
      tema: corto(p.tema || '', 40),
      enunciado: corto(p.enunciado, 2000),
      opciones: p.opciones.slice(0, 6).map((o) => corto(o, 500)),
      correcta: Math.max(0, Math.min(5, p.correcta)),
      explicacion: corto(p.explicacion || '', 2000),
    }))
  const doc = {
    version: 1,
    clase: corto(d.clase || 'Tu clase', 200),
    curso: corto(d.curso || '', 120),
    examen: /^\d{4}-\d{2}-\d{2}$/.test(d.examen || '') ? d.examen : '',
    temas,
    sesiones,
    practica,
    resultados: {}, // id de pregunta → { vistas, aciertos }
    avisadoEl: '',
    importadoEn: new Date().toISOString(),
  }
  // Deska guarda hasta 64 KB por escritura: si el plan es muy largo, se quitan preguntas de práctica.
  while (doc.practica.length && JSON.stringify(doc).length > 60000) doc.practica.pop()
  if (JSON.stringify(doc).length > 60000) throw new Error('Este plan es demasiado largo para el panel.')
  return doc
}

function nombreTema(doc, id) {
  return doc.temas.find((t) => t.id === id)?.nombre ?? id
}

function buscarTema(doc, texto) {
  const q = String(texto || '').trim().toLowerCase()
  if (!q) return null
  return (
    doc.temas.find((t) => t.id.toLowerCase() === q) ||
    doc.temas.find((t) => t.nombre.toLowerCase() === q) ||
    doc.temas.find((t) => t.nombre.toLowerCase().includes(q) || q.includes(t.nombre.toLowerCase())) ||
    null
  )
}

function proximaSesion(doc) {
  const limite = ahora(new Date(Date.now() - 3 * 3600 * 1000)) // una sesión de hace 3 h todavía cuenta
  return doc.sesiones.find((s) => !s.hecha && s.inicio >= limite) || doc.sesiones.find((s) => !s.hecha) || null
}

function elegirPregunta(doc, temaTexto) {
  if (!doc.practica.length) return null
  let candidatas = doc.practica
  const tema = temaTexto ? buscarTema(doc, temaTexto) : null
  if (tema) {
    const delTema = doc.practica.filter((p) => p.tema === tema.id)
    if (delTema.length) candidatas = delTema
  } else {
    // El tema más flojo que tenga preguntas.
    const conPreguntas = doc.temas.filter((t) => doc.practica.some((p) => p.tema === t.id))
    conPreguntas.sort((a, b) => (a.dominio ?? 50) - (b.dominio ?? 50))
    if (conPreguntas.length) candidatas = doc.practica.filter((p) => p.tema === conPreguntas[0].id)
  }
  const vistas = (p) => doc.resultados?.[p.id]?.vistas ?? 0
  const menos = Math.min(...candidatas.map(vistas))
  const pocas = candidatas.filter((p) => vistas(p) === menos)
  return pocas[Math.floor(Math.random() * pocas.length)]
}

/** Registra una respuesta de práctica y ajusta el dominio del tema. */
function anotarRespuesta(doc, pregunta, correcta) {
  const r = doc.resultados[pregunta.id] ?? { vistas: 0, aciertos: 0 }
  doc.resultados[pregunta.id] = { vistas: r.vistas + 1, aciertos: r.aciertos + (correcta ? 1 : 0) }
  const tema = doc.temas.find((t) => t.id === pregunta.tema)
  if (tema) {
    const valor = correcta ? 100 : 0
    tema.dominio = tema.dominio === null ? valor : Math.round(tema.dominio * 0.75 + valor * 0.25)
  }
  return tema
}

/* ---------------- Acciones para otros agentes ---------------- */

async function ejecutar(accion, input) {
  const doc = await leer()

  if (accion === 'ver_plan') {
    if (!doc) return { importado: false, temas: [], sesiones: [] }
    return {
      importado: true,
      clase: doc.clase,
      curso: doc.curso,
      examen: doc.examen,
      ...(doc.examen ? { dias_para_examen: diasEntre(hoy(), doc.examen) } : {}),
      temas: doc.temas.map((t) => ({ id: t.id, nombre: t.nombre, dominio: t.dominio ?? 0, nivel: nivel(t.dominio) })),
      sesiones: doc.sesiones.map((s) => ({
        id: s.id,
        tipo: s.tipo,
        titulo: s.titulo,
        inicio: s.inicio,
        minutos: minutos(s),
        temas: corto(s.temas.map((id) => nombreTema(doc, id)).join(', '), 600),
        hecha: s.hecha,
      })),
    }
  }

  if (accion === 'que_toca_hoy') {
    if (!doc) return { hay_sesion: false, mensaje: 'El estudiante todavía no trajo su plan de Repazo a este panel.' }
    const s = proximaSesion(doc)
    if (!s) return { hay_sesion: false, mensaje: 'No le quedan sesiones pendientes: ya cumplió su plan de repaso.' }
    const esHoy = s.inicio.slice(0, 10) === hoy()
    return {
      hay_sesion: true,
      es_hoy: esHoy,
      id: s.id,
      titulo: s.titulo,
      inicio: s.inicio,
      minutos: minutos(s),
      temas: corto(s.temas.map((id) => nombreTema(doc, id)).join(', '), 600),
      objetivo: s.objetivo,
      mensaje: corto(`${s.tipo === 'reevaluacion' ? 'Reevaluación' : 'Sesión de repaso'}: ${cuando(s.inicio)}.`, 400),
    }
  }

  if (accion === 'pregunta_de_practica') {
    if (!doc) return { hay: false }
    const p = elegirPregunta(doc, input.tema)
    if (!p) return { hay: false }
    return { hay: true, id: p.id, tema: nombreTema(doc, p.tema), enunciado: p.enunciado, opciones: p.opciones }
  }

  if (accion === 'revisar_respuesta') {
    if (!doc) return { encontrada: false, correcta: false }
    const p = doc.practica.find((x) => x.id === input.id)
    if (!p) return { encontrada: false, correcta: false }
    const correcta = input.opcion === p.correcta
    const tema = anotarRespuesta(doc, p, correcta)
    await guardar(doc)
    return {
      encontrada: true,
      correcta,
      respuesta_correcta: p.opciones[p.correcta] ?? '',
      explicacion: p.explicacion,
      ...(tema && tema.dominio !== null ? { dominio_del_tema: tema.dominio } : {}),
    }
  }

  if (accion === 'marcar_sesion_hecha') {
    if (!doc) return { ok: false, error: 'not_found' }
    const s = doc.sesiones.find((x) => x.id === input.id)
    if (!s) return { ok: false, error: 'not_found' }
    s.hecha = true
    await guardar(doc)
    return { ok: true }
  }

  if (accion === 'registrar_resultado') {
    if (!doc) return { ok: false, error: 'not_found' }
    const t = buscarTema(doc, input.tema)
    if (!t) return { ok: false, error: 'not_found' }
    t.dominio = Math.max(0, Math.min(100, Math.round(input.porcentaje)))
    await guardar(doc)
    return { ok: true }
  }

  if (accion === 'agregar_tema_flojo') {
    if (!doc) return { ok: false, error: 'not_found' }
    const nombre = corto(input.nombre, 120)
    if (!nombre) return { ok: false, error: 'invalid' }
    if (buscarTema(doc, nombre)) return { ok: false, error: 'conflict' }
    if (doc.temas.length >= MAX_TEMAS) return { ok: false, error: 'invalid' }
    doc.temas.push({ id: `a${doc.temas.length + 1}`, nombre, dominio: 0 })
    await guardar(doc)
    return { ok: true }
  }

  return { ok: false, error: 'invalid' }
}

// Respuesta válida para cada lectura cuando algo falla (así el agente no espera 30 s).
const SI_FALLA = {
  ver_plan: { importado: false, temas: [], sesiones: [] },
  que_toca_hoy: { hay_sesion: false, mensaje: 'No se pudo leer el plan en este momento.' },
  pregunta_de_practica: { hay: false },
  revisar_respuesta: { encontrada: false, correcta: false },
}

// Hay que escuchar las acciones antes de deska.ready().
deska.on('agent.action', async ({ callId, action, input }) => {
  let respuesta
  try {
    respuesta = await ejecutar(action, input ?? {})
  } catch (err) {
    console.warn(action, err)
    respuesta = SI_FALLA[action] ?? { ok: false, error: 'failed' }
  }
  await deska.agent.respond(callId, respuesta).catch((err) => console.warn(action, err?.code))
})

deska.on('storage', ({ key, value }) => {
  if (key !== CLAVE) return
  ui.doc = value && value.version === 1 ? value : null
  render()
})

deska.on('visibility', async ({ visible }) => {
  if (!visible) return
  ui.doc = await leer()
  render()
})

/* ---------------- Pantalla ---------------- */

function tituloDelPanel(doc) {
  if (!doc) return 'Trae tu plan de Repazo'
  const s = proximaSesion(doc)
  if (s && s.inicio.slice(0, 10) === hoy()) return corto(`Hoy: ${s.titulo}`, 60)
  if (doc.examen) {
    const d = diasEntre(hoy(), doc.examen)
    if (d > 1) return `Examen en ${d} días`
    if (d === 1) return 'Examen mañana'
    if (d === 0) return 'Examen hoy'
  }
  return 'Plan de repaso'
}

let ultimoTitulo = ''
function ponerTitulo(doc) {
  const t = tituloDelPanel(doc)
  if (t === ultimoTitulo) return
  ultimoTitulo = t
  deska.setTitle(t).catch(() => {})
}

function vistaImportar() {
  return `
    <section class="vacio">
      <svg viewBox="0 0 120 80" width="132" height="88" aria-hidden="true">
        <ellipse cx="60" cy="74" rx="46" ry="4" fill="currentColor" opacity=".07"/>
        <path d="M18 18c13-5 27-5 42 1v46c-15-6-29-6-42-1z" fill="#fffdf9" stroke="#e4dacb" stroke-width="1.2"/>
        <path d="M102 18c-13-5-27-5-42 1v46c15-6 29-6 42-1z" fill="#fff8ec" stroke="#e4dacb" stroke-width="1.2"/>
        <path d="M26 30c9-3 18-3 28 1M26 38c9-3 18-3 28 1M26 46c9-3 18-3 28 1" stroke="#ece3d5" stroke-width="1.4" fill="none"/>
        <path d="M68 30c9-3 18-3 26 0" stroke="#e5a436" stroke-width="2.2" stroke-linecap="round" fill="none"/>
        <path d="M68 38c7-2 14-2 20 0M68 46c8-2 16-2 24 0" stroke="#ece3d5" stroke-width="1.4" fill="none"/>
        <circle cx="98" cy="58" r="10" fill="#e0699a"/>
        <path d="M93.5 58.2l3 3 5.5-6" stroke="#fffdf9" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      <h1>Trae tu plan de repaso</h1>
      <p>Lo verás aquí cada día, y los agentes de tu escritorio podrán ayudarte con él.</p>
      <ol class="pasos">
        <li><b>1</b><span>En Repazo, abre tu clase y entra a <strong>Plan de repaso</strong>.</span></li>
        <li><b>2</b><span>Pulsa <strong>Llevar a Deska</strong> (se copia solo).</span></li>
        <li><b>3</b><span>Pégalo aquí abajo.</span></li>
      </ol>
      <textarea id="pegado" placeholder='Pega aquí lo que copiaste en Repazo…' aria-label="Plan copiado de Repazo"></textarea>
      ${ui.error ? `<p class="error">${esc(ui.error)}</p>` : ''}
      <div class="fila-botones">
        <button class="boton principal" data-accion="importar" type="button">Guardar mi plan</button>
        ${ui.doc ? '<button class="boton suave" data-accion="cancelar" type="button">Cancelar</button>' : ''}
      </div>
    </section>`
}

function vistaHoy(doc) {
  const s = proximaSesion(doc)
  if (!s) {
    return `<section class="tarjeta hoy"><p class="cuando">¡Plan cumplido!</p><p class="que">Hiciste todas tus sesiones de repaso.</p></section>`
  }
  const chips = s.temas.map((id) => `<span class="chip">${esc(nombreTema(doc, id))}</span>`).join('')
  const reev = s.tipo === 'reevaluacion'
  return `
    <section class="tarjeta hoy">
      <p class="cuando">${esc(cuando(s.inicio))}${minutos(s) ? ` · ${minutos(s)} min` : ''}</p>
      <p class="que">${esc(reev ? 'Reevaluación en Repazo' : s.titulo)}</p>
      ${s.objetivo ? `<p class="para">${esc(s.objetivo)}</p>` : ''}
      <div class="chips">${chips}</div>
      <div class="fila-botones">
        <button class="boton principal" data-accion="hecha" data-id="${esc(s.id)}" type="button">${reev ? 'Ya la hice' : 'Ya la hice ✓'}</button>
      </div>
    </section>`
}

function vistaTemas(doc) {
  const filas = doc.temas
    .map((t) => {
      const n = nivel(t.dominio)
      const v = t.dominio ?? 0
      return `
        <li>
          <div class="tema-fila"><span>${esc(t.nombre)}</span><span>${t.dominio === null ? '—' : `${v}%`}</span></div>
          <div class="barra"><i style="width:${v}%;background:${COLOR_NIVEL[n]}"></i></div>
        </li>`
    })
    .join('')
  return `<section class="tarjeta"><p class="titulo-seccion">Cuánto dominas cada tema</p><ul class="temas">${filas}</ul></section>`
}

function vistaPractica(doc) {
  if (!doc.practica.length) return ''
  let p = doc.practica.find((x) => x.id === ui.pregunta)
  if (!p) {
    p = elegirPregunta(doc)
    ui.pregunta = p?.id ?? null
    ui.elegida = null
  }
  if (!p) return ''
  const respondida = ui.elegida !== null
  const opciones = p.opciones
    .map((o, i) => {
      let clase = 'opcion'
      if (respondida && i === p.correcta) clase += ' bien'
      else if (respondida && i === ui.elegida) clase += ' mal'
      return `<button class="${clase}" data-accion="elegir" data-i="${i}" type="button" ${respondida ? 'disabled' : ''}><b>${'ABCDEF'[i]}</b><span>${esc(o)}</span></button>`
    })
    .join('')
  return `
    <section class="tarjeta practica">
      <p class="titulo-seccion">Práctica rápida · ${esc(nombreTema(doc, p.tema))}</p>
      <p class="enunciado">${esc(p.enunciado)}</p>
      <div class="opciones">${opciones}</div>
      ${respondida ? `<p class="explicacion"><strong>${ui.elegida === p.correcta ? '¡Bien!' : `Era la ${'ABCDEF'[p.correcta]}.`}</strong> ${esc(p.explicacion)}</p>` : ''}
      ${respondida ? '<div class="fila-botones"><button class="boton suave" data-accion="otra" type="button">Otra pregunta</button></div>' : ''}
    </section>`
}

function render() {
  const doc = ui.doc
  ponerTitulo(doc)
  app.removeAttribute('aria-busy')
  if (!ui.cargado) return
  if (!doc || ui.reimportar) {
    app.innerHTML = vistaImportar()
    return
  }
  const dias = doc.examen ? diasEntre(hoy(), doc.examen) : null
  app.innerHTML = `
    <header class="cabeza">
      <div>
        <p class="curso">${esc(doc.curso || 'Tu clase')}</p>
        <p class="clase">${esc(doc.clase)}</p>
      </div>
      ${dias !== null && dias >= 0 ? `<div class="dias"><b>${dias}</b><span>${dias === 1 ? 'día para' : 'días para'}<br/>el examen</span></div>` : ''}
    </header>
    ${vistaHoy(doc)}
    ${vistaTemas(doc)}
    ${vistaPractica(doc)}
    <footer class="pie">
      <span>Tus agentes pueden consultar este plan.</span>
      <button data-accion="cambiar" type="button">Cambiar de plan</button>
    </footer>`
}

app.addEventListener('click', async (e) => {
  const b = e.target.closest('[data-accion]')
  if (!b) return
  const accion = b.dataset.accion
  try {
    if (accion === 'importar') {
      const texto = $('pegado')?.value ?? ''
      ui.error = ''
      const doc = importar(texto)
      ui.reimportar = false
      ui.pregunta = null
      await guardar(doc)
      avisar('Plan guardado')
      return
    }
    if (accion === 'cancelar') {
      ui.reimportar = false
      ui.error = ''
      render()
      return
    }
    if (accion === 'cambiar') {
      ui.reimportar = true
      render()
      return
    }
    const doc = await leer()
    if (!doc) return
    if (accion === 'hecha') {
      const s = doc.sesiones.find((x) => x.id === b.dataset.id)
      if (s) s.hecha = true
      await guardar(doc)
      avisar('¡Bien! Sesión hecha')
      return
    }
    if (accion === 'elegir') {
      const p = doc.practica.find((x) => x.id === ui.pregunta)
      if (!p || ui.elegida !== null) return
      ui.elegida = +b.dataset.i
      anotarRespuesta(doc, p, ui.elegida === p.correcta)
      await guardar(doc)
      return
    }
    if (accion === 'otra') {
      ui.pregunta = null
      ui.elegida = null
      render()
    }
  } catch (err) {
    if (accion === 'importar') {
      ui.error = err instanceof Error ? err.message : 'No se pudo guardar el plan.'
      render()
    } else {
      avisar('No se pudo guardar. Inténtalo otra vez.')
    }
  }
})

/* ---------------- Inicio ---------------- */

const init = await deska.ready()
document.documentElement.lang = (init.locale || 'es').slice(0, 2)
ui.doc = await leer()
ui.cargado = true
render()

// Un aviso al día si hoy toca repasar (solo en el panel visible, no en la página oculta de los agentes).
if (init.place === 'panel' && ui.doc) {
  const s = proximaSesion(ui.doc)
  if (s && s.inicio.slice(0, 10) === hoy() && ui.doc.avisadoEl !== hoy()) {
    try {
      await deska.notify({
        title: 'Hoy te toca repasar',
        body: corto(`${s.tipo === 'reevaluacion' ? 'Reevaluación' : s.titulo} · ${hora(s.inicio)}`, 240),
      })
      const doc = await leer()
      if (doc) {
        doc.avisadoEl = hoy()
        await deska.storage.set(CLAVE, doc)
      }
    } catch {
      /* sin permiso de avisos: no pasa nada */
    }
  }
}
