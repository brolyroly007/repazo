"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/marca";
import { cx } from "@/components/ui";
import { Pildora } from "./piezas";

const ENLACES = [
  { href: "#como-funciona", texto: "Cómo funciona" },
  { href: "#ciclo", texto: "Los pasos" },
  { href: "#equipo", texto: "El equipo" },
  { href: "#funciones", texto: "Funciones" },
  { href: "#preguntas", texto: "Preguntas" },
];

/**
 * Barra de arriba. En lo alto de la página va suelta, sin fondo; apenas se baja se vuelve
 * una píldora blanca con borde y sombra, centrada y un poco más angosta.
 */
export function Navegacion() {
  const [abajo, setAbajo] = useState(false);

  useEffect(() => {
    const mirar = () => setAbajo(window.scrollY > 12);
    mirar();
    window.addEventListener("scroll", mirar, { passive: true });
    return () => window.removeEventListener("scroll", mirar);
  }, []);

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-2 sm:px-5">
      <nav
        aria-label="Principal"
        className={cx(
          "mx-auto flex h-14 items-center gap-6 rounded-full pr-2 pl-4 transition-[max-width,background-color,box-shadow,border-color] duration-500 ease-larga sm:pl-5",
          "border",
          abajo
            ? "max-w-[1200px] border-[rgb(30_26_22/0.08)] bg-white/90 shadow-[0_1px_2px_rgb(30_26_22/0.05),0_8px_24px_-12px_rgb(30_26_22/0.18)] backdrop-blur-md"
            : "max-w-[1280px] border-transparent bg-transparent",
        )}
      >
        <Link href="/" aria-label="Repazo, inicio" className="shrink-0">
          <Logo tamano={26} />
        </Link>
        <ul className="hidden items-center gap-6 lg:flex">
          {ENLACES.map((e) => (
            <li key={e.href}>
              <a href={e.href} className="text-[14px] text-tinta-2 transition-colors hover:text-tinta">
                {e.texto}
              </a>
            </li>
          ))}
        </ul>
        <div className="ml-auto flex items-center gap-2">
          <Pildora href="/app#tus-clases" tono="borde" className="hidden h-9 sm:inline-flex">
            Mis clases
          </Pildora>
          <Pildora href="/app" tono="petroleo" className="h-9">
            Empezar
          </Pildora>
        </div>
      </nav>
    </header>
  );
}
