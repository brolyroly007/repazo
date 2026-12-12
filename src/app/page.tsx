import type { Metadata } from "next";
import { BandaSimulacro } from "@/components/landing/BandaSimulacro";
import { Ciclo } from "@/components/landing/Ciclo";
import { Cursos } from "@/components/landing/Cursos";
import { Equipo } from "@/components/landing/Equipo";
import { Escena } from "@/components/landing/Escena";
import { Cierre, Pie, Preguntas } from "@/components/landing/Final";
import { Formatos } from "@/components/landing/Formatos";
import { Funciones } from "@/components/landing/Funciones";
import { Navegacion } from "@/components/landing/Navegacion";
import "@/components/landing/landing.css";

export const metadata: Metadata = {
  title: "Repazo · El repaso de tu clase, listo para el examen",
};

/*
 * Landing «/». Solo muestra lo que ofrece Repazo: no lee ni guarda clases, no sube archivos
 * y no llama a ningún agente. Todo lo que es servicio vive en /app y /clase/[id].
 */
export default function Landing() {
  return (
    <div className="landing flex min-h-full flex-col">
      <Navegacion />
      <main className="flex-1">
        <Escena />
        <Formatos />
        <Ciclo />
        <BandaSimulacro />
        <Equipo />
        <Funciones />
        <Cursos />
        <Preguntas />
        <Cierre />
      </main>
      <Pie />
    </div>
  );
}
