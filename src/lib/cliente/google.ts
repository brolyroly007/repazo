"use client";

/*
 * Conexión opcional con Google Calendar desde el navegador (Google Identity Services).
 * El permiso dura una hora y solo se usa para que el Planificador vea las horas
 * ocupadas y cree los eventos del repaso. No se guarda en ningún servidor.
 */

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "";
const ALCANCES = [
  "https://www.googleapis.com/auth/calendar.events",
  "https://www.googleapis.com/auth/calendar.freebusy",
].join(" ");
const CLAVE = "repazo:google";

interface RespuestaToken {
  access_token?: string;
  expires_in?: number;
  error?: string;
}

interface ClienteToken {
  requestAccessToken: (op?: { prompt?: string }) => void;
}

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (r: RespuestaToken) => void;
            error_callback?: (e: { type: string }) => void;
          }) => ClienteToken;
        };
      };
    };
  }
}

export const googleDisponible = CLIENT_ID.length > 0;

let script: Promise<void> | null = null;

function cargarScript(): Promise<void> {
  if (window.google?.accounts) return Promise.resolve();
  if (!script) {
    script = new Promise((resolver, rechazar) => {
      const s = document.createElement("script");
      s.src = "https://accounts.google.com/gsi/client";
      s.async = true;
      s.onload = () => resolver();
      s.onerror = () => {
        script = null;
        rechazar(new Error("No se pudo cargar Google. Revisa tu conexión."));
      };
      document.head.appendChild(s);
    });
  }
  return script;
}

export function tokenGoogle(): string | undefined {
  try {
    const guardado = sessionStorage.getItem(CLAVE);
    if (!guardado) return undefined;
    const { valor, vence } = JSON.parse(guardado) as { valor: string; vence: number };
    if (Date.now() > vence) {
      sessionStorage.removeItem(CLAVE);
      return undefined;
    }
    return valor;
  } catch {
    return undefined;
  }
}

export function olvidarGoogle() {
  sessionStorage.removeItem(CLAVE);
}

export async function conectarGoogle(): Promise<string> {
  if (!googleDisponible) throw new Error("La conexión con Google Calendar no está configurada.");
  await cargarScript();
  return new Promise((resolver, rechazar) => {
    const cliente = window.google!.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: ALCANCES,
      callback: (r) => {
        if (r.error || !r.access_token) {
          rechazar(new Error("Google no dio el permiso. Vuelve a intentarlo."));
          return;
        }
        const vence = Date.now() + Math.max((r.expires_in ?? 3600) - 120, 60) * 1000;
        sessionStorage.setItem(CLAVE, JSON.stringify({ valor: r.access_token, vence }));
        resolver(r.access_token);
      },
      error_callback: (e) => {
        rechazar(
          new Error(
            e.type === "popup_closed"
              ? "Cerraste la ventana de Google antes de terminar."
              : "No se pudo abrir la ventana de Google. Permite las ventanas emergentes.",
          ),
        );
      },
    });
    cliente.requestAccessToken({ prompt: "" });
  });
}
