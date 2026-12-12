// La «vida» del Examinador: a partir del reloj y de lo que pasa en la sustentación (habla, escucha, piensa) dice, cuadro a
// cuadro, cómo está la cabeza, hacia dónde miran los ojos, si parpadea y si sube las cejas. No dibuja nada: devuelve
// números que después usa caraViva.js. Va aparte para poder probarlo sin navegador.
//
// Por qué se ve viva y no robótica:
//   · la cabeza nunca está del todo quieta: deriva lento, cambia de postura cada tanto y vuelve;
//   · al hablar acompaña cada golpe de voz con un cabeceo corto y a veces sube las cejas al empezar una frase;
//   · al escuchar asiente; al pensar aparta la mirada;
//   · los ojos siguen mirándote aunque la cabeza gire (se corren al revés que la cabeza), parpadean sin ritmo fijo
//     y cada tanto bajan a sus apuntes o se van a un lado;
//   · la boca pasa de una forma a otra mezclando (seis formas: entreabierta, «a», «o», «e», «i», «u»);
//   · el pelo suelto llega un instante después que la cabeza y cuelga (no gira como un casco); los hombros acompañan;
//   · cuando termina de preguntar, a veces sonríe apenas;
//   · respira.
// Y reacciona a lo que pasa en la sustentación (`gesto()`), en el momento justo:
//   · lo que OYE (oido.js): asiente en las pausas de quien responde, sobre todo si su tono baja, y parpadea ahí; cuando
//     termina de responder se pone a pensar (aparta la mirada, a veces aprieta los labios) y vuelve a mirarte al
//     empezar a hablar; si sigues hablando, vuelve a escucharte;
//   · lo que DICE (dichos.js): asiente con «bien, correcto», niega apenas con «no necesariamente», ladea la cabeza y
//     levanta una ceja con «pero…», pone cara de duda con «¿está seguro?», entrecierra los ojos al pedir que expliques,
//     y al terminar una pregunta se queda mirándote, esperando;
//   · su «mmm» mientras piensa la respuesta (rellenos.js): aprieta los labios mientras suena.
// Los gestos de cara nuevos (una ceja, labios apretados, ojos entrecerrados, sorpresa) son capas como las demás: si una
// persona todavía no las tiene, el gesto se hace igual con la cabeza y lo demás.

import { azarDe } from './azar';

const GRADO = Math.PI / 180;
export const BOCAS = 6;                 // formas de boca además de la cerrada (ver visemas.js)

// Miradas disponibles (capas renderizadas) y cuánto acompaña la cabeza a cada una, en grados
export const MIRADAS = {
  abajoIzq: { giro: -2.0, cabeceo: 2.2, ladeo: 0.6 },
  izq: { giro: -2.8, cabeceo: 0.2, ladeo: 0 },
  der: { giro: 2.8, cabeceo: 0.2, ladeo: 0 },
  arribaDer: { giro: 1.8, cabeceo: -1.5, ladeo: -1.0 },
  abajoDer: { giro: 2.0, cabeceo: 2.2, ladeo: -0.6 },
};

// Números al azar repetibles (azar.js): con la misma semilla sale la misma actuación (sirve para las pruebas)
export { azarDe };

// Resorte sin rebote: `s.x` persigue a `meta` y llega suave. `w` = qué tan rápido (más alto, más brusco).
// Con `freno` menor que 1 se pasa un poco y vuelve (así se mueve algo que cuelga, como el pelo).
function resorte(s, meta, w, dt, freno = 1) {
  s.v += (w * w * (meta - s.x) - 2 * freno * w * s.v) * dt;
  s.x += s.v * dt;
}

const tope = (x, limite) => limite * Math.tanh(x / limite);
const hacia = (x, meta, paso) => (x < meta ? Math.min(meta, x + paso) : Math.max(meta, x - paso));

