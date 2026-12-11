"use client";

/*
 * Graba el audio de una clase desde el navegador:
 *  - "virtual": la pestaña o pantalla de Zoom/Meet/Teams con su audio (y, si se quiere, tu micrófono);
 *  - "presencial": el micrófono de la laptop o del celular.
 * Solo se guarda el audio (liviano): una hora pesa unos 20 MB.
 */

export type ModoGrabacion = "virtual" | "presencial";

export interface Grabacion {
  detener: () => Promise<File>;
  cancelar: () => void;
  nivel: () => number; // 0..1, para el medidor
  alTerminarCompartir: (f: () => void) => void;
}

function tipoSoportado(): string {
  const opciones = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return opciones.find((t) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(t)) ?? "";
}

export async function empezarGrabacion(modo: ModoGrabacion, conMicrofono: boolean): Promise<Grabacion> {
  if (typeof MediaRecorder === "undefined") {
    throw new Error("Tu navegador no puede grabar. Usa Chrome o Edge en una computadora.");
  }
  const flujos: MediaStream[] = [];
  const contexto = new AudioContext();
  const destino = contexto.createMediaStreamDestination();
  const medidor = contexto.createAnalyser();
  medidor.fftSize = 512;
  let alTerminar: (() => void) | null = null;

  const conectar = (s: MediaStream) => {
    const fuente = contexto.createMediaStreamSource(s);
    fuente.connect(destino);
    fuente.connect(medidor);
  };

  try {
    if (modo === "virtual") {
      if (!navigator.mediaDevices?.getDisplayMedia) {
        throw new Error("Tu navegador no permite grabar la pantalla. Usa Chrome o Edge en una computadora.");
      }
      const pantalla = await navigator.mediaDevices.getDisplayMedia({
        video: { frameRate: 1, width: 640 },
        audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
        // Opciones de Chrome: ofrecer compartir el audio del sistema y de la pestaña.
        ...({ systemAudio: "include", selfBrowserSurface: "exclude", surfaceSwitching: "include" } as object),
      } as DisplayMediaStreamOptions);
      flujos.push(pantalla);
      if (!pantalla.getAudioTracks().length) {
        throw new Error(
          "No se compartió el audio. Vuelve a intentarlo y activa «Compartir audio de la pestaña» (o del sistema).",
        );
      }
      conectar(new MediaStream(pantalla.getAudioTracks()));
      pantalla.getVideoTracks()[0]?.addEventListener("ended", () => alTerminar?.());
      pantalla.getAudioTracks()[0]?.addEventListener("ended", () => alTerminar?.());
    }
    if (modo === "presencial" || conMicrofono) {
      const micro = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
      flujos.push(micro);
      conectar(micro);
    }
  } catch (err) {
    flujos.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    void contexto.close();
    if (err instanceof DOMException && err.name === "NotAllowedError") {
      throw new Error("No diste permiso para grabar. Vuelve a intentarlo y acepta el permiso.");
    }
    throw err;
  }

  const tipo = tipoSoportado();
  const grabadora = new MediaRecorder(destino.stream, {
    ...(tipo ? { mimeType: tipo } : {}),
    audioBitsPerSecond: 48_000,
  });
  const trozos: Blob[] = [];
  grabadora.ondataavailable = (e) => e.data.size && trozos.push(e.data);
  grabadora.start(5000);

  const muestras = new Uint8Array(medidor.frequencyBinCount);
  const cerrar = () => {
    flujos.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    void contexto.close();
  };

  return {
    nivel: () => {
      medidor.getByteTimeDomainData(muestras);
      let max = 0;
      for (const m of muestras) max = Math.max(max, Math.abs(m - 128));
      return Math.min(max / 64, 1);
    },
    alTerminarCompartir: (f) => {
      alTerminar = f;
    },
    cancelar: () => {
      grabadora.onstop = null;
      if (grabadora.state !== "inactive") grabadora.stop();
      cerrar();
    },
    detener: () =>
      new Promise<File>((resolver) => {
        grabadora.onstop = () => {
          cerrar();
          const mime = grabadora.mimeType || "audio/webm";
          const extension = mime.includes("mp4") ? "m4a" : mime.includes("ogg") ? "ogg" : "webm";
          const fecha = new Date();
          const nombre = `clase-${fecha.toISOString().slice(0, 16).replace(/[:T]/g, "-")}.${extension}`;
          resolver(new File(trozos, nombre, { type: mime.split(";")[0] }));
        };
        if (grabadora.state !== "inactive") grabadora.stop();
        else grabadora.onstop?.(new Event("stop"));
      }),
  };
}
