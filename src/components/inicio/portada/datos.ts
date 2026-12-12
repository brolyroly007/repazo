/*
 * Datos de la prueba real (11-dic, clase de ejemplo de Microeconomía).
 * Es el ÚNICO lugar con cifras de la portada.
 *
 * - `confirmado`: se puede afirmar en cualquier texto.
 * - `porConfirmar`: sale del JSON de ejemplo. Solo puede aparecer DENTRO de recortes
 *   de producto (tarjetas, gráficos), nunca como afirmación en un texto.
 *   Antes de grabar el video, Silver abre su clase real y corrige lo que no coincida.
 */

export const PRUEBA = {
  confirmado: {
    curso: "Microeconomía",
    notaSimulacro: 14,
    notaReevaluacion: 20,
    temasFlojos: 2,
    sesiones: [{ dia: "vie 11" }, { dia: "sáb 12" }, { dia: "dom 13" }],
    hora: "7:00 p. m.",
    minutosSesion: 30,
    reevaluacion: { dia: "mar 15", largo: "martes 15 de diciembre" },
    estadoFinal: "Listo para el examen",
    costo: "~US$ 1",
    transcripcion: [
      "[0:00] Buenas tardes. Hoy vemos el corazón del curso: oferta, demanda y cómo se forma el precio de equilibrio. Les aviso desde ya que esto entra sí o sí en el parcial, sobre todo la diferencia entre moverse sobre la curva y desplazar la curva, que es donde más se equivocan cada ciclo.",
      "[0:32] Empecemos por la demanda. La demanda es la relación entre el precio de un bien y la cantidad que los consumidores están dispuestos y pueden comprar, manteniendo todo lo demás constante. Ese \"todo lo demás constante\", ceteris paribus, es clave. La ley de la demanda dice que cuando el precio sube, la cantidad demandada baja. Por eso la curva de demanda tiene pendiente negativa.",
    ],
  },
  porConfirmar: {
    examen: { dia: "jue 17", largo: "jueves 17 de diciembre" },
    temas: [
      { corto: "T1", nombre: "Ley de la demanda", simulacro: 100 },
      { corto: "T2", nombre: "Movimiento vs. desplazamiento de la curva", simulacro: 100 },
      { corto: "T3", nombre: "Determinantes que desplazan la demanda", simulacro: 0 },
      { corto: "T4", nombre: "Oferta y sus determinantes", simulacro: 100 },
      { corto: "T5", nombre: "Equilibrio, excedente y escasez", simulacro: 100 },
      { corto: "T6", nombre: "Cambios en el equilibrio", simulacro: 92 },
      { corto: "T7", nombre: "Precios máximos y mínimos", simulacro: 0 },
    ],
    sesiones: ["Qué desplaza la demanda", "Precios máximos y mínimos", "Mezcla de los dos temas"],
  },
} as const;

/** Separa «[0:32] Texto…» en { minuto: "0:32", texto: "Texto…" }. */
export function separarMinuto(parrafo: string): { minuto: string | null; texto: string } {
  const m = /^\[(\d+:\d{2})\]\s*/.exec(parrafo);
  return m ? { minuto: m[1], texto: parrafo.slice(m[0].length) } : { minuto: null, texto: parrafo };
}

/** Los temas que salieron en 0 % en el simulacro (recorte de producto: por confirmar). */
export const TEMAS_FLOJOS = PRUEBA.porConfirmar.temas.filter((t) => t.simulacro === 0);
