"use client";

/*
 * Sustentación EN VIVO con la docente: micrófono ↔ Gemini Live por WebSocket, voz a voz.
 * Adaptado del motor «live» de la sala oral de RedactorIA, en versión de una sola docente:
 *  · el micrófono va a 16 kHz en trozos de 20 ms (AudioWorklet) y se manda en base64;
 *  · la voz de la docente llega como PCM de 24 kHz y se encola sin cortes;
 *  · Live detecta solo cuándo terminaste de hablar (1,5 s de silencio, fijado en el token);
 *  · mientras la docente habla (y medio segundo después, por el eco) el micrófono no manda nada:
 *    si no, por el parlante se oiría a sí misma y se cortaría sola;
 *  · cada 20 s sin mandar nada va un trozo de silencio, para que Google no cierre la conexión;
 *  · cuando dice «Hemos terminado.» y termina de sonar, la sesión avisa con todo lo conversado.
 */

const TASA_MIC = 16000;
const TROZO = 0.02;
const DESPERTAR_MS = 20_000;

const WORKLET = `
class CapturaVivo extends AudioWorkletProcessor {
  constructor() { super(); this.n = Math.round(sampleRate * ${TROZO}); this.buf = new Float32Array(this.n); this.i = 0; }
  process(inputs) {
    const c = inputs[0] && inputs[0][0];
    if (c) for (let k = 0; k < c.length; k++) {
      this.buf[this.i++] = c[k];
      if (this.i === this.n) { this.port.postMessage(this.buf.slice(0)); this.i = 0; }
    }
    return true;
  }
}
registerProcessor('captura-vivo', CapturaVivo);`;

export interface LineaVivo {
  de: "docente" | "estudiante";
  texto: string;
}

export interface DatosVivo {
  url: string;
  setup: unknown;
  arranque: string;
}

export interface AvisosVivo {
  /** Cambió lo conversado (para mostrar subtítulos y la transcripción). */
  alLineas?: (lineas: LineaVivo[]) => void;
  /** La docente empezó o terminó de sonar. */
  alHablar?: (hablando: boolean) => void;
  /** Dijo «Hemos terminado.» y terminó de sonar. */
  alTerminar?: (lineas: LineaVivo[]) => void;
  alError?: (mensaje: string) => void;
}

function remuestrear(x: Float32Array, de: number, a: number): Float32Array {
  if (de === a) return x;
  const r = de / a;
  const n = Math.floor(x.length / r);
  const y = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const p = i * r;
    const k = Math.floor(p);
    const f = p - k;
    y[i] = (x[k] || 0) * (1 - f) + (x[k + 1] || 0) * f;
  }
  return y;
}

function aPCM16(f32: Float32Array): Int16Array {
  const b = new Int16Array(f32.length);
  for (let i = 0; i < f32.length; i++) {
    const v = Math.max(-1, Math.min(1, f32[i]));
    b[i] = v < 0 ? v * 0x8000 : v * 0x7fff;
  }
  return b;
}

function aBase64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function unir(trozos: Float32Array[]): Float32Array {
  const y = new Float32Array(trozos.reduce((a, t) => a + t.length, 0));
  let o = 0;
  for (const t of trozos) {
    y.set(t, o);
    o += t.length;
  }
  return y;
}

const SILENCIO = () =>
  JSON.stringify({
    realtimeInput: { audio: { data: aBase64(new Uint8Array((TASA_MIC / 10) * 2)), mimeType: `audio/pcm;rate=${TASA_MIC}` } },
  });

/** Por qué no se pudo abrir el micrófono, dicho para el estudiante. */
export function errorDeMicrofono(e: unknown): string {
  const n = e instanceof Error || (e && typeof e === "object" && "name" in e) ? String((e as { name: string }).name) : "";
  if (n === "NotAllowedError" || n === "SecurityError") {
    return "Repazo no tiene permiso para usar tu micrófono. Actívalo en el candado de la barra de direcciones.";
  }
  if (n === "NotFoundError" || n === "OverconstrainedError") return "No encuentro un micrófono en este equipo.";
  if (n === "NotReadableError") return "Otra aplicación está usando el micrófono (una llamada, una grabación…).";
  return "No se pudo encender el micrófono.";
}

