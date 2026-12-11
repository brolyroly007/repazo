import { AGENTES, Avatar, ORDEN_AGENTES } from "@/components/agentes";
import { CicloHero } from "@/components/inicio/CicloHero";
import { BotonEjemplo, NuevaClase } from "@/components/inicio/NuevaClase";
import { TusClases } from "@/components/inicio/TusClases";
import { Logo, Subrayado } from "@/components/marca";
import { Icono, estiloBoton } from "@/components/ui";

const LLEVAS = [
  { titulo: "Resumen de una página", detalle: "La idea central, los puntos clave y los conceptos." },
  { titulo: "Apuntes por tema", detalle: "Con ejemplos, errores comunes y el minuto de la grabación. En Word." },
  { titulo: "Diapositivas", detalle: "Listas para exponer, con lo que dirías en cada una. En PowerPoint." },
  { titulo: "Simulacro con tiempo", detalle: "Opción múltiple y desarrollo, con nota sobre 20." },
  { titulo: "Plan en tu calendario", detalle: "Sesiones cortas solo de lo que te falta, antes del examen." },
  { titulo: "Reevaluación", detalle: "Preguntas nuevas días después, para medir si de verdad mejoraste." },
];

export default function Inicio() {
  return (
    <div className="flex min-h-full flex-col">
      <header className="sticky top-0 z-30 border-b border-linea bg-papel/80 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <a href="#" aria-label="Repazo, inicio">
            <Logo />
          </a>
          <nav className="flex items-center gap-1 text-sm font-semibold sm:gap-2">
            <a href="#como-funciona" className="hidden rounded-lg px-3 py-2 text-tinta-2 hover:bg-papel-2 sm:block">
              Cómo funciona
            </a>
            <a href="#tus-clases" className="hidden rounded-lg px-3 py-2 text-tinta-2 hover:bg-papel-2 sm:block">
              Tus clases
            </a>
            <a href="#nueva" className={estiloBoton("principal", "sm")}>
              Empezar
            </a>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        {/* Portada */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-16 pt-12 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-10 lg:pb-24 lg:pt-20">
          <div className="animate-aparecer">
            <span className="inline-flex items-center gap-2 rounded-full bg-hoja px-3 py-1.5 text-sm font-semibold text-tinta-2 shadow-suave ring-1 ring-linea">
              <span className="h-2 w-2 rounded-full bg-salvia" /> Para tu próximo examen
            </span>
            <h1 className="titulo mt-6 text-[40px] font-extrabold leading-[1.04] sm:text-[56px] lg:text-[64px]">
              Sube tu clase. Repasa solo lo que{" "}
              <span className="whitespace-nowrap">
                <Subrayado>no entendiste</Subrayado>.
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-tinta-2">
              Un equipo de agentes escucha tu clase, te arma los apuntes, te toma un simulacro con tiempo, encuentra tus temas
              flojos y agenda tu repaso en tu calendario antes del examen. Días después te vuelve a evaluar para ver si mejoraste.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href="#nueva" className={estiloBoton("principal", "lg")}>
                Empezar con mi clase <Icono nombre="flecha" />
              </a>
              <BotonEjemplo />
            </div>
            <p className="mt-5 flex items-center gap-2 text-sm text-gris">
              <Icono nombre="candado" tamano={16} /> Sin crear cuenta. Tus clases se guardan solo en este navegador.
            </p>
          </div>
          <div className="animate-aparecer [animation-delay:120ms]">
            <CicloHero />
          </div>
        </section>

        {/* Nueva clase */}
        <section id="nueva" className="scroll-mt-20 bg-gradient-to-b from-transparent via-papel-2/60 to-transparent">
          <div className="mx-auto max-w-5xl px-5 py-16 sm:px-8">
            <h2 className="titulo text-center text-3xl font-extrabold sm:text-4xl">
              Empieza con tu <Subrayado color="#EF6F57">clase</Subrayado>
            </h2>
            <p className="mx-auto mt-3 max-w-2xl text-center text-tinta-2">
              Graba la clase mientras la ves, sube la grabación o los archivos que te dejaron, y dinos cuándo es el examen.
            </p>
            <div className="mt-10">
              <NuevaClase />
            </div>
          </div>
        </section>

        {/* Tus clases */}
        <section id="tus-clases" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16 sm:px-8">
          <h2 className="titulo text-3xl font-extrabold">Tus clases</h2>
          <p className="mt-2 text-tinta-2">Vuelve a cualquiera para seguir donde te quedaste.</p>
          <div className="mt-8">
            <TusClases />
          </div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="scroll-mt-20 bg-tinta text-hoja">
          <div className="mx-auto max-w-6xl px-5 py-20 sm:px-8">
            <p className="text-sm font-semibold uppercase tracking-wider text-mostaza">Cómo funciona</p>
            <h2 className="titulo mt-2 max-w-3xl text-3xl font-extrabold sm:text-5xl">
              No es un chat. Es un <Subrayado>equipo</Subrayado> que trabaja por ti.
            </h2>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-[#d9d1c5]">
              Cada agente tiene una tarea y sus propias herramientas. El Orquestador lee tu clase, les da un encargo a cada uno y,
              con tus resultados, decide qué repasar y cuándo volver a evaluarte. Puedes ver cada decisión y su porqué.
            </p>

            <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {ORDEN_AGENTES.map((id, i) => {
                const a = AGENTES[id];
                const jefe = id === "orquestador";
                return (
                  <li
                    key={id}
                    className={
                      jefe
                        ? "rounded-3xl p-6 sm:col-span-2 lg:row-span-2 lg:col-span-1"
                        : "rounded-3xl bg-white/[0.06] p-5 ring-1 ring-white/10"
                    }
                    style={jefe ? { background: a.color } : undefined}
                  >
                    <div className="flex items-center gap-3">
                      <Avatar id={id} tamano={jefe ? 64 : 48} />
                      <div>
                        <p className="titulo text-lg font-bold leading-tight">{a.nombre}</p>
                        <p className="text-sm" style={{ color: jefe ? "#cfe7e3" : a.color }}>
                          {a.rol}
                        </p>
                      </div>
                    </div>
                    <p className={jefe ? "mt-5 text-[17px] leading-relaxed text-[#eef7f5]" : "mt-4 text-[15px] leading-relaxed text-[#d9d1c5]"}>
                      {a.hace}
                    </p>
                    <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-1 text-xs font-semibold text-hoja/90">
                      <Icono nombre="chispa" tamano={13} /> {a.herramienta}
                    </p>
                    {jefe && i === 0 && (
                      <p className="mt-6 text-sm leading-relaxed text-[#cfe7e3]">
                        Si el simulacro muestra que algo sigue flojo, vuelve a pedir explicaciones, práctica y una nueva fecha. El ciclo
                        termina cuando lo dominas.
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>

            <h3 className="titulo mt-20 text-2xl font-bold sm:text-3xl">Lo que te llevas de cada clase</h3>
            <ul className="mt-6 grid gap-x-8 gap-y-5 sm:grid-cols-2 lg:grid-cols-3">
              {LLEVAS.map((l) => (
                <li key={l.titulo} className="flex gap-3">
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-mostaza text-tinta">
                    <Icono nombre="check" tamano={15} />
                  </span>
                  <span>
                    <span className="block font-semibold">{l.titulo}</span>
                    <span className="block text-sm leading-relaxed text-[#bdb4a7]">{l.detalle}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <footer className="border-t border-linea">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-5 py-8 text-sm text-gris sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <Logo tamano={24} />
          <p>Tus clases se guardan en este navegador. Los archivos que subes se borran apenas se leen.</p>
        </div>
      </footer>
    </div>
  );
}
