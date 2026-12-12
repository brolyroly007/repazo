import type { CSSProperties } from "react";
import { cx } from "@/components/ui";
import { PRUEBA } from "./datos";

/*
 * Semana del plan en miniatura (pestaña «Plan» de la galería del simulacro, §7.7).
 * Del primer día de repaso al día del examen: las 3 sesiones en rosa, la reevaluación en
 * pizarra y el examen en tinta; los días libres quedan con un hueco punteado.
 * Es un recorte del producto: el examen y los títulos de las sesiones son POR CONFIRMAR.
 * Sin hooks ni fechas reales: la semana se arma con los textos de datos.ts.
 * Desde 470 px de ancho (consulta de contenedor) va en 7 columnas; más angosto, un día por fila.
 */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const SEMANA = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

type Bloque =
  | { tipo: "sesion"; titulo: string }
  | { tipo: "reevaluacion" }
  | { tipo: "examen" }
  | { tipo: "libre" };

interface Dia {
  nombre: string;
  numero: number;
  bloque: Bloque;
}

/** «vie 11» → { nombre: "vie", numero: 11 }. */
function leerDia(texto: string): { nombre: string; numero: number } {
  const [nombre = "", numero = "0"] = texto.split(" ");
  return { nombre, numero: Number(numero) };
}

function armarSemana(): Dia[] {
  const sesiones = PRUEBA.confirmado.sesiones.map((s, i) => ({
    ...leerDia(s.dia),
    titulo: PRUEBA.porConfirmar.sesiones[i] ?? "",
  }));
  const reev = leerDia(PRUEBA.confirmado.reevaluacion.dia);
  const examen = leerDia(PRUEBA.porConfirmar.examen.dia);
  const inicio = sesiones[0] ?? reev;
  const desde = SEMANA.indexOf(inicio.nombre);
  const largo = Math.max(1, Math.min(10, examen.numero - inicio.numero + 1));
  return Array.from({ length: largo }, (_, i) => {
    const numero = inicio.numero + i;
    const nombre = desde >= 0 ? SEMANA[(desde + i) % 7] : "";
    const sesion = sesiones.find((s) => s.numero === numero);
    const bloque: Bloque = sesion
      ? { tipo: "sesion", titulo: sesion.titulo }
      : numero === reev.numero
        ? { tipo: "reevaluacion" }
        : numero === examen.numero
          ? { tipo: "examen" }
          : { tipo: "libre" };
    return { nombre, numero, bloque };
  });
}

function ContenidoBloque({ bloque }: { bloque: Bloque }) {
  const { hora, minutosSesion } = PRUEBA.confirmado;
  switch (bloque.tipo) {
    case "sesion":
      return (
        <>
          {/* En fila: «7:00 p. m. · 30 min»; en columnas, hora y duración en dos líneas. */}
          <span className="block text-[0.72em] leading-tight font-bold text-rosa-oscuro">
            <span className="whitespace-nowrap">{hora}</span>
            <span className="@min-[470px]:hidden"> · </span>
            <span className="whitespace-nowrap @min-[470px]:block">{minutosSesion} min</span>
          </span>
          <span className="mt-[0.2em] block text-[0.78em] leading-[1.25] font-semibold text-tinta">
            {bloque.titulo}
          </span>
        </>
      );
    case "reevaluacion":
      // Guion suave: en una columna angosta se parte «Reeva-luación»; en fila no se nota.
      return (
        <span className="block text-[0.78em] leading-[1.25] font-bold text-pizarra-oscuro">{"Reeva\u00adluación"}</span>
      );
    case "examen":
      return <span className="block text-[0.78em] leading-[1.25] font-bold text-hoja">Examen</span>;
    default:
      return null;
  }
}

/** Peso de cada columna en la vista de 7 días: los días con sesión llevan más texto que los libres. */
const PESO: Record<Bloque["tipo"], number> = { sesion: 1.5, reevaluacion: 1.15, examen: 1, libre: 0.65 };

const FONDO: Record<Bloque["tipo"], string> = {
  sesion: "bg-rosa-suave border-l-[3px] border-rosa",
  reevaluacion: "bg-pizarra-suave border-l-[3px] border-pizarra",
  examen: "bg-tinta shadow-suave",
  libre: "border border-dashed border-[rgb(30_26_22/0.16)]",
};

export function SemanaMini({ className }: { className?: string }) {
  const dias = armarSemana();
  const columnas: ConVariables = {
    "--columnas": dias.map((d) => `minmax(0,${PESO[d.bloque.tipo]}fr)`).join(" "),
  };
  let orden = 0;
  return (
    <div className={cx("@container", className)}>
      <ol
        className="grid grid-cols-1 gap-[0.4em] @min-[470px]:grid-cols-(--columnas) @min-[470px]:gap-[0.45em]"
        style={columnas}
      >
        {dias.map((d) => {
          const lleno = d.bloque.tipo !== "libre";
          const estilo: ConVariables | undefined = lleno ? { "--retraso": `${120 * orden++}ms` } : undefined;
          return (
            <li
              key={d.numero}
              className="grid grid-cols-[3.6em_minmax(0,1fr)] items-center gap-[0.6em] @min-[470px]:flex @min-[470px]:flex-col @min-[470px]:items-stretch @min-[470px]:gap-[0.45em]"
            >
              <span className="flex items-baseline gap-[0.3em] @min-[470px]:flex-col @min-[470px]:items-center @min-[470px]:gap-0">
                <span className="text-[0.72em] font-semibold text-gris uppercase">{d.nombre}</span>
                <span
                  className={cx(
                    "cifra text-[1.1em] @min-[470px]:text-[1.3em]",
                    d.bloque.tipo === "examen" ? "text-tinta" : "text-tinta-2",
                  )}
                >
                  {d.numero}
                </span>
              </span>
              <span
                className={cx(
                  // En fila (celular) el texto va centrado en el alto; en columnas, arriba.
                  "flex min-h-[2.4em] flex-col justify-center rounded-[0.55em] px-[0.55em] py-[0.45em] @min-[470px]:block @min-[470px]:min-h-[7.2em] @min-[470px]:flex-1",
                  FONDO[d.bloque.tipo],
                  lleno && "animate-pop",
                )}
                style={estilo}
              >
                <ContenidoBloque bloque={d.bloque} />
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