/* Los dos sonidos se crean DENTRO del clic de «Empezar» (si no, Safari los deja mudos). */
let contextos: { mic: AudioContext; voz: AudioContext } | null = null;

export function prepararAudioVivo(): void {
  if (typeof window === "undefined") return;
  try {
    if (!contextos || contextos.mic.state === "closed" || contextos.voz.state === "closed") {
      contextos = { mic: new AudioContext(), voz: new AudioContext() };
    }
    void contextos.mic.resume().catch(() => {});
    void contextos.voz.resume().catch(() => {});
  } catch {
    contextos = null;
  }
}

export class SesionVivo {
  private avisos: AvisosVivo;
  private ctxMic: AudioContext | null = null;
  private ctxVoz: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private nodo: AudioWorkletNode | null = null;
  private ws: WebSocket | null = null;
  private analizador: AnalyserNode | null = null;
  private muestras: Float32Array<ArrayBuffer> | null = null;
  private salida: GainNode | null = null;
  private fuentes = new Set<AudioBufferSourceNode>();
  private fin = 0;
  private ultimoSonido = 0;
  private resto: Uint8Array | null = null;
  private envio: Float32Array[] = [];
  private ultimoEnvio = 0;
  private despertador: number | null = null;
  private mudo = false;
  private cerrada = false;
  private terminoDicho = false;
  private hablando = false;
  lineas: LineaVivo[] = [];

  constructor(avisos: AvisosVivo) {
    this.avisos = avisos;
  }

  /** Pide el micrófono ANTES de pedir la llamada: si falla, no se gastó nada. */
  async abrirMicrofono(): Promise<void> {
    if (!contextos) prepararAudioVivo();
    if (!contextos) throw new Error("Este navegador no puede reproducir audio.");
    this.ctxMic = contextos.mic;
    this.ctxVoz = contextos.voz;
    const md = typeof navigator !== "undefined" ? navigator.mediaDevices : undefined;
    if (!md?.getUserMedia) {
      const e = new Error("Este navegador no deja usar el micrófono.");
      e.name = "NotFoundError";
      throw e;
    }
    this.stream = await md.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
    await this.ctxMic.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const src = this.ctxMic.createMediaStreamSource(this.stream);
    this.nodo = new AudioWorkletNode(this.ctxMic, "captura-vivo");
    const silencio = this.ctxMic.createGain();
    silencio.gain.value = 0;
    src.connect(this.nodo);
    this.nodo.connect(silencio);
    silencio.connect(this.ctxMic.destination);
    const tasa = this.ctxMic.sampleRate;
    this.nodo.port.onmessage = (e: MessageEvent<Float32Array>) => this.trozo(remuestrear(e.data, tasa, TASA_MIC));

    // La voz de la docente pasa por un analizador: con su volumen se mueve la boca del avatar.
    this.salida = this.ctxVoz.createGain();
    this.analizador = this.ctxVoz.createAnalyser();
    this.analizador.fftSize = 1024;
    this.muestras = new Float32Array(new ArrayBuffer(this.analizador.fftSize * 4));
    this.salida.connect(this.analizador);
    this.analizador.connect(this.ctxVoz.destination);
  }

