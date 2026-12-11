import type { Metadata } from "next";
import { Suspense } from "react";
import { Espacio } from "@/components/espacio/Espacio";

export const metadata: Metadata = {
  title: "Tu clase · Repazo",
};

async function ConId({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <Espacio id={id} />;
}

export default function PaginaClase({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="flex min-h-full flex-col">
      <Suspense fallback={<div className="min-h-screen" />}>
        <ConId params={params} />
      </Suspense>
    </div>
  );
}
