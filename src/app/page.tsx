import type { Metadata } from "next";
import { Inter, Roboto_Serif } from "next/font/google";
import { BandaSimulacro } from "@/components/landing/BandaSimulacro";
import { Ciclo } from "@/components/landing/Ciclo";
import { Cursos } from "@/components/landing/Cursos";
import { Equipo } from "@/components/landing/Equipo";
import { Cierre, Pie, Preguntas } from "@/components/landing/Final";
import { Formatos } from "@/components/landing/Formatos";
import { Funciones } from "@/components/landing/Funciones";
import { Navegacion } from "@/components/landing/Navegacion";
import { Escena } from "@/components/landing/Escena";
import { Portada } from "@/components/landing/Portada";
import "@/components/landing/landing.css";

// Letras SOLO de la landing (se cargan aquí y no en la app): una serifa ancha para los títulos
// y una sans de lectura para todo lo demás. Así toda la landing habla con dos voces, no cuatro.
const titular = Roboto_Serif({
  variable: "--fuente-titular",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
  style: ["normal"],
  display: "swap",
});
const cuerpo = Inter({ variable: "--fuente-cuerpo", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Repazo · El repaso de tu clase, listo para el examen",
};

/*
 * Landing «/». Solo muestra lo que ofrece Repazo: no lee ni guarda clases, no sube archivos
 * y no llama a ningún agente. Todo lo que es servicio vive en /app y /clase/[id].
 */
export default function Landing() {
  return (
    <div className={`${titular.variable} ${cuerpo.variable} landing flex min-h-full flex-col`}>
      <Navegacion />
      <main className="flex-1">
        <div className="relative isolate">
          <div aria-hidden className="portada-fondo pointer-events-none absolute inset-0 -z-10" />
          <Escena />
        </div>
        <Portada conHero={false} />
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
