import { aInstante } from "../fechas";
import { ErrorAgente } from "./claude";

/*
 * Google Calendar con el permiso que el estudiante dio en su navegador (dura una hora).
 * Solo se usa durante esta petición; no se guarda.
 */

const API = "https://www.googleapis.com/calendar/v3";

export interface Ocupado {
  inicio: string; // RFC 3339
  fin: string;
}

async function llamar(token: string, ruta: string, cuerpo: unknown, signal?: AbortSignal) {
  const r = await fetch(`${API}${ruta}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cuerpo),
    signal,
  });
  if (r.status === 401 || r.status === 403) {
    throw new ErrorAgente("El permiso de Google Calendar venció. Vuelve a conectarlo.");
  }
  if (!r.ok) {
    console.error("[repazo] Google Calendar respondió", r.status, (await r.text()).slice(0, 400));
    throw new ErrorAgente("Google Calendar no respondió bien. Vuelve a intentarlo.");
  }
  return r.json();
}

/** Horas ocupadas del calendario principal entre dos fechas locales "AAAA-MM-DDTHH:mm". */
export async function horasOcupadas(
  token: string,
  desde: string,
  hasta: string,
  zona: string,
  signal?: AbortSignal,
): Promise<Ocupado[]> {
  const datos = await llamar(
    token,
    "/freeBusy",
    {
      timeMin: aInstante(desde, zona),
      timeMax: aInstante(hasta, zona),
      timeZone: zona,
      items: [{ id: "primary" }],
    },
    signal,
  );
  const ocupado: { start: string; end: string }[] = datos?.calendars?.primary?.busy ?? [];
  return ocupado.map((b) => ({ inicio: b.start, fin: b.end }));
}

/** Crea un evento con recordatorio y devuelve su enlace en Google Calendar. */
export async function crearEvento(
  token: string,
  ev: { titulo: string; descripcion: string; inicio: string; fin: string; zona: string; color: string },
  signal?: AbortSignal,
): Promise<{ id: string; enlace: string }> {
  const datos = await llamar(
    token,
    "/calendars/primary/events",
    {
      summary: ev.titulo,
      description: ev.descripcion,
      start: { dateTime: `${ev.inicio}:00`, timeZone: ev.zona },
      end: { dateTime: `${ev.fin}:00`, timeZone: ev.zona },
      colorId: ev.color,
      reminders: { useDefault: false, overrides: [{ method: "popup", minutes: 15 }] },
      source: { title: "Repazo", url: "https://repazo.vercel.app" },
    },
    signal,
  );
  return { id: String(datos.id ?? ""), enlace: String(datos.htmlLink ?? "") };
}
