"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { armarRepaso } from "@/lib/cliente/conductor";
import { datosParaDeska, descargarAgenda } from "@/lib/cliente/exportar";
import { conectarGoogle, googleDisponible, tokenGoogle } from "@/lib/cliente/google";
import type { Agenda, Clase } from "@/lib/tipos";
import { Aviso, cx } from "../../ui";

/* Cómo sacar el plan de Repazo (SPEC §9.5): archivo .ics, «Llevar a Deska» (portapapeles) y,
   solo si está configurado, Google Calendar. Ninguna de estas se pulsa en las pruebas. */

const sinSuscripcion = () => () => {};

/* Dibujitos propios de 24×28 (no son íconos de librería). */
function DibujoCalendario({ franja }: { franja: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 28" width={24} height={28} className="shrink-0 drop-shadow-[0_2px_2px_rgb(74_46_20/0.16)]">
      <rect x="1" y="3" width="22" height="24" rx="4" fill="#FFFDF9" stroke="rgb(30 26 22 / .16)" />
      <path d="M1 7a4 4 0 0 1 4-4h14a4 4 0 0 1 4 4v3H1z" fill={franja} />
      <rect x="6" y="1" width="2.4" height="5" rx="1.2" fill="#3A332C" />
      <rect x="15.6" y="1" width="2.4" height="5" rx="1.2" fill="#3A332C" />
      {[0, 1, 2].map((f) =>
        [0, 1, 2, 3].map((c) => (
          <rect
            key={`${f}-${c}`}
            x={4.2 + c * 4.3}
            y={13.4 + f * 4.2}
            width="2.6"
            height="2.6"
            rx=".7"
            fill={f === 1 && c === 2 ? franja : "rgb(30 26 22 / .18)"}
          />
        )),
      )}
    </svg>
  );
}

function DibujoPanel() {
  return (
    <svg aria-hidden viewBox="0 0 24 28" width={24} height={28} className="shrink-0 drop-shadow-[0_2px_2px_rgb(74_46_20/0.2)]">
      <rect x="1" y="2" width="22" height="24" rx="4.5" fill="#1E1A16" />
      <rect x="5" y="6.5" width="9" height="2.4" rx="1.2" fill="#E5A436" />
      <rect x="5" y="11.5" width="14" height="2" rx="1" fill="rgb(233 225 211 / .55)" />
      <rect x="5" y="15.5" width="11" height="2" rx="1" fill="rgb(233 225 211 / .55)" />
      <circle cx="7" cy="21.2" r="1.6" fill="#E0699A" />
      <rect x="10" y="20.2" width="8" height="2" rx="1" fill="rgb(233 225 211 / .55)" />
    </svg>
  );
}

const FICHA = cx(
  "flex min-h-16 w-full min-w-0 items-center gap-3 rounded-tarjeta bg-hoja px-4 py-2.5 text-left shadow-flotante",
  "transition-[translate,box-shadow] duration-300 ease-rebote hover:-translate-y-1 hover:shadow-elevada",
  "motion-reduce:hover:translate-y-0 disabled:pointer-events-none",
);

function Ficha({
  dibujo,
  titulo,
  detalle,
  detalleClase,
  onClick,
  disabled,
}: {
  dibujo: ReactNode;
  titulo: string;
  detalle: ReactNode;
  detalleClase?: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button type="button" className={FICHA} onClick={onClick} disabled={disabled}>
      {dibujo}
      <span className="min-w-0">
        <span className="block text-balance text-[15px] font-semibold leading-5 text-tinta">{titulo}</span>
        <span aria-live="polite" className={cx("block text-balance text-meta", detalleClase ?? "text-gris")}>
          {detalle}
        </span>
      </span>
    </button>
  );
}

export function Salidas({ clase, agenda }: { clase: Clase; agenda: Agenda }) {
  const [copiado, setCopiado] = useState(false);
  const [error, setError] = useState("");
  const [conectando, setConectando] = useState(false);
  const conectado = useSyncExternalStore(sinSuscripcion, () => !!tokenGoogle(), () => false);
  const agendando = conectando || clase.pasos.repaso === "en_curso";

  // El aviso de «Copiado» dura 3 s; se limpia si el panel se va.
  useEffect(() => {
    if (!copiado) return;
    const t = window.setTimeout(() => setCopiado(false), 3000);
    return () => window.clearTimeout(t);
  }, [copiado]);

  async function llevarADeska() {
    setError("");
    try {
      await navigator.clipboard.writeText(datosParaDeska(clase));
      setCopiado(true);
    } catch {
      setCopiado(false);
      setError("No se pudo copiar. Vuelve a intentarlo.");
    }
  }

  async function llevarAGoogle() {
    setError("");
    setConectando(true);
    try {
      await conectarGoogle();
      await armarRepaso(clase.id, { reagendar: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo conectar con Google Calendar.");
    } finally {
      setConectando(false);
    }
  }

  const tituloGoogle = agenda.conGoogle
    ? "Ya está en tu Google Calendar"
    : agendando
      ? "Agendando…"
      : conectado
        ? "Agendar en Google Calendar"
        : "Conectar Google Calendar";

  return (
    <div className="@container">
      <div
        className={cx(
          "grid gap-3 @min-[30rem]:grid-cols-2 @min-[30rem]:gap-4",
          googleDisponible && "@min-[52rem]:grid-cols-3",
        )}
      >
        <Ficha
          dibujo={<DibujoCalendario franja="#E0699A" />}
          titulo="Archivo para tu calendario"
          detalle=".ics · Google, Apple u Outlook"
          onClick={() => descargarAgenda(clase)}
        />
        <Ficha
          dibujo={<DibujoPanel />}
          titulo="Llevar a Deska"
          detalle={copiado ? "Copiado: pégalo en el panel de Deska" : "Copia tu plan para pegarlo en el panel"}
          detalleClase={copiado ? "font-semibold text-salvia-oscuro" : undefined}
          onClick={() => void llevarADeska()}
        />
        {googleDisponible && (
          <Ficha
            dibujo={<DibujoCalendario franja="#3D8FD1" />}
            titulo={tituloGoogle}
            detalle={agenda.conGoogle ? "Con tus sesiones y tu reevaluación" : "Tus sesiones en tu propia cuenta"}
            detalleClase={agenda.conGoogle ? "font-semibold text-salvia-oscuro" : undefined}
            disabled={agenda.conGoogle || agendando}
            onClick={() => void llevarAGoogle()}
          />
        )}
      </div>
      {error && (
        <Aviso tipo="error" className="mt-3">
          {error}
        </Aviso>
      )}
    </div>
  );
}
