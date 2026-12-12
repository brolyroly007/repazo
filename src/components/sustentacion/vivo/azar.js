// Números al azar repetibles: con la misma semilla sale la misma actuación (sirve para las pruebas). Los usan la
// movimientos del Examinador (vida.js).
export function azarDe(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