export function crearVida({ semilla = 7, miradas = Object.keys(MIRADAS) } = {}) {
  const azar = azarDe(semilla);
  const entre = (a, b) => a + (b - a) * azar();
  const hay = (n) => miradas.includes(n);
  const elegir = (pares) => {                      // [[nombre, peso], …] entre las miradas que existen
    const ok = pares.filter(([n]) => hay(n));
    if (!ok.length) return '';
    let r = azar() * ok.reduce((s, [, p]) => s + p, 0);
    for (const [n, p] of ok) { r -= p; if (r <= 0) return n; }
    return ok[ok.length - 1][0];
  };
  const eje = () => ({ x: 0, v: 0 });
  const st = {
    t: 0,
    fases: Array.from({ length: 8 }, () => azar() * Math.PI * 2),
    postura: { giro: 0, cabeceo: 0, ladeo: 0 }, sigPostura: entre(1.5, 3.5),
    lento: { giro: eje(), cabeceo: eje(), ladeo: eje() },
    gesto: { giro: 0, cabeceo: 0, ladeo: 0, hasta: 0 }, cola: [],
    rapido: { giro: eje(), cabeceo: eje(), ladeo: eje() },
    acomp: { giro: eje(), cabeceo: eje(), ladeo: eje() },
    acerca: eje(),
    pelo: { giro: eje(), cabeceo: eje(), ladeo: eje() }, torso: eje(),
    sonrisa: 0, sonrisaHasta: 0, saludo: true,
    parp: -9, sigParp: entre(1.0, 2.6),
    mira: '', miraHasta: 0, sigMira: entre(3.5, 7), pesoMira: {},
    cejas: 0, cejasHasta: 0,
    micro: { x: 0, y: 0, sig: 0.8 },
    boca: new Array(BOCAS).fill(0), bocaAntes: 0, callado: 9, sigAcento: 0,
    oyendo: 0, sigAsentir: entre(2.5, 5),
    modoAntes: '', aire: azar() * 6,
    // lo que llega de afuera (`gesto()`), cada uno con su momento
    pendientes: [], ultCue: -99, ultNod: -99, ultDicho: -99, prioDicho: 0,
    piensaCue: null,                                 // pensando antes de responder: { desde, hasta }
    piensaAprieta: false,
    extra: { giro: eje(), cabeceo: eje(), ladeo: eje() }, extraMeta: { giro: 0, cabeceo: 0, ladeo: 0, hasta: 0 },
    capa: { aprieta: 0, entrecierra: 0, ceja1: 0, sorpresa: 0 },
    capaHasta: { aprieta: 0, entrecierra: 0, ceja1: 0, sorpresa: 0 },
    sinMirarHasta: 0,                                // hasta cuándo no aparta la mirada (te está esperando)
  };
  miradas.forEach((n) => { st.pesoMira[n] = 0; });
  const sal = {
    giro: 0, cabeceo: 0, ladeo: 0, tx: 0, ty: 0, cx: 0, cy: 0, cr: 0, acerca: 0,
    peloGiro: 0, peloCabeceo: 0, peloLadeo: 0, peloTx: 0,
    ojoGiro: 0, ojoCabeceo: 0, ojos1: 0, ojos2: 0, mira: st.pesoMira, cejas: 0, sonrisa: 0, boca: st.boca,
    aprieta: 0, entrecierra: 0, ceja1: 0, sorpresa: 0,
  };

  // Un parpadeo ahora, y se sortea cuándo toca el próximo (a veces doble: el siguiente llega enseguida)
  const parpadear = (t, habla) => {
    st.parp = t;
    st.sigParp = t + (azar() < 0.15 ? 0.34 : habla ? entre(1.7, 4.3) : entre(2.3, 5.8));
  };
  // Parpadeo «de ocasión» (al mover los ojos, al acomodarse): reemplaza al que venía, no se suma
  const quiza = (t, prob, habla) => { if (t - st.parp > 1.1 && azar() < prob) parpadear(t, habla); };
  const encolar = (...gs) => { st.cola.push(...gs); st.cola.sort((a, b) => a.en - b.en); };
  const asentir = (t, fuerza, doble) => {
    // la meta dura un instante: el resorte alcanza a recorrer algo más de la mitad (queda en unos 3,5° de cabeceo)
    st.gesto = { giro: 0, cabeceo: 6.2 * fuerza, ladeo: 0, hasta: t + 0.17 };
    if (doble) encolar({ en: t + 0.46, giro: 0, cabeceo: 4.8 * fuerza, ladeo: 0, dura: 0.15 });
    st.ultNod = t;
  };
  // «no» con la cabeza: dos idas y vueltas cortas que se apagan (con el resorte quedan en ±1,5–2° más o menos)
  const negar = (t, fuerza) => {
    const a = 4.2 * fuerza;
    encolar({ en: t, giro: a, cabeceo: 0, ladeo: 0, dura: 0.14 }, { en: t + 0.17, giro: -a * 1.1, cabeceo: 0, ladeo: 0, dura: 0.16 },
      { en: t + 0.36, giro: a * 0.75, cabeceo: 0, ladeo: 0, dura: 0.14 }, { en: t + 0.53, giro: -a * 0.35, cabeceo: 0, ladeo: 0, dura: 0.1 });
  };
  // una postura que se sostiene un rato (ladear la cabeza al dudar, echarla atrás con la sorpresa…) y vuelve sola
  const sostenerPose = (giro, cabeceo, ladeo, dura) => { st.extraMeta = { giro, cabeceo, ladeo, hasta: st.t + dura }; };
  const sostener = (capa, dura) => { st.capaHasta[capa] = Math.max(st.capaHasta[capa], st.t + dura); };
  const lado = () => (azar() < 0.5 ? -1 : 1);

  // Lo que llega de la sustentación. Los de lo que oye valen mientras escucha; los de lo que dice, mientras habla (si la voz
  // se cortó antes de esa palabra, ya no). Varios seguidos no se amontonan: dentro de 1,1 s solo pasa uno más fuerte.
  const PRIORIDAD = { niega: 3, duda: 3, sorpresa: 3, evalua: 2, afirma: 2, contraste: 2, escruta: 1, enfasis: 1 };
  function aplicar(g, modo, ceno) {
    const t = st.t;
    const escucha = modo === 'escucha' || modo === 'espera';
    const habla = modo === 'habla';
    if (g.tipo === 'pausa' || g.tipo === 'tonoBajo') {
      if (!escucha || st.piensaCue) return;
      st.ultCue = t;
      const pausa = g.tipo === 'pausa';
      const prob = (pausa ? (g.bajo ? 0.85 : 0.5) : 0.42) * (ceno ? 0.75 : 1);
      if (t - st.ultNod > (pausa ? 1.6 : 2.2) && azar() < prob) {
        asentir(t, (ceno ? 0.55 : entre(0.6, 0.95)) * (pausa ? 1 : 0.75), pausa && !ceno && azar() < 0.18);
      }
      // quien escucha parpadea en las pausas de quien habla
      if (pausa && t - st.parp > 0.9 && azar() < 0.5) st.sigParp = Math.min(st.sigParp, t + entre(0.08, 0.3));
      return;
    }
    if (g.tipo === 'fin') {
      // terminó de responder: un «ajá» con la cabeza, y se pone a pensar (aparta la mirada, a veces aprieta los labios)
      if (!escucha || st.piensaCue) return;
      st.ultCue = t;
      st.piensaCue = { desde: t, hasta: 0 };
      st.piensaAprieta = azar() < (ceno ? 0.6 : 0.45);
      if (t - st.ultNod > 0.8 && azar() < (ceno ? 0.4 : 0.6)) encolar({ en: t + entre(0.05, 0.2), giro: 0, cabeceo: ceno ? 2.8 : 3.8, ladeo: 0, dura: 0.15 });
      st.mira = ''; st.sigMira = t + entre(0.35, 0.6); st.sinMirarHasta = 0;
      return;
    }
    if (g.tipo === 'sigue') {
      // siguió hablando: vuelve a escucharle
      if (!st.piensaCue) return;
      st.piensaCue = null;
      if (st.mira) st.miraHasta = Math.min(st.miraHasta, t + 0.08);
      return;
    }
    if (g.tipo === 'espera') {
      // terminó de preguntar: te mira, esperando la respuesta; las cejas arriba un instante, la cabeza apenas ladeada
      st.sinMirarHasta = t + entre(2.0, 2.8);
      if (st.mira) st.miraHasta = t;
      if (!ceno || azar() < 0.5) st.cejasHasta = t + entre(0.4, 0.6);
      sostenerPose(0, 0.6, lado() * entre(1.0, 1.6), entre(1.6, 2.4));
      return;
    }
    if (g.tipo === 'mmm') {
      // su «mmm» mientras piensa (rellenos.js): labios apretados mientras suena y la cabeza apenas ladeada
      const dura = Math.max(0.3, Math.min(2, (Number(g.dura) || 600) / 1000));
      sostener('aprieta', dura + 0.08);
      sostenerPose(0, 0.7, lado() * entre(0.8, 1.4), dura + 0.4);
      return;
    }
    if (!habla || !(g.tipo in PRIORIDAD)) return;
    const prio = PRIORIDAD[g.tipo];
    if (t - st.ultDicho < 1.1 && prio <= st.prioDicho) return;
    st.ultDicho = t; st.prioDicho = prio;
    switch (g.tipo) {
      case 'afirma':
        if (t - st.ultNod > 0.7) asentir(t, ceno ? 0.6 : 0.85, !ceno && azar() < 0.35);
        if (azar() < 0.4) st.cejasHasta = t + entre(0.3, 0.45);
        break;
      case 'niega': negar(t, ceno ? 1.1 : 1); break;
      case 'contraste':
        sostenerPose(entre(-0.8, 0.8), 0.3, lado() * entre(1.6, 2.4), entre(0.8, 1.2));
        if (azar() < 0.55) sostener('ceja1', entre(0.7, 1.0));
        break;
      case 'duda':
        sostenerPose(0, -0.4, lado() * entre(2.0, 2.8), entre(1.1, 1.6));
        sostener('ceja1', entre(1.0, 1.5));
        break;
      case 'evalua':
        sostener('aprieta', entre(0.6, 0.9));
        if (t - st.ultNod > 1) asentir(t, 0.45, false);
        break;
      case 'sorpresa':
        sostener('sorpresa', entre(0.8, 1.1));
        sostenerPose(0, -1.6, 0, 0.7);
        break;
      case 'escruta':
        sostener('entrecierra', entre(0.9, 1.3));
        sostenerPose(0, 1.0, 0, 1.0);
        break;
      case 'enfasis':
        st.cejasHasta = t + entre(0.32, 0.5);
        if (t - st.ultNod > 1.2) asentir(t, 0.55, false);
        break;
      default: break;
    }
  }

  function unPaso(dt, modo, bocaAhora, oye, ceno) {
    st.t += dt;
    const t = st.t;
    while (st.pendientes.length && st.pendientes[0].en <= t) aplicar(st.pendientes.shift(), modo, ceno);
    const habla = modo === 'habla';
    // pensar antes de responder (lo pidió el oído): dura hasta que empieza a hablar y un instante más (quien empieza a
    // responder lo hace todavía mirando a otro lado); si la respuesta no llega, unos segundos y vuelve a escuchar
    if (st.piensaCue) {
      const pc = st.piensaCue;
      if (habla && !pc.hasta) pc.hasta = t + entre(0.3, 0.7);
      if ((pc.hasta && t >= pc.hasta) || t - pc.desde > 7 || !(habla || modo === 'escucha' || modo === 'espera')) {
        st.piensaCue = null;
        if (st.mira) st.miraHasta = Math.min(st.miraHasta, t);
      }
    }
    const piensa = modo === 'piensa' || !!st.piensaCue;
    const escucha = modo === 'escucha' && !st.piensaCue;
    const cambioModo = modo !== st.modoAntes;

    // ── postura: cada tanto se acomoda
    if (t >= st.sigPostura || (cambioModo && st.modoAntes)) {
      const amp = habla ? 1.25 : piensa ? 0.85 : 1;
      st.postura = { giro: entre(-2.3, 2.3) * amp, cabeceo: entre(-0.8, 1.3) * amp, ladeo: entre(-1.6, 1.6) * amp };
      st.sigPostura = t + (habla ? entre(1.6, 3.4) : entre(3.2, 7.2));
      quiza(t, 0.3, habla);                         // al acomodarse suele parpadear
    }
    // el carácter cambia la postura de fondo: serio = mentón abajo; exigente = mentón arriba y cabeza ladeada
    const fondoCab = ceno >= 2 ? -1.3 : ceno >= 1 ? 1.2 : 0;
    const fondoLad = ceno >= 2 ? 1.5 : 0;
    resorte(st.lento.giro, st.postura.giro, 2.6, dt);
    resorte(st.lento.cabeceo, st.postura.cabeceo + fondoCab, 2.6, dt);
    resorte(st.lento.ladeo, st.postura.ladeo + fondoLad, 2.6, dt);

    // ── la boca: mezcla corta entre formas (0 cerrada, 1 entreabierta, 2 «a», 3 «o», 4 «e», 5 «i», 6 «u»)
    for (let i = 0; i < BOCAS; i++) st.boca[i] = hacia(st.boca[i], bocaAhora === i + 1 ? 1 : 0, dt / 0.04);

    // ── sonrisa leve: al saludar y, a veces, cuando termina de preguntar y se queda esperando. Nunca seria ni hablando.
    if (cambioModo && !ceno && (escucha || modo === 'espera')) {
      const venia = st.modoAntes === 'habla';
      if ((st.saludo && azar() < 0.7) || (venia && azar() < 0.4)) st.sonrisaHasta = t + entre(1.6, 3.2);
      st.saludo = false;
    }
    const sonrie = t < st.sonrisaHasta && !habla && !piensa && !ceno && bocaAhora === 0 && !(t < st.capaHasta.aprieta);
    st.sonrisa = hacia(st.sonrisa, sonrie ? 1 : 0, dt / (sonrie ? 0.4 : habla ? 0.12 : 0.6));

    // ── al hablar: cada golpe de voz empuja la cabeza un poco; al empezar una frase, a veces sube las cejas
    if (habla) {
      const golpe = bocaAhora > 0 && (st.bocaAntes === 0 || (bocaAhora === 2 && st.bocaAntes !== 2));
      if (golpe) {
        const frase = st.callado > 0.38;             // venía de un silencio: empieza una frase
        if (frase) {
          if (azar() < (ceno ? 0.2 : 0.45)) st.cejasHasta = t + entre(0.32, 0.6);
          if (azar() < 0.5) st.sigPostura = t;        // cada frase, otra postura
          if (!st.mira && azar() < 0.22) st.sigMira = t;
        }
        if (t >= st.sigAcento) {
          const f = (bocaAhora === 2 ? 1.25 : 0.8) * (frase ? 1.5 : 1);
          const arriba = !frase && azar() < 0.28;     // no todos los acentos bajan: algunos levantan el mentón
          st.gesto = { giro: entre(-1.4, 1.4), cabeceo: (arriba ? -0.6 : 1) * entre(2.2, 4.4) * f, ladeo: entre(-0.9, 0.9), hasta: t + 0.1 };
          st.sigAcento = t + entre(0.2, 0.42);
        }
      }
      st.callado = bocaAhora > 0 ? 0 : st.callado + dt;
    } else {
      st.callado = 9;
    }
    st.bocaAntes = bocaAhora;

    // ── al escuchar: asiente, sobre todo si quien expone lleva un rato hablando
    if (escucha) {
      st.oyendo = oye > 0.12 ? st.oyendo + dt : Math.max(0, st.oyendo - dt * 2);
      // (si el oído está avisando las pausas, se asiente ahí y no por reloj)
      if (t >= st.sigAsentir && (st.oyendo > 1.3 || t >= st.sigAsentir + 4.5) && t - st.ultCue > 8 && t - st.ultNod > 1.5) {
        asentir(t, ceno ? 0.7 : entre(0.75, 1.1), azar() < 0.3);
        st.sigAsentir = t + (ceno ? entre(5, 10) : entre(3, 6.5));
        if (!ceno && azar() < 0.25) st.cejasHasta = t + entre(0.3, 0.5);
      }
    } else {
      st.oyendo = 0;
    }

    // ── gestos rápidos (asentir, acentos): la meta dura un instante y vuelve a cero
    while (st.cola.length && t >= st.cola[0].en) {
      const g = st.cola.shift();
      st.gesto = { giro: g.giro, cabeceo: g.cabeceo, ladeo: g.ladeo, hasta: t + g.dura };
    }
    const vivo = t < st.gesto.hasta;
    resorte(st.rapido.giro, vivo ? st.gesto.giro : 0, 11, dt);
    resorte(st.rapido.cabeceo, vivo ? st.gesto.cabeceo : 0, 11, dt);
    resorte(st.rapido.ladeo, vivo ? st.gesto.ladeo : 0, 11, dt);
    // posturas que se sostienen un rato (ladear al dudar, echar la cabeza atrás con la sorpresa…)
    const sost = t < st.extraMeta.hasta;
    resorte(st.extra.giro, sost ? st.extraMeta.giro : 0, 5.5, dt);
    resorte(st.extra.cabeceo, sost ? st.extraMeta.cabeceo : 0, 5.5, dt);
    resorte(st.extra.ladeo, sost ? st.extraMeta.ladeo : 0, 5.5, dt);

    // ── las caras de las capas nuevas: entran rápido, se sostienen y se van; nunca dos que se pisan
    const quiere = (k) => t < st.capaHasta[k];
    const mSorpresa = quiere('sorpresa') ? 1 : 0;
    const mCeja1 = quiere('ceja1') && !mSorpresa ? 1 : 0;
    const mEntre = quiere('entrecierra') && !mSorpresa ? 1 : 0;
    // labios apretados: evaluando, o pensando qué responder; nunca con la boca abierta ni sonriendo
    let mAprieta = quiere('aprieta') || (st.piensaCue && st.piensaAprieta && t - st.piensaCue.desde > 0.5 && !habla) ? 1 : 0;
    if (bocaAhora > 0 || st.sonrisa > 0.05) mAprieta = 0;
    st.capa.sorpresa = hacia(st.capa.sorpresa, mSorpresa, dt / (mSorpresa ? 0.12 : 0.3));
    st.capa.ceja1 = hacia(st.capa.ceja1, mCeja1, dt / (mCeja1 ? 0.14 : 0.28));
    st.capa.entrecierra = hacia(st.capa.entrecierra, mEntre, dt / (mEntre ? 0.16 : 0.25));
    // (al abrir la boca se suelta de una: encima van las bocas, que entran en un par de cuadros)
    st.capa.aprieta = bocaAhora > 0 ? 0 : hacia(st.capa.aprieta, mAprieta, dt / (mAprieta ? 0.18 : habla ? 0.06 : 0.22));

    // ── la mirada: casi siempre a quien expone; cada tanto a sus apuntes o a un lado. Al pensar, se aparta.
    // (si te está esperando o tiene los ojos en un gesto —sorpresa, entrecerrados—, no la aparta)
    if (t < st.sinMirarHasta || mSorpresa || mEntre || st.capa.sorpresa > 0.01 || st.capa.entrecierra > 0.01) {
      if (st.mira) st.miraHasta = Math.min(st.miraHasta, t);
      st.sigMira = Math.max(st.sigMira, t + 0.3);
    }
    if (piensa && cambioModo && !st.mira) st.sigMira = t + 0.15;
    if (st.mira && t >= st.miraHasta) {
      st.mira = '';
      st.sigMira = t + (habla ? entre(2.6, 6) : piensa ? entre(0.5, 1.1) : entre(5, 11));
      quiza(t, 0.4, habla);
    } else if (!st.mira && t >= st.sigMira) {
      st.mira = piensa ? elegir([['arribaDer', 6], ['abajoIzq', 3], ['izq', 1]])
        : habla ? elegir([['izq', 3], ['der', 3], ['arribaDer', 2], ['abajoIzq', 2]])
          : elegir([['abajoIzq', 6], ['abajoDer', 2.5], ['izq', 1], ['der', 1]]);
      st.miraHasta = t + (piensa ? entre(1.3, 2.4) : habla ? entre(0.3, 0.65) : entre(0.6, 1.3));
      if (!st.mira) st.sigMira = t + 30;
      else quiza(t, 0.55, habla);                    // los ojos suelen moverse detrás de un parpadeo
    }
    let pesoTotal = 0;
    for (const n of miradas) {
      st.pesoMira[n] = hacia(st.pesoMira[n], n === st.mira ? 1 : 0, dt / 0.05);
      pesoTotal += st.pesoMira[n];
    }
    const ac = MIRADAS[st.mira] || null;
    resorte(st.acomp.giro, ac ? ac.giro : 0, 6.5, dt);
    resorte(st.acomp.cabeceo, ac ? ac.cabeceo : 0, 6.5, dt);
    resorte(st.acomp.ladeo, ac ? ac.ladeo : 0, 6.5, dt);

    // ── parpadeo: medio cerrado, cerrado, medio cerrado (185 ms en total), sin ritmo fijo
    if (t >= st.sigParp) parpadear(t, habla);
    const tp = t - st.parp;
    sal.ojos2 = tp >= 0.045 && tp < 0.125 ? 1 : 0;
    sal.ojos1 = (tp >= 0 && tp < 0.045) || (tp >= 0.125 && tp < 0.185) ? 1 : 0;

    // ── cejas (las dos arriba; no junto con una sola ni con la sorpresa, que ya las traen)
    const mCejas = t < st.cejasHasta && !mSorpresa && !mCeja1 ? 1 : 0;
    st.cejas = hacia(st.cejas, mCejas, dt / (mCejas ? 0.11 : 0.24));

    // ── la suma: postura + deriva lenta + gestos + lo que acompaña a la mirada
    const ruido = (f1, f2, k) => 0.62 * Math.sin(t * f1 + st.fases[k]) + 0.38 * Math.sin(t * f2 + st.fases[k + 1]);
    const vaiven = habla ? 1.2 : 1;
    const giro = st.lento.giro.x + st.rapido.giro.x + st.acomp.giro.x + st.extra.giro.x + 0.55 * vaiven * ruido(0.71, 1.93, 0);
    const cabeceo = st.lento.cabeceo.x + st.rapido.cabeceo.x + st.acomp.cabeceo.x + st.extra.cabeceo.x + 0.4 * vaiven * ruido(0.53, 1.71, 2);
    const ladeo = st.lento.ladeo.x + st.rapido.ladeo.x + st.acomp.ladeo.x + st.extra.ladeo.x + 0.35 * vaiven * ruido(0.43, 1.37, 4);
    // tope blando: aunque coincidan varios gestos, nunca pasa de lo que el dibujo aguanta sin deformarse
    sal.giro = tope(giro, 5.2) * GRADO;
    sal.cabeceo = tope(cabeceo, 5.2) * GRADO;
    sal.ladeo = tope(ladeo, 3.8) * GRADO;
    // al ladear, la cabeza también se corre un poco (el cuello se dobla más abajo que el centro de la cabeza)
    sal.tx = -sal.ladeo * 0.14;
    sal.ty = 0;

    // ── el pelo suelto: sigue a la cabeza con un instante de atraso y un pequeño vaivén; y como cuelga, al ladear
    //    la cabeza no se inclina del todo con ella
    resorte(st.pelo.giro, sal.giro, 9, dt, 0.34);
    resorte(st.pelo.cabeceo, sal.cabeceo, 9, dt, 0.34);
    resorte(st.pelo.ladeo, sal.ladeo * 0.45, 8, dt, 0.3);
    sal.peloGiro = st.pelo.giro.x;
    sal.peloCabeceo = st.pelo.cabeceo.x;
    sal.peloLadeo = st.pelo.ladeo.x;
    sal.peloTx = sal.tx;

    // ── los hombros: se inclinan apenas, al revés que la cabeza, y se mecen muy lento
    resorte(st.torso, -0.2 * sal.ladeo + 0.0035 * Math.sin(t * 0.37 + st.fases[7]), 2.2, dt);
    sal.cr = st.torso.x;

    // ── respira y se mece apenas
    st.aire += dt * (Math.PI * 2) / (habla ? 3.5 : 4.4);
    sal.cy = -0.0021 * (0.5 - 0.5 * Math.cos(st.aire));
    sal.cx = 0.001 * Math.sin(t * 0.52 + st.fases[6]);

    // ── se acerca un poco cuando escucha (algo más si te está esperando), se echa atrás cuando piensa
    resorte(st.acerca, escucha ? (t < st.sinMirarHasta ? 1.25 : 1) : habla ? 0.45 : piensa ? 0 : 0.3, 1.7, dt);
    sal.acerca = st.acerca.x;

    // ── los ojos compensan el giro de la cabeza (siguen mirando a la cámara) + saltitos mínimos
    if (t >= st.micro.sig) {
      st.micro.x = entre(-0.9, 0.9) * GRADO;
      st.micro.y = entre(-0.6, 0.6) * GRADO;
      st.micro.sig = t + entre(0.6, 1.9);
    }
    const libre = 1 - Math.min(1, pesoTotal);
    sal.ojoGiro = (-0.85 * sal.giro + st.micro.x) * libre;
    sal.ojoCabeceo = (-0.85 * sal.cabeceo + st.micro.y) * libre;
    sal.cejas = st.cejas;
    sal.sonrisa = st.sonrisa;
    sal.aprieta = st.capa.aprieta;
    sal.entrecierra = st.capa.entrecierra;
    sal.ceja1 = st.capa.ceja1;
    sal.sorpresa = st.capa.sorpresa;
    st.modoAntes = modo;
  }

  return {
    // Avanza `dt` segundos. modo: 'espera' | 'escucha' | 'habla' | 'piensa'; boca: forma de ahora (0–3);
    // oye: volumen del micrófono de quien expone (0–1); ceno: 0 sereno, 1 serio, 2 enojado.
    paso(dt, { modo = 'espera', boca = 0, oye = 0, ceno = 0 } = {}) {
      let falta = Math.min(Math.max(dt || 0, 0), 0.25);
      const b = boca | 0;
      while (falta > 1e-6) {                          // pasos cortos: los resortes no toleran saltos largos
        const d = Math.min(falta, 1 / 60);
        unPaso(d, modo, b, oye, ceno);
        falta -= d;
      }
      return sal;
    },
    // Un gesto de la sustentación: { tipo, retraso (s: dentro de cuánto), …datos }. 'cancelar' descarta los de lo
    // que iba a decir (se cortó la voz) que todavía no pasaron.
    gesto(g) {
      if (!g || typeof g.tipo !== 'string') return;
      if (g.tipo === 'cancelar') { st.pendientes = st.pendientes.filter((p) => !(p.tipo in PRIORIDAD) && p.tipo !== 'espera'); return; }
      st.pendientes.push({ ...g, en: st.t + Math.max(0, Math.min(60, Number(g.retraso) || 0)) });
      st.pendientes.sort((a, b) => a.en - b.en);
      if (st.pendientes.length > 40) st.pendientes.splice(0, st.pendientes.length - 40);
    },
    get tiempo() { return st.t; },
  };
}
