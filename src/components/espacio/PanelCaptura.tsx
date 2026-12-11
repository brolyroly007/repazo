"use client";

import Link from "next/link";
import { archivoDisponible, reintentar } from "@/lib/cliente/conductor";
import { duracionLegible } from "@/lib/fechas";
import type { Clase, Fuente, Paso } from "@/lib/tipos";
import { Avatar } from "../agentes";
import { Aviso, Barra, Boton, Escribiendo, Icono, estiloBoton } from "../ui";

const TIPOS: Record<Fuente["tipo"], { texto: string; color: string }> = {
  audio: { texto: "Grabación", color: "#8C7AE6" },
  video: { texto: "Video", color: "#8C7AE6" },
  pdf: { texto: "PDF", color: "#EF6F57" },
  imagen: { texto: "Foto", color: "#4FA67A" },
  pptx: { texto: "PowerPoint", color: "#E5A436" },
  docx: { texto: "Word", color: "#3D8FD1" },
  texto: { texto: "Texto", color: "#17635D" },
};

function estadoFuente(f: Fuente): string {
  const escucha = f.tipo === "audio" || f.tipo === "video";
  switch (f.estado) {
    case "pendiente":
      return "En cola";
    case "subiendo":
      return `Subiendo… ${Math.round((f.avance ?? 0) * 100)} %`;
    case "procesando":
      return escucha ? "El Transcriptor la está escuchando" : "El Lector lo está leyendo";
    case "listo":
      return escucha && f.duracionSeg ? `Listo · ${duracionLegible(f.duracionSeg)} de clase` : "Listo";
    case "error":
      return f.error ?? "No se pudo leer";
  }
}

export function PanelCaptura({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const estado = clase.pasos.captura;
  const palabras = clase.texto ? clase.texto.trim().split(/\s+/).length : 0;
  const faltanArchivos = clase.fuentes.some((f) => f.estado === "error" && f.tipo !== "texto" && !archivoDisponible(f.id));

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-hoja p-6 shadow-media ring-1 ring-linea sm:p-8">
        <div className="flex items-center gap-3">
          <div className="flex -space-x-2">
            <Avatar id="transcriptor" tamano={44} className="ring-2 ring-hoja" />
            <Avatar id="lector" tamano={44} className="ring-2 ring-hoja" />
          </div>
          <div>
            <h3 className="titulo text-xl font-bold">
              {estado === "listo" ? "Tu clase ya está en texto" : "Escuchando y leyendo tu clase"}
            </h3>
            <p className="text-sm text-gris">
              {estado === "listo"
                ? `${palabras.toLocaleString("es-PE")} palabras listas para el equipo`
                : "El Transcriptor escucha las grabaciones y el Lector lee tus archivos, al mismo tiempo."}
            </p>
          </div>
        </div>

        <ul className="mt-6 space-y-3">
          {clase.fuentes.map((f) => {
            const t = TIPOS[f.tipo];
            return (
              <li key={f.id} className="rounded-2xl bg-papel/60 p-4 ring-1 ring-linea">
                <div className="flex items-center gap-3">
                  <span className="rounded-lg px-2 py-1 text-[11px] font-bold uppercase tracking-wide text-hoja" style={{ background: t.color }}>
                    {t.texto}
                  </span>
                  <span className="min-w-0 flex-1 truncate font-medium">{f.nombre}</span>
                  {f.estado === "listo" && (
                    <span className="grid h-7 w-7 place-items-center rounded-full bg-salvia text-hoja">
                      <Icono nombre="check" tamano={15} />
                    </span>
                  )}
                  {f.estado === "procesando" && <Escribiendo className="text-gris" />}
                </div>
                <p className={f.estado === "error" ? "mt-2 text-sm text-[#a3361f]" : "mt-2 text-sm text-gris"}>{estadoFuente(f)}</p>
                {f.estado === "subiendo" && <Barra valor={f.avance ?? 0} color={t.color} alto={6} className="mt-2" />}
              </li>
            );
          })}
        </ul>

        {estado === "error" && (
          <div className="mt-6 space-y-3">
            <Aviso tipo="error">{clase.errores.captura ?? "No se pudo leer tu clase."}</Aviso>
            <div className="flex flex-wrap gap-3">
              {!faltanArchivos && (
                <Boton onClick={() => void reintentar(clase.id, "captura")}>
                  <Icono nombre="reintentar" /> Reintentar
                </Boton>
              )}
              <Link href="/#nueva" className={estiloBoton("secundario")}>
                Empezar de nuevo
              </Link>
            </div>
            {faltanArchivos && (
              <p className="text-sm text-gris">
                Los archivos se pierden si recargas la página antes de que terminen de subir. Vuelve a agregarlos.
              </p>
            )}
          </div>
        )}
      </div>

      {estado === "listo" && (
        <>
          <details className="group rounded-3xl bg-hoja shadow-suave ring-1 ring-linea">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-6">
              <span>
                <span className="titulo block text-lg font-bold">Ver el texto de tu clase</span>
                <span className="text-sm text-gris">Con el minuto de cada parte de la grabación</span>
              </span>
              <Icono nombre="abajo" className="transition group-open:rotate-180" />
            </summary>
            <div className="barra-fina max-h-[480px] overflow-y-auto whitespace-pre-line border-t border-linea px-6 py-5 text-[15px] leading-relaxed text-tinta-2">
              {clase.texto}
            </div>
          </details>
          <div className="flex justify-end">
            <Boton tamano="lg" onClick={() => onIr("material")}>
              Ver mi material <Icono nombre="flecha" />
            </Boton>
          </div>
        </>
      )}
    </div>
  );
}
