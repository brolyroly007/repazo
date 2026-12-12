import Link from "next/link";
import { Logo } from "@/components/marca";
import { estiloBoton } from "@/components/ui";
import { EnlaceTusClases } from "./EnlaceTusClases";

const ENLACE =
  "inline-flex items-center text-[15px] font-medium text-tinta-2 transition-colors duration-200 hover:text-tinta";

/** Cabecera de la app (/app): nueva clase, tus clases y un enlace a la landing. */
export function Cabecera() {
  return (
    <header className="cabecera-vidrio sticky top-0 z-40">
      <div className="mx-auto flex h-14 max-w-[calc(var(--container-portada)+4rem)] items-center gap-8 px-5 md:h-16 md:px-6 xl:px-8">
        <Link href="/app" aria-label="Repazo, tus clases" className="shrink-0">
          <Logo />
        </Link>
        <nav aria-label="Secciones" className="hidden items-center gap-7 md:flex">
          <a href="#nueva" className={ENLACE}>
            Nueva clase
          </a>
          <EnlaceTusClases className={ENLACE} />
        </nav>
        <Link href="/" className={`${estiloBoton("fantasma", "sm")} ml-auto`}>
          Qué es Repazo
        </Link>
      </div>
    </header>
  );
}
