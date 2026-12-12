import { Logo } from "@/components/marca";

/** Pie de la portada: sin fondo ni línea (SPEC §7.12). */
export function Pie() {
  return (
    <footer className="px-5 sm:px-8">
      {/* Desde 1280 sus bordes coinciden con los del bloque de cierre de arriba. */}
      <div className="mx-auto flex max-w-contenido flex-col gap-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <Logo tamano={24} className="shrink-0" />
        <p className="text-[14px] leading-5 text-gris sm:max-w-[460px] lg:max-w-none">
          Tus clases se guardan en este navegador. Los archivos que subes se borran apenas se leen.
        </p>
        <p className="hidden shrink-0 text-[14px] leading-5 whitespace-nowrap text-gris-2 md:block">
          Repazo · Deskathon 2026
        </p>
      </div>
    </footer>
  );
}
