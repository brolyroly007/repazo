/*
 * La boca del avatar sigue el texto que lee la voz del navegador: cada aviso de palabra
 * (`boundary`) dice en qué letra va, y desde ahí se avanza ~70 ms por letra. Si la voz no
 * manda esos avisos, se avanza desde el principio al mismo ritmo (se parece al habla real).
 * Formas: 0 cerrada, 1 entreabierta, 2 «a», 3 «o», 4 «e», 5 «i» (y las eses), 6 «u».
 */

const MS_POR_LETRA = 70;

export function formaDeLetra(c: string): number {
  const l = c.toLowerCase().normalize("NFD")[0] ?? "";
  if (l === "a") return 2;
  if (l === "o") return 3;
  if (l === "e") return 4;
  if (l === "i" || l === "y" || l === "s" || l === "z" || l === "c" || l === "x") return 5;
  if (l === "u" || l === "w") return 6;
  if (l === "b" || l === "m" || l === "p" || l === "v") return 0;
  if (/[a-zñ]/.test(l)) return 1;
  return 0; // espacios, signos y pausas
}

export interface Boca {
  empezar(texto: string): void;
  limite(indice: number): void;
  terminar(): void;
  forma: () => number;
}

export function crearBoca(): Boca {
  let texto = "";
  let desde = 0;
  let inicio = 0;
  let activa = false;
  return {
    empezar(t) {
      texto = t;
      desde = 0;
      inicio = performance.now();
      activa = true;
    },
    limite(i) {
      desde = i;
      inicio = performance.now();
    },
    terminar() {
      activa = false;
    },
    forma: () => {
      if (!activa) return 0;
      const k = Math.floor((performance.now() - inicio) / MS_POR_LETRA);
      const c = texto[desde + k];
      return c === undefined ? 0 : formaDeLetra(c);
    },
  };
}
