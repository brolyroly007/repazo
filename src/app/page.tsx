import { NuevaClase } from "@/components/inicio/NuevaClase";
import { TusClases } from "@/components/inicio/TusClases";
import { BandaEquipo } from "@/components/inicio/portada/BandaEquipo";
import { Cabecera } from "@/components/inicio/portada/Cabecera";
import { Cierre } from "@/components/inicio/portada/Cierre";
import { Hero } from "@/components/inicio/portada/Hero";
import { Pie } from "@/components/inicio/portada/Pie";
import { Preguntas } from "@/components/inicio/portada/Preguntas";
import { PruebaReal } from "@/components/inicio/portada/PruebaReal";
import { SplitMaterial } from "@/components/inicio/portada/SplitMaterial";
import { SplitPlan } from "@/components/inicio/portada/SplitPlan";
import { SplitSimulacro } from "@/components/inicio/portada/SplitSimulacro";
import { Subrayado } from "@/components/marca";
import { Aparecer } from "@/components/movimiento";

/*
 * Portada «/». Server Component estático: no lee la fecha ni usa azar.
 * Las islas cliente viven dentro de cada pieza (NuevaClase, TusClases, VideoUnaVez,
 * EnlaceTusClases, ContinuarClase, GaleriaPasos, Aparecer).
 * Orden: cabecera → hero → #nueva → #tus-clases → banda del equipo → 3 splits →
 * prueba real → preguntas → cierre → pie.
 */
export default function Inicio() {
  return (
    <div className="flex min-h-full flex-col">
      <Cabecera />

      <main className="flex-1">
        <Hero />

        {/* 2 · Empieza con tu clase (el contenido es de NuevaClase) */}
        <Aparecer
          as="section"
          id="nueva"
          aria-label="Empieza con tu clase"
          className="px-3 py-16 sm:px-6 md:py-24 xl:px-8"
        >
          <h2 className="titulo text-center text-seccion">
            Empieza con tu{" "}
            <Subrayado color="#EF6F57" forma={2}>
              clase
            </Subrayado>
          </h2>
          <p className="mx-auto mt-4 max-w-[640px] px-2 text-center text-bajada text-balance text-tinta-2">
            Graba la clase mientras la ves, sube la grabación o{"\u00a0"}los{"\u00a0"}archivos que{"\u00a0"}te{"\u00a0"}dejaron, y dinos cuándo
            es el examen.
          </p>
          <div className="mt-10">
            <NuevaClase />
          </div>
        </Aparecer>

        {/* 3 · Tus clases: pinta su propia sección y no aparece si no hay clases */}
        <TusClases />

        {/* 4 · Banda del equipo, a todo el ancho */}
        <BandaEquipo />

        {/* 5–9 · Splits, prueba real y preguntas */}
        <SplitMaterial />
        <SplitSimulacro />
        <SplitPlan />
        <PruebaReal />
        <Preguntas />

        {/* 10 · Cierre */}
        <Cierre />
      </main>

      <Pie />
    </div>
  );
}
