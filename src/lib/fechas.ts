/*
 * Fechas en la zona del estudiante. Las horas de la agenda se guardan como
 * "AAAA-MM-DDTHH:mm" (hora de pared en su zona), igual que las entiende Google Calendar.
 */

export const ZONA_POR_DEFECTO = "America/Lima";

function partes(fecha: Date, zona: string) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: zona,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const p = Object.fromEntries(f.formatToParts(fecha).map((x) => [x.type, x.value]));
  const hora = p.hour === "24" ? "00" : p.hour;
  return { fecha: `${p.year}-${p.month}-${p.day}`, hora: `${hora}:${p.minute}` };
}

/** "AAAA-MM-DD" de hoy en la zona dada. */
export function hoyEn(zona: string, ahora = new Date()): string {
  return partes(ahora, zona).fecha;
}

/** "AAAA-MM-DDTHH:mm" de este momento en la zona dada. */
export function ahoraEn(zona: string, ahora = new Date()): string {
  const p = partes(ahora, zona);
  return `${p.fecha}T${p.hora}`;
}

/** Días completos entre dos fechas "AAAA-MM-DD". */
export function diasEntre(desde: string, hasta: string): number {
  const a = Date.UTC(+desde.slice(0, 4), +desde.slice(5, 7) - 1, +desde.slice(8, 10));
  const b = Date.UTC(+hasta.slice(0, 4), +hasta.slice(5, 7) - 1, +hasta.slice(8, 10));
  return Math.round((b - a) / 86_400_000);
}

export function sumarDias(fecha: string, dias: number): string {
  const d = new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10)));
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Desfase de la zona en un momento dado, como "-05:00". */
export function desfase(zona: string, momento: Date): string {
  const nombre = new Intl.DateTimeFormat("en-US", { timeZone: zona, timeZoneName: "longOffset" })
    .formatToParts(momento)
    .find((x) => x.type === "timeZoneName")?.value;
  const m = nombre?.match(/GMT([+-]\d{2}):?(\d{2})?/);
  if (!m) return "+00:00";
  return `${m[1]}:${m[2] ?? "00"}`;
}

/** Convierte "AAAA-MM-DDTHH:mm" (hora de pared en la zona) a un instante RFC 3339. */
export function aInstante(local: string, zona: string): string {
  const aproximado = new Date(`${local}:00Z`);
  return `${local}:00${desfase(zona, aproximado)}`;
}

export function sumarMinutos(local: string, minutos: number): string {
  const d = new Date(`${local}:00Z`);
  d.setUTCMinutes(d.getUTCMinutes() + minutos);
  return d.toISOString().slice(0, 16);
}

const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

function diaSemana(fecha: string): number {
  return new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10))).getUTCDay();
}

/** "jueves 17 de diciembre" */
export function fechaLegible(fecha: string): string {
  if (!/^\d{4}-\d{2}-\d{2}/.test(fecha)) return fecha;
  return `${DIAS[diaSemana(fecha)]} ${+fecha.slice(8, 10)} de ${MESES[+fecha.slice(5, 7) - 1]}`;
}

/** "7:00 p. m." */
export function horaLegible(local: string): string {
  const h = +local.slice(11, 13);
  const m = local.slice(14, 16);
  const sufijo = h < 12 ? "a. m." : "p. m.";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${sufijo}`;
}

/** "jue 17 dic · 7:00 p. m." */
export function fechaHoraCorta(local: string): string {
  const f = local.slice(0, 10);
  return `${DIAS_CORTOS[diaSemana(f)]} ${+f.slice(8, 10)} ${MESES[+f.slice(5, 7) - 1].slice(0, 3)} · ${horaLegible(local)}`;
}

/** "jueves 17 de diciembre, 7:00 p. m." */
export function fechaHoraLegible(local: string): string {
  return `${fechaLegible(local.slice(0, 10))}, ${horaLegible(local)}`;
}

export function duracionLegible(segundos: number): string {
  const min = Math.round(segundos / 60);
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60);
  const r = min % 60;
  return r ? `${h} h ${r} min` : `${h} h`;
}
