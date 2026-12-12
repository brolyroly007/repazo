// Dibuja al Examinador «vivo» en un lienzo: la misma foto 3D, pero con la cabeza que gira, asiente y se ladea, los ojos
// que se corren, el pelo que cuelga y se balancea y el cuerpo que respira. No hay video ni se renderiza nada en el
// servidor: son tres imágenes y una cuenta por punto que hace la tarjeta gráfica del propio equipo (WebGL, lo trae
// cualquier navegador).
//
//   · fondo   : la oficina sin ella (lo que aparece detrás cuando la cabeza se corre);
//   · persona : ella recortada, con transparencia;
//   · mapa    : una imagen chica de datos, en dos mitades. Izquierda: rojo = qué tan cerca de la cámara está cada
//               punto; verde = cuánto sigue ese punto a la cabeza (1 la cabeza, 0 el cuerpo, el cuello en medio);
//               azul = la abertura de los ojos. Derecha: rojo = cuánto «cuelga» el pelo (0 pegado a la cabeza, 1 las
//               puntas).
//
// En cada cuadro: (1) se arma la cara en una imagen intermedia (persona + las capas que tocan: ceño, cejas, una ceja,
// sorpresa, mirada, ojos entrecerrados, parpadeo, sonrisa, labios apretados, boca); (2) se dibuja en pantalla corriendo cada punto según la postura: un punto que está más
// cerca de la cámara (la nariz) se corre más que uno que está más lejos (las orejas), y eso es lo que se ve como un
// giro. Al final lleva un grano finísimo que cambia, como el de una cámara de verdad: sin él, el fondo quieto delata
// que es una foto.
// Las imágenes están en public/examinador (foto, fondo, persona recortada, mapa y capas de cada gesto).

const VERTICES = `
attribute vec2 aP;
uniform vec4 uR;
uniform float uY;
varying vec2 vT;
varying vec2 vQ;
void main() {
  vT = aP;
  vQ = uR.xy + aP * uR.zw;
  gl_Position = vec4(vQ.x * 2.0 - 1.0, (vQ.y * 2.0 - 1.0) * uY, 0.0, 1.0);
}`;

const PUNTOS_CAPA = `
precision mediump float;
varying vec2 vT;
uniform sampler2D uT;
uniform float uOp;
void main() { gl_FragColor = texture2D(uT, vT) * uOp; }`;