  /** Abre la llamada con el token del servidor y le da la palabra a la docente. */
  conectar(datos: DatosVivo): Promise<void> {
    return new Promise((ok, mal) => {
      let lista = false;
      const ws = new WebSocket(datos.url);
      this.ws = ws;
      ws.onopen = () => ws.send(JSON.stringify({ setup: datos.setup }));
      ws.onmessage = async (ev) => {
        let m: Record<string, unknown>;
        try {
          const crudo = typeof ev.data === "string" ? ev.data : await (ev.data as Blob).text();
          m = JSON.parse(crudo);
        } catch {
          return;
        }
        if (m.setupComplete && !lista) {
          lista = true;
          ws.send(
            JSON.stringify({ clientContent: { turns: [{ role: "user", parts: [{ text: datos.arranque }] }], turnComplete: true } }),
          );
          this.ultimoEnvio = performance.now();
          this.despertador = window.setInterval(() => this.despertar(), 5_000);
          ok();
          return;
        }
        this.mensaje(m);
      };
      ws.onerror = () => {
        if (!lista) mal(new Error("No se pudo conectar con la docente."));
      };
      ws.onclose = (ev) => {
        if (!lista) {
          mal(new Error("No se pudo conectar con la docente."));
          return;
        }
        if (!this.cerrada && !this.terminoDicho) {
          console.error("[repazo] vivo: la llamada se cerró", ev.code, ev.reason?.slice(0, 120));
          this.avisos.alError?.("Se cortó la llamada en vivo. Puedes terminar y ver tu nota con lo conversado.");
        }
      };
    });
  }

  silenciarMicrofono(si: boolean) {
    this.mudo = si;
    this.envio = [];
  }

  /** Forma de la boca según lo que suena ahora: 0 cerrada, 1 entreabierta, 2 «a», 3 «o», 4 «e», 5 «i». */
  nivelBoca = (): number => {
    if (!this.analizador || !this.muestras || !this.fuentes.size) return 0;
    this.analizador.getFloatTimeDomainData(this.muestras);
    let s = 0;
    for (let i = 0; i < this.muestras.length; i++) s += this.muestras[i] * this.muestras[i];
    const rms = Math.sqrt(s / this.muestras.length);
    if (rms < 0.012) return 0;
    if (rms < 0.035) return 1;
    const vocales = [2, 4, 3, 5, 2, 3];
    return vocales[Math.floor(performance.now() / 110) % vocales.length];
  };

  /** Cuelga y devuelve todo lo conversado. */
  terminar(): LineaVivo[] {
    this.cerrada = true;
    if (this.despertador !== null) window.clearInterval(this.despertador);
    this.despertador = null;
    try {
      this.ws?.close();
    } catch {
      /* ya estaba cerrada */
    }
    this.cortarVoz();
    try {
      this.stream?.getTracks().forEach((t) => t.stop());
    } catch {
      /* noop */
    }
    try {
      this.nodo?.disconnect();
    } catch {
      /* noop */
    }
    this.ponerHablando(false);
    return this.lineas;
  }

  /* ---------- micrófono → Live ---------- */

  private puedeEntrarVoz(): boolean {
    if (this.mudo || this.cerrada) return false;
    // mientras suena la docente (y medio segundo después, por el eco de la sala) no entra nada
    if (this.fuentes.size || performance.now() - this.ultimoSonido < 500) return false;
    return true;
  }

