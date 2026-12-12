import type { Metadata } from "next";
import { NuevaClase } from "@/components/inicio/NuevaClase";
import { TusClases } from "@/components/inicio/TusClases";
import { Cabecera } from "@/components/inicio/portada/Cabecera";
import { Pie } from "@/components/inicio/portada/Pie";
import { Subrayado } from "@/components/marca";

export const metadata: Metadata = {
  title: "Tus clases · Repazo",
};

/*
 * La app «/app»: empezar una clase nueva y ver las que ya tienes. Aquí viven los servicios
 * (subir, grabar, agentes); la landing «/» solo los muestra.
 */
export default function App() {
  return (
    <div className="flex min-h-full flex-col">
      <Cabecera />
      <main className="flex-1">
        <section id="nueva" aria-label="Empieza con tu clase" className="scroll-mt-20 px-3 pt-10 pb-16 sm:px-6 md:pt-14 md:pb-24 xl:px-8">
          <h1 className="titulo text-center text-seccion">
            Empieza con tu{" "}
            <Subrayado color="#EF6F57" forma={2}>
              clase
            </Subrayado>
          </h1>
          <p className="mx-auto mt-4 max-w-[640px] px-2 text-center text-bajada text-balance text-tinta-2">
            Graba la clase mientras la ves, sube la grabación o{" "}los{" "}archivos que{" "}te{" "}dejaron, y dinos cuándo
            es el examen.
          </p>
          <div className="mt-10">
            <NuevaClase />
          </div>
        </section>

        {/* Pinta su propia sección y no aparece si no hay clases */}
        <TusClases />
      </main>
      <Pie />
    </div>
  );
}
