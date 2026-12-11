/*
 * Freno sencillo contra abusos: cuántas llamadas a los agentes acepta cada IP por hora.
 * Vive en la memoria de cada instancia del servidor; el tope real de gasto se pone
 * en la consola de Anthropic (límite mensual de la llave).
 */

const VENTANA_MS = 60 * 60 * 1000;
const MAXIMO = Number(process.env.REPAZO_LLAMADAS_POR_HORA || 60);

const registro = new Map<string, number[]>();

function ipDe(request: Request): string {
  const reenviada = request.headers.get("x-forwarded-for");
  if (reenviada) return reenviada.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

export function revisarLimite(request: Request): string | null {
  const ahora = Date.now();
  const ip = ipDe(request);
  const recientes = (registro.get(ip) ?? []).filter((t) => ahora - t < VENTANA_MS);
  if (recientes.length >= MAXIMO) {
    registro.set(ip, recientes);
    return "Llegaste al límite de uso por hora. Vuelve a intentarlo más tarde.";
  }
  recientes.push(ahora);
  registro.set(ip, recientes);
  if (registro.size > 5000) registro.clear();
  return null;
}