  private trozo(x: Float32Array) {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN || !this.puedeEntrarVoz()) return;
    this.envio.push(x);
    if (this.envio.length < 5) return;
    const pcm = new Uint8Array(aPCM16(unir(this.envio)).buffer);
    this.envio = [];
    ws.send(JSON.stringify({ realtimeInput: { audio: { data: aBase64(pcm), mimeType: `audio/pcm;rate=${TASA_MIC}` } } }));
    this.ultimoEnvio = performance.now();
  }

  private despertar() {
    const ws = this.ws;
    if (!ws || ws.readyState !== WebSocket.OPEN || this.cerrada) return;
    if (performance.now() - this.ultimoEnvio < DESPERTAR_MS) return;
    ws.send(SILENCIO());
    this.ultimoEnvio = performance.now();
  }

  /* ---------- Live → pantalla y parlante ---------- */

  private agregar(de: LineaVivo["de"], texto: string) {
    const ultima = this.lineas.at(-1);
    if (ultima && ultima.de === de) {
      // Gemini a veces manda el trozo siguiente sin espacio tras el punto: «estás?Soy».
      const pegado = /[.,;:!?…]$/.test(ultima.texto) && /^[\p{L}¿¡«"0-9]/u.test(texto);
      ultima.texto = `${ultima.texto}${pegado ? " " : ""}${texto}`.replace(/\s+/g, " ");
    }
    else this.lineas.push({ de, texto: texto.trim() });
    this.avisos.alLineas?.(this.lineas.map((l) => ({ ...l, texto: l.texto.trim() })));
  }

  private mensaje(m: Record<string, unknown>) {
    const sc = m.serverContent as
      | {
          inputTranscription?: { text?: string };
          outputTranscription?: { text?: string };
          modelTurn?: { parts?: { inlineData?: { data?: string; mimeType?: string } }[] };
          interrupted?: boolean;
          turnComplete?: boolean;
        }
      | undefined;
    if (!sc) return;
    if (sc.inputTranscription?.text) this.agregar("estudiante", sc.inputTranscription.text);
    if (sc.outputTranscription?.text) this.agregar("docente", sc.outputTranscription.text);
    for (const p of sc.modelTurn?.parts ?? []) {
      const d = p.inlineData;
      if (d?.data && /audio/.test(d.mimeType || "")) {
        const tasa = Number((/rate=(\d+)/.exec(d.mimeType || "") || [])[1]) || 24000;
        const bin = atob(d.data);
        const u = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
        this.encolar(u, tasa);
      }
    }
    if (sc.interrupted) this.cortarVoz();
    if (sc.turnComplete) this.alTerminarDeSonar(() => this.revisarCierre());
  }

  private revisarCierre() {
    if (this.terminoDicho || this.cerrada) return;
    const dicho = [...this.lineas].reverse().find((l) => l.de === "docente");
    if (dicho && /hemos terminado/i.test(dicho.texto)) {
      this.terminoDicho = true;
      this.avisos.alTerminar?.(this.terminar());
    }
  }

  private encolar(bytes: Uint8Array, tasa: number) {
    const ctx = this.ctxVoz;
    if (!ctx || !this.salida || this.cerrada) return;
    let u = bytes;
    if (this.resto) {
      const j = new Uint8Array(this.resto.length + u.length);
      j.set(this.resto);
      j.set(u, this.resto.length);
      u = j;
      this.resto = null;
    }
    if (u.length % 2) {
      this.resto = u.slice(u.length - 1);
      u = u.slice(0, u.length - 1);
    }
    if (!u.length) return;
    const i16 = new Int16Array(u.buffer.slice(u.byteOffset, u.byteOffset + u.length));
    const f = new Float32Array(i16.length);
    for (let i = 0; i < i16.length; i++) f[i] = i16[i] / 0x8000;
    const b = ctx.createBuffer(1, f.length, tasa);
    b.copyToChannel(f, 0);
    const src = ctx.createBufferSource();
    src.buffer = b;
    src.connect(this.salida);
    const t = Math.max(ctx.currentTime + 0.04, this.fin);
    src.start(t);
    this.fin = t + b.duration;
    this.fuentes.add(src);
    this.ponerHablando(true);
    src.onended = () => {
      this.fuentes.delete(src);
      this.ultimoSonido = performance.now();
      if (!this.fuentes.size) {
        this.ponerHablando(false);
        const esperas = this.esperas;
        this.esperas = [];
        esperas.forEach((f) => f());
      }
    };
  }

  private esperas: (() => void)[] = [];

  /** Corre `f` cuando termine de sonar lo encolado (o ya, si no suena nada). */
  private alTerminarDeSonar(f: () => void) {
    if (!this.fuentes.size) f();
    else this.esperas.push(f);
  }

  private cortarVoz() {
    this.fuentes.forEach((s) => {
      try {
        s.onended = null;
        s.stop();
      } catch {
        /* ya terminó */
      }
    });
    this.fuentes.clear();
    this.esperas = [];
    this.fin = 0;
    this.resto = null;
    this.ultimoSonido = performance.now();
    this.ponerHablando(false);
  }

  private ponerHablando(si: boolean) {
    if (si === this.hablando) return;
    this.hablando = si;
    this.avisos.alHablar?.(si);
  }
}
