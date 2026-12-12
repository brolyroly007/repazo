import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Espacio, EspacioCargando } from "@/components/espacio/Espacio";
import { Logo } from "@/components/marca";
import { Icono, estiloBoton } from "@/components/ui";

export const metadata: Metadata = {
  title: "Tu clase · Repazo",
};

async function ConId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Espacio id={id} />;
}

/** Barra de vidrio: el logo y «Tus clases» llevan a la app (/app), no a la landing. Va en el armazón estático. */
function Barra() {
  return (
    <header className="cabecera-vidrio sticky top-0 z-40 h-14 md:h-16">
      <div className="mx-auto flex h-full w-full max-w-espacio items-center justify-between px-5 sm:px-8 xl:px-10">
        <Link href="/app" aria-label="Repazo, tus clases">
          <Logo />
        </Link>
        <Link href="/app#tus-clases" className={estiloBoton("fantasma", "sm")}>
          <Icono nombre="atras" tamano={16} /> Tus clases
        </Link>
      </div>
    </header>
  );
}

export default function PaginaClase({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <Barra />
      <Suspense fallback={<EspacioCargando />}>
        <ConId params={params} />
      </Suspense>
    </div>
  );
}
