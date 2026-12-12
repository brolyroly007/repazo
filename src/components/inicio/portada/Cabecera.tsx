import Link from "next/link";
import { Logo } from "@/components/marca";
import { estiloBoton } from "@/components/ui";
import { EnlaceTusClases } from "./EnlaceTusClases";

const ENLACE =
  "inline-flex items-center text-[15px] font-medium text-tinta-2 transition-colors duration-200 hover:text-tinta";

/**
 * Cabecera fija de vidrio: transparente arriba, vidrio al bajar. Sin línea inferior.
 * El logo va en el borde del marco del hero en todos los anchos: mismo margen lateral que la
 * sección del hero (24 · 32) y, en pantallas anchas, el ancho del marco (1600) MÁS ese margen;
 * si no, desde 1664 px el logo quedaba 32 px adentro del marco.
 */
export function Cabecera() {
  return (
    <header className="cabecera-vidrio sticky top-0 z-40">
      <div className="mx-auto flex h-14 max-w-[calc(var(--container-portada)+4rem)] items-center gap-8 px-5 md:h-16 md:px-6 xl:px-8">
        <Link href="/" aria-label="Repazo, inicio" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Secciones" className="hidden items-center gap-7 md:flex">
          <a href="#como-funciona" className={ENLACE}>
            Cómo funciona
          </a>
          <a href="#prueba" className={ENLACE}>
            La prueba
          </a>
          <EnlaceTusClases className={ENLACE} />
        </nav>
        <a href="#nueva" className={`${estiloBoton("principal", "sm")} ml-auto`}>
          Empezar
        </a>
      </div>
    </header>
  );
}