const PUNTOS_FINAL = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vQ;
uniform sampler2D uCara;
uniform sampler2D uFondo;
uniform sampler2D uMapa;
uniform sampler2D uRuido;
uniform vec3 uGiro;
uniform vec3 uGiroPelo;
uniform vec4 uMov;
uniform vec2 uMovPelo;
uniform vec2 uMira;
uniform vec2 uPiv;
uniform vec2 uMet;
uniform float uRz;
uniform float uEsc;
uniform float uCr;
uniform float uBorde;
uniform vec4 uGrano;
// cuánto se corre el punto que en reposo está en p (x, y) y cuánto es «ojo» (z)
vec3 corre(vec2 p) {
  vec2 pm = vec2(clamp(p.x, uBorde, 1.0 - uBorde) * 0.5, p.y);
  vec3 m = texture2D(uMapa, pm).rgb;
  float suelto = texture2D(uMapa, pm + vec2(0.5, 0.0)).r;
  vec3 g = mix(uGiro, uGiroPelo, suelto);
  float z = (m.r - 0.5) * uRz;
  float x = (p.x - uPiv.x) * uMet.x;
  float y = (uPiv.y - p.y) * uMet.y;
  vec2 d = m.g * (vec2((g.y * z - g.z * y) / uMet.x, (g.x * z - g.z * x) / uMet.y) + mix(uMov.xy, uMovPelo, suelto));
  float c = clamp((1.0 - p.y) / 0.45, 0.0, 1.0);
  c = c * c * (3.0 - 2.0 * c);
  d += c * (uMov.zw + uCr * vec2(-(1.0 - p.y) * uMet.y / uMet.x, -(p.x - 0.5) * uMet.x / uMet.y));
  return vec3(d, m.b);
}
void main() {
  vec2 q = vec2(0.5, 1.0) + (vQ - vec2(0.5, 1.0)) / uEsc;
  vec3 c = corre(q);
  c = corre(q - c.xy);
  c = corre(q - c.xy);
  vec4 s = texture2D(uCara, q - c.xy - c.z * uMira);
  vec3 color = texture2D(uFondo, vQ).rgb * (1.0 - s.a) + s.rgb;
  color += (texture2D(uRuido, vQ * uGrano.xy + uGrano.zw).r - 0.5) * 0.02;
  gl_FragColor = vec4(color, 1.0);
}`;

const RADIO_OJO = 0.0117;                       // metros: con esto un giro del ojo pasa a corrimiento del iris
const ANCHOS = [640, 960, 1600];
const LADO_RUIDO = 64;

// Qué tamaño de imágenes conviene para el lugar donde se va a ver (como hace `srcset` con una foto)
export function anchoPara(el) {
  const caja = el.getBoundingClientRect();
  const dpr = Math.min((typeof window !== 'undefined' && window.devicePixelRatio) || 1, 2);
  const hace = Math.max(caja.width, caja.height * 16 / 9) * dpr;
  return ANCHOS.find((a) => a >= hace * 0.92) || ANCHOS[ANCHOS.length - 1];
}

const cargar = (url) => new Promise((ok, mal) => {
  const im = new Image();
  im.decoding = 'async';
  im.onload = () => ok(im);
  im.onerror = () => mal(new Error(`no cargó ${url}`));
  im.src = url;
});

function programa(gl, vert, frag) {
  const hacer = (tipo, txt) => {
    const s = gl.createShader(tipo);
    gl.shaderSource(s, txt);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
    return s;
  };
  const p = gl.createProgram();
  gl.attachShader(p, hacer(gl.VERTEX_SHADER, vert));
  gl.attachShader(p, hacer(gl.FRAGMENT_SHADER, frag));
  gl.bindAttribLocation(p, 0, 'aP');
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'programa');
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const nombre = gl.getActiveUniform(p, i).name; u[nombre] = gl.getUniformLocation(p, nombre); }
  return { p, u };
}

function textura(gl, fuente, lista) {
  const t = gl.createTexture();
  lista.push(t);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (fuente) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fuente);
  return t;
}

// Crea el dibujante sobre `lienzo`. Devuelve una promesa: se cumple cuando ya puede dibujar (persona, fondo, mapa y
// parpadeo cargados); las demás capas llegan después y se usan desde que están. Falla si no hay WebGL.
//   base    : '/examinador/lucia-paredes'
//   datos   : { pivote, metros, rangoZ, capas: { nombre: [x0, y0, x1, y1] } }
//   miradas : { abajoIzq: 'mira1', … } las miradas a otro lado que se van a usar (cada una es una capa más)
//   extras  : otras capas a traer de entrada (bocas, cejas arriba, sonrisa)
export async function crearCaraViva(lienzo, { base, ancho, datos, miradas = {}, extras = [] }) {
  const opciones = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' };
  const gl = lienzo.getContext('webgl', opciones) || lienzo.getContext('experimental-webgl', opciones);
  if (!gl) throw new Error('sin WebGL');
  let muerto = false;
  const perdido = (e) => { e.preventDefault(); muerto = true; };
  lienzo.addEventListener('webglcontextlost', perdido);

  const url = (nombre, conAncho = true) => `${base}-${nombre}${conAncho ? `-${ancho}` : ''}.webp`;
  const [imPersona, imFondo, imMapa] = await Promise.all([cargar(url('persona')), cargar(url('fondo')), cargar(url('mapa', false))]);
  const W = imPersona.naturalWidth;
  const H = imPersona.naturalHeight;
  lienzo.width = W;
  lienzo.height = H;

  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  const pCapa = programa(gl, VERTICES, PUNTOS_CAPA);
  const pFinal = programa(gl, VERTICES, PUNTOS_FINAL);
  const cuadrado = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, cuadrado);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.DEPTH_TEST);

  const texturas = [];
  const tPersona = textura(gl, imPersona, texturas);
  const tFondo = textura(gl, imFondo, texturas);
  const tMapa = textura(gl, imMapa, texturas);
  const tCara = textura(gl, null, texturas);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const marco = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tCara, 0);
  if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) throw new Error('sin imagen intermedia');
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  // el grano: un cuadradito de puntos al azar que se repite y se corre de lugar unas 24 veces por segundo
  const ruido = new Uint8Array(LADO_RUIDO * LADO_RUIDO);
  for (let i = 0; i < ruido.length; i++) ruido[i] = Math.floor(Math.random() * 256);
  const tRuido = textura(gl, null, texturas);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, LADO_RUIDO, LADO_RUIDO, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, ruido);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
  let granoX = 0;
  let granoY = 0;
  let granoEn = 0;

  // Capas: de cada imagen (del tamaño de la foto entera, casi toda transparente) se sube solo su rectángulo
  const capas = {};
  const pedidas = {};
  const recorte = document.createElement('canvas');
  const pedir = (nombre) => {
    if (pedidas[nombre] || muerto || !datos.capas[nombre]) return pedidas[nombre];
    pedidas[nombre] = cargar(url(nombre)).then((im) => {
      if (muerto) return;
      const [x0, y0, x1, y1] = datos.capas[nombre];
      const sx = Math.max(0, Math.floor(x0 * W));
      const sy = Math.max(0, Math.floor(y0 * H));
      const sw = Math.min(W, Math.ceil(x1 * W)) - sx;
      const sh = Math.min(H, Math.ceil(y1 * H)) - sy;
      recorte.width = sw;
      recorte.height = sh;
      const c2 = recorte.getContext('2d');
      c2.clearRect(0, 0, sw, sh);
      c2.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
      capas[nombre] = { t: textura(gl, recorte, texturas), r: [sx / W, sy / H, sw / W, sh / H] };
    }).catch(() => { /* esa capa no llegó: el dibujo sigue sin ella */ });
    return pedidas[nombre];
  };
  await Promise.all([pedir('ojos1'), pedir('ojos2')]);
  [...extras, ...Object.values(miradas)].forEach(pedir);

  const capa = (nombre, opacidad) => {
    const c = capas[nombre];
    if (!c || opacidad < 0.004) return;
    gl.bindTexture(gl.TEXTURE_2D, c.t);
    gl.uniform4f(pCapa.u.uR, c.r[0], c.r[1], c.r[2], c.r[3]);
    gl.uniform1f(pCapa.u.uOp, Math.min(1, opacidad));
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };

  return {
    ancho: W,
    alto: H,
    get vivo() { return !muerto; },
    tiene: (nombre) => !!capas[nombre],
    // v: lo que devuelve vida.paso(); ceno: 0 sereno, 1 serio, 2 enojado
    dibujar(v, ceno = 0) {
      if (muerto) return false;
      // 1) la cara de este cuadro, sin mover
      gl.bindFramebuffer(gl.FRAMEBUFFER, marco);
      gl.viewport(0, 0, W, H);
      gl.useProgram(pCapa.p);
      gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(pCapa.u.uT, 0);
      gl.uniform1f(pCapa.u.uY, 1);
      gl.disable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, tPersona);
      gl.uniform4f(pCapa.u.uR, 0, 0, 1, 1);
      gl.uniform1f(pCapa.u.uOp, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      if (ceno > 0) {
        const n = ceno >= 2 ? 'cejas2' : 'cejas1';
        if (!pedidas[n]) pedir(n);
        capa(n, 1);
      }
      capa('cejas3', v.cejas);
      capa('ceja1', v.ceja1 || 0);              // una sola ceja arriba (duda)
      capa('sorpresa', v.sorpresa || 0);        // cejas arriba y ojos bien abiertos
      for (const k in miradas) capa(miradas[k], v.mira[k] || 0);
      capa('entrecierra', v.entrecierra || 0);  // ojos entrecerrados (el parpadeo va encima)
      capa('ojos1', v.ojos1);
      capa('ojos2', v.ojos2);
      capa('sonrisa', v.sonrisa || 0);
      capa('aprieta', v.aprieta || 0);          // labios apretados («mmm…»); al hablar mandan las bocas
      for (let i = 0; i < v.boca.length; i++) capa(`boca${i + 1}`, v.boca[i]);
      // 2) a pantalla, con la postura
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.disable(gl.BLEND);
      gl.useProgram(pFinal.p);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, tFondo);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, tMapa);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, tRuido);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tCara);
      const u = pFinal.u;
      gl.uniform1i(u.uCara, 0);
      gl.uniform1i(u.uFondo, 1);
      gl.uniform1i(u.uMapa, 2);
      gl.uniform1i(u.uRuido, 3);
      gl.uniform4f(u.uR, 0, 0, 1, 1);
      gl.uniform1f(u.uY, -1);
      gl.uniform3f(u.uGiro, v.cabeceo, v.giro, v.ladeo);
      // el pelo suelto usa su propia postura (atrasada); si el motor no la da, la de la cabeza
      gl.uniform3f(u.uGiroPelo, v.peloCabeceo ?? v.cabeceo, v.peloGiro ?? v.giro, v.peloLadeo ?? v.ladeo);
      gl.uniform4f(u.uMov, v.tx, v.ty, v.cx, v.cy);
      gl.uniform2f(u.uMovPelo, v.peloTx ?? v.tx, v.ty);
      gl.uniform2f(u.uMira, RADIO_OJO * v.ojoGiro / datos.metros[0], RADIO_OJO * v.ojoCabeceo / datos.metros[1]);
      gl.uniform2f(u.uPiv, datos.pivote[0], datos.pivote[1]);
      gl.uniform2f(u.uMet, datos.metros[0], datos.metros[1]);
      gl.uniform1f(u.uRz, datos.rangoZ);
      gl.uniform1f(u.uEsc, 1 + 0.016 * (v.acerca || 0));
      gl.uniform1f(u.uCr, v.cr || 0);
      gl.uniform1f(u.uBorde, 0.5 / (imMapa.naturalWidth / 2));
      const ahora = typeof performance !== 'undefined' ? performance.now() : 0;
      if (ahora - granoEn > 41) { granoEn = ahora; granoX = Math.random(); granoY = Math.random(); }
      gl.uniform4f(u.uGrano, W / LADO_RUIDO, H / LADO_RUIDO, granoX, granoY);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      return true;
    },
    // Suelta lo que ocupa en la tarjeta gráfica. El contexto NO se da por perdido a propósito: si el mismo lienzo
    // vuelve a usarse (React monta dos veces en desarrollo), `getContext` devuelve ese mismo contexto.
    destruir() {
      if (muerto && !texturas.length) return;
      muerto = true;
      lienzo.removeEventListener('webglcontextlost', perdido);
      texturas.splice(0).forEach((t) => gl.deleteTexture(t));
      gl.deleteFramebuffer(marco);
      gl.deleteBuffer(cuadrado);
      gl.deleteProgram(pCapa.p);
      gl.deleteProgram(pFinal.p);
    },
  };
}
