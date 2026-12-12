"use client";

import type { CSSProperties, ReactNode } from "react";
import { marcarSesionHecha } from "@/lib/cliente/conductor";
import { aInstante, diasEntre, fechaLegible, horaLegible, sumarDias } from "@/lib/fechas";
import type { Agenda, Clase, EventoAgenda, Paso } from "@/lib/tipos";
import { RetratoAgente } from "../../RetratoAgente";
import { Aparecer, useHoy } from "../../movimiento";
import { Icono, Rotulo, Tarjeta, cx, estiloBoton } from "../../ui";

/* La agenda del plan: una columna por día hasta el examen, o una lista por día
   cuando no hay ancho (se decide por el ancho real del panel, no por el de la pantalla). */

type ConVariables = CSSProperties & Record<`--${string}`, string | number | undefined>;

const DIAS_CORTOS = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function diaSemana(fecha: string): number {
  return new Date(Date.UTC(+fecha.slice(0, 4), +fecha.slice(5, 7) - 1, +fecha.slice(8, 10))).getUTCDay();
}

/** "2026-12-17" → "jue" */
export function diaCorto(fecha: string): string {
  return FECHA.test(fecha) ? (DIAS_CORTOS[diaSemana(fecha)] ?? "") : "";
}

/** "2026-12-17" → "jue 17" */
export function fechaCorta(fecha: string): string {
  return FECHA.test(fecha) ? `${diaCorto(fecha)} ${+fecha.slice(8, 10)}` : fecha;
}

/** Minutos de un evento de la agenda (fin − inicio). */
export function minutosDe(e: EventoAgenda): number {
  const m = Math.round((Date.parse(`${e.fin}:00Z`) - Date.parse(`${e.inicio}:00Z`)) / 60000);
  return Number.isFinite(m) && m > 0 ? m : 0;
}

/** «hoy», «mañana», «ayer» o «sáb 12». */
function cuandoEs(fecha: string, hoy: string): string {
  if (!FECHA.test(hoy)) return fechaCorta(fecha);
  const d = diasEntre(hoy, fecha);
  if (d === 0) return "hoy";
  if (d === 1) return "mañana";
  if (d === -1) return "ayer";
  return fechaCorta(fecha);
}

function utc(local: string, zona: string): string {
  return new Date(aInstante(local, zona)).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Lo que lleva el evento en Google Calendar: temas, objetivo y el enlace para volver a la clase. */
function detalleEvento(e: EventoAgenda, claseId: string, nombre: (id: string) => string): string {
  const lineas = [`Temas: ${e.tema_ids.map(nombre).join(", ")}`];
  if (e.objetivo) lineas.push(`Objetivo: ${e.objetivo}`);
  if (typeof window !== "undefined") lineas.push(`Ábrelo aquí: ${window.location.origin}/clase/${claseId}`);
  return lineas.join("\n");
}

function enlaceGoogle(e: EventoAgenda, zona: string, detalle: string): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: e.tipo === "sesion" ? `Repazo · ${e.titulo}` : "Repazo · Reevaluación",
    dates: `${utc(e.inicio, zona)}/${utc(e.fin, zona)}`,
    details: detalle,
  });
  return `https://calendar.google.com/calendar/render?${p.toString()}`;
}

/* ---------- Columnas: días desde la primera sesión (u hoy) hasta el examen ---------- */

type Columna =
  | { tipo: "dia"; fecha: string; eventos: EventoAgenda[]; hoy: boolean; examen: boolean }
  | { tipo: "libres"; desde: string; hasta: string; n: number };

function armarColumnas(eventos: EventoAgenda[], fechaExamen: string, hoy: string): Columna[] {
  const porDia = new Map<string, EventoAgenda[]>();
  for (const e of [...eventos].sort((a, b) => a.inicio.localeCompare(b.inicio))) {
    const d = e.inicio.slice(0, 10);
    if (!FECHA.test(d)) continue;
    porDia.set(d, [...(porDia.get(d) ?? []), e]);
  }
  const fechas = [...porDia.keys()].sort();
  const examen = FECHA.test(fechaExamen) ? fechaExamen : "";
  const hoyOk = FECHA.test(hoy) ? hoy : "";

  let inicio = fechas[0] || hoyOk || examen;
  if (!inicio) return [];
  if (hoyOk && hoyOk < inicio && (!examen || hoyOk <= examen)) inicio = hoyOk;
  let fin = examen || fechas[fechas.length - 1] || inicio;
  const ultimo = fechas[fechas.length - 1];
  if (ultimo && ultimo > fin) fin = ultimo;
  if (fin < inicio) fin = inicio;

  const total = Math.min(diasEntre(inicio, fin), 120) + 1;
  const dias = Array.from({ length: total }, (_, i) => sumarDias(inicio, i));
  const juntar = total > 10;
  const libre = (f: string) => !porDia.has(f) && f !== hoyOk && f !== examen;

  const salida: Columna[] = [];
  let i = 0;
  while (i < dias.length) {
    const f = dias[i];
    if (juntar && libre(f)) {
      let j = i;
      while (j < dias.length && libre(dias[j])) j++;
      if (j - i >= 2) {
        salida.push({ tipo: "libres", desde: f, hasta: dias[j - 1], n: j - i });
        i = j;
        continue;
      }
    }
    salida.push({ tipo: "dia", fecha: f, eventos: porDia.get(f) ?? [], hoy: f === hoyOk, examen: f === examen });
    i++;
  }
  return salida;
}

/* ---------- Piezas ---------- */

/** Botón redondo para marcar una sesión como hecha. El check se dibuja una vez al marcarla. */
function BotonHecha({
  hecha,
  titulo,
  onCambio,
  conTexto,
}: {
  hecha: boolean;
  titulo: string;
  onCambio: () => void;
  conTexto?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={hecha}
      aria-label={`Marcar como hecha: ${titulo}`}
      onClick={onCambio}
      className="group/hecha inline-flex max-w-full items-center gap-2 rounded-full pr-1 text-left"
    >
      <span
        aria-hidden
        className={cx(
          "grid size-7 shrink-0 place-items-center rounded-full border-[1.5px] transition-[background-color,border-color] duration-300 ease-salida",
          hecha
            ? "border-salvia-fuerte bg-salvia-fuerte"
            : "border-rosa bg-hoja group-hover/hecha:border-rosa-fuerte group-active/hecha:scale-95",
        )}
      >
        <svg viewBox="0 0 16 16" width={14} height={14} className="overflow-visible">
          {hecha ? (
            <path
              key="hecha"
              d="M3.4 8.6l2.9 2.9 6.3-6.7"
              fill="none"
              strokeWidth={2.4}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray={1}
              className="animate-[trazo_420ms_var(--ease-trazo)_both]"
              style={{ stroke: "var(--color-hoja)" }}
            />
          ) : (
            <path
              key="pendiente"
              d="M3.4 8.6l2.9 2.9 6.3-6.7"
              fill="none"
              strokeWidth={2.2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="opacity-0 transition-opacity duration-200 group-hover/hecha:opacity-60"
              style={{ stroke: "var(--color-rosa)" }}
            />
          )}
        </svg>
      </span>
      {conTexto && (
        <span
          className={cx(
            "text-[13px] font-semibold leading-4",
            hecha ? "text-salvia-oscuro" : "text-rosa-oscuro",
          )}
        >
          {hecha ? "Hecha" : "Marcar como hecha"}
        </span>
      )}
    </button>
  );
}

/** «7:00 p. m. · 30 min». En la columna (angosta) va en dos líneas. */
function Hora({ e, compacto, color }: { e: EventoAgenda; compacto?: boolean; color: string }) {
  const hora = horaLegible(e.inicio);
  const min = `${minutosDe(e)} min`;
  if (compacto) {
    return (
      <p className="text-[12px] leading-4" style={{ color }}>
        <span className="block whitespace-nowrap font-bold">{hora}</span>
        <span className="block font-medium">{min}</span>
      </p>
    );
  }
  return (
    <p className="text-[12px] font-bold leading-4" style={{ color }}>
      {hora} · {min}
    </p>
  );
}

function ChipsTemas({ ids, nombre, tono }: { ids: string[]; nombre: (id: string) => string; tono: string }) {
  if (!ids.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1">
      {ids.map((t) => (
        <li
          key={t}
          className="max-w-full rounded-[9px] bg-hoja/75 px-2 py-0.5 text-[11px] font-semibold leading-[15px]"
          style={{ color: tono }}
        >
          {nombre(t)}
        </li>
      ))}
    </ul>
  );
}

/** «Añadir a Google Calendar» de un evento suelto. Es una plantilla de calendar.google.com y no
    necesita conectar la cuenta: sale siempre (la conexión de toda la agenda va en Salidas). */
function EnlaceGoogle({
  e,
  zona,
  detalle,
  compacto,
  tono = "var(--color-rosa-oscuro)",
}: {
  e: EventoAgenda;
  zona: string;
  detalle: string;
  compacto?: boolean;
  tono?: string;
}) {
  const href = e.enlace ?? enlaceGoogle(e, zona, detalle);
  const texto = e.enlace ? "Ver en Google Calendar" : "Añadir a Google Calendar";
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={compacto ? `${texto}: ${e.tipo === "sesion" ? e.titulo : "Reevaluación"}` : undefined}
      title={compacto ? texto : undefined}
      className={cx(
        "inline-flex items-center rounded-full text-[13px] font-semibold leading-4",
        compacto
          ? "size-7 justify-center transition-colors duration-200 hover:bg-hoja/80"
          : "min-h-7 gap-1 hover:underline",
      )}
      style={{ color: tono }}
    >
      {!compacto && texto}
      <Icono nombre="externo" tamano={14} />
    </a>
  );
}

function BloqueSesion({
  e,
  clase,
  zona,
  nombre,
  compacto,
  retraso,
}: {
  e: EventoAgenda;
  clase: Clase;
  zona: string;
  nombre: (id: string) => string;
  compacto?: boolean;
  retraso: number;
}) {
  const hecha = !!e.hecha;
  const estilo: ConVariables = { "--retraso": `${retraso}ms` };
  const tono = hecha ? "var(--color-salvia-oscuro)" : "var(--color-rosa-oscuro)";
  return (
    <div
      className={cx(
        "animate-pop rounded-caja border-l-[3px] shadow-[0_1px_2px_rgb(74_46_20/0.07)] transition-[background-color,border-color] duration-300 ease-salida",
        compacto ? "px-1.5 py-2" : "p-2.5",
        hecha ? "border-salvia bg-salvia-suave" : "border-rosa bg-rosa-suave",
      )}
      style={estilo}
    >
      <Hora e={e} compacto={compacto} color={tono} />
      <p
        className={cx(
          "mt-1 hyphens-auto break-words font-semibold [hyphenate-limit-chars:10_4_4] transition-colors duration-300",
          compacto ? "line-clamp-4 text-[13px] leading-[17px]" : "text-[14px] leading-[19px]",
          hecha ? "text-salvia-oscuro" : "text-tinta",
        )}
      >
        {e.titulo}
      </p>
      {!compacto && <ChipsTemas ids={e.tema_ids} nombre={nombre} tono={tono} />}
      {/* En la columna angosta, el check y el enlace caben juntos en una fila (gap de 4 px). */}
      <div className={cx("flex flex-wrap items-center gap-y-1", compacto ? "mt-2 gap-x-1" : "mt-2.5 gap-x-3")}>
        <BotonHecha
          hecha={hecha}
          titulo={e.titulo}
          conTexto={!compacto}
          onCambio={() => marcarSesionHecha(clase.id, e.id, !hecha)}
        />
        <EnlaceGoogle
          e={e}
          zona={zona}
          detalle={detalleEvento(e, clase.id, nombre)}
          compacto={compacto}
          tono={tono}
        />
      </div>
    </div>
  );
}

/** El botón acento de la base, a lo ancho de una columna angosta. */
const BOTON_ANGOSTO = cx(
  "inline-flex h-8 w-full items-center justify-center rounded-full bg-mostaza px-2 text-[13px] font-semibold leading-none text-tinta",
  "shadow-[inset_0_1px_0_rgb(255_255_255/0.35),0_2px_4px_rgb(138_90_0/0.18),0_10px_22px_-10px_rgb(138_90_0/0.6)]",
  "transition-[translate,background-color] duration-200 ease-salida hover:-translate-y-px hover:bg-[#eaad45] motion-reduce:hover:translate-y-0",
);

function BloqueReevaluacion({
  e,
  claseId,
  zona,
  nombre,
  rendida,
  compacto,
  retraso,
  onIr,
}: {
  e: EventoAgenda;
  claseId: string;
  zona: string;
  nombre: (id: string) => string;
  rendida: boolean;
  compacto?: boolean;
  retraso: number;
  onIr: (p: Paso) => void;
}) {
  const estilo: ConVariables = { "--retraso": `${retraso}ms` };
  return (
    <div
      className={cx(
        "animate-pop rounded-caja border-l-[3px] border-pizarra bg-pizarra-suave shadow-[0_1px_2px_rgb(74_46_20/0.07)]",
        compacto ? "px-1.5 py-2" : "p-2.5",
      )}
      style={estilo}
    >
      <Hora e={e} compacto={compacto} color="var(--color-pizarra-oscuro)" />
      <p
        className={cx(
          "mt-1 hyphens-auto break-words font-semibold [hyphenate-limit-chars:10_4_4] text-tinta",
          compacto ? "text-[13px] leading-[17px]" : "text-[14px] leading-[19px]",
        )}
      >
        Reevaluación
      </p>
      {!compacto && <ChipsTemas ids={e.tema_ids} nombre={nombre} tono="var(--color-pizarra-oscuro)" />}
      {rendida ? (
        <p className="mt-2 inline-flex items-center gap-1 text-[12px] font-semibold leading-4 text-salvia-oscuro">
          <Icono nombre="check" tamano={14} /> Rendida
        </p>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <button
            type="button"
            onClick={() => onIr("reevaluacion")}
            className={compacto ? BOTON_ANGOSTO : estiloBoton("acento", "sm")}
          >
            Hacerla
          </button>
          <EnlaceGoogle
            e={e}
            zona={zona}
            detalle={detalleEvento(e, claseId, nombre)}
            compacto={compacto}
            tono="var(--color-pizarra-oscuro)"
          />
        </div>
      )}
    </div>
  );
}

/** Cabecera de un día: «VIE» (o «HOY») y el número. */
function CabeceraDia({ fecha, hoy, claro }: { fecha: string; hoy: boolean; claro?: boolean }) {
  return (
    <div className="leading-none">
      <p
        className={cx(
          "text-rotulo uppercase",
          claro ? "text-sobre-tinta-2" : hoy ? "text-mostaza-oscuro" : "text-gris",
        )}
      >
        {hoy ? "Hoy" : diaCorto(fecha)}
        {hoy && <span className="sr-only"> ({diaCorto(fecha)})</span>}
      </p>
      <p className={cx("cifra mt-1 text-[24px]", claro ? "text-hoja" : "text-tinta")}>{+fecha.slice(8, 10)}</p>
    </div>
  );
}

function textoFaltan(dias: number | null): string | null {
  if (dias === null) return null;
  if (dias > 1) return `en ${dias} días`;
  if (dias === 1) return "mañana";
  if (dias === 0) return "es hoy";
  return "ya pasó";
}

/* ---------- La semana ---------- */

export function Semana({ clase, agenda, onIr }: { clase: Clase; agenda: Agenda; onIr: (p: Paso) => void }) {
  const hoy = useHoy();
  const temas = clase.analisis?.temas ?? [];
  const nombre = (id: string) => temas.find((t) => t.id === id)?.nombre ?? id;
  const columnas = armarColumnas(agenda.eventos, clase.fechaExamen, hoy);
  // Cada reevaluación es rendida o no por sí misma: si el cierre pide «un refuerzo más», agrega
  // una nueva (sin `hecha`) que hay que hacer. Al entregar una, la app marca hecha la más
  // próxima. Si el ciclo cerró con «listo para el examen», ya no queda ninguna por rendir.
  const cicloCerrado = clase.ajuste?.siguiente_paso === "listo_para_examen";
  const rendida = (e: EventoAgenda) => !!e.hecha || cicloCerrado;
  const yaRindio =
    cicloCerrado ||
    clase.intentos.some((i) => i.tipo === "reevaluacion") ||
    agenda.eventos.some((e) => e.tipo === "reevaluacion" && !!e.hecha);
  const examenValido = FECHA.test(clase.fechaExamen);
  const faltan = textoFaltan(examenValido && FECHA.test(hoy) ? diasEntre(hoy, clase.fechaExamen) : null);

  // Orden en que aparecen los bloques (90 ms entre uno y otro); el examen, al final.
  let orden = 0;
  const retrasos = new Map<string, number>();
  for (const c of columnas) if (c.tipo === "dia") for (const e of c.eventos) retrasos.set(e.id, 120 + orden++ * 90);
  const retrasoExamen = 120 + orden * 90 + 60;

  const primera = columnas[0];
  const ultima = columnas[columnas.length - 1];
  const desde = primera ? (primera.tipo === "dia" ? primera.fecha : primera.desde) : "";
  const hasta = ultima ? (ultima.tipo === "dia" ? ultima.fecha : ultima.hasta) : "";

  const bloque = (e: EventoAgenda, compacto: boolean) =>
    e.tipo === "reevaluacion" ? (
      <BloqueReevaluacion
        key={e.id}
        e={e}
        claseId={clase.id}
        zona={agenda.zona}
        nombre={nombre}
        rendida={rendida(e)}
        compacto={compacto}
        retraso={retrasos.get(e.id) ?? 0}
        onIr={onIr}
      />
    ) : (
      <BloqueSesion
        key={e.id}
        e={e}
        clase={clase}
        zona={agenda.zona}
        nombre={nombre}
        compacto={compacto}
        retraso={retrasos.get(e.id) ?? 0}
      />
    );

  // Los días sin nada (y el examen, que solo dice «Examen») ceden ancho a los que tienen
  // sesiones: así el título de cada sesión entra sin cortar palabras en dos.
  const plantilla = columnas
    .map((c) =>
      c.tipo === "libres"
        ? "minmax(50px,0.45fr)"
        : c.eventos.length || c.hoy
          ? "minmax(0,1fr)"
          : c.examen
            ? "minmax(68px,0.75fr)"
            : "minmax(50px,0.45fr)",
    )
    .join(" ");
  const estiloExamen: ConVariables = { "--retraso": `${retrasoExamen}ms` };
  const diasConAlgo = columnas.filter(
    (c): c is Extract<Columna, { tipo: "dia" }> => c.tipo === "dia" && (c.eventos.length > 0 || c.examen),
  );

  return (
    <Tarjeta className="@container p-4 sm:p-5 xl:p-6">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        {desde && (
          <Rotulo as="h3" color="var(--color-rosa-oscuro)">
            {desde === hasta ? fechaCorta(desde) : `Del ${fechaCorta(desde)} al ${fechaCorta(hasta)}`}
          </Rotulo>
        )}
        <ul aria-hidden className="hidden items-center gap-4 text-meta font-medium text-gris @min-[600px]:flex">
          <Leyenda color="var(--color-rosa)">Sesión</Leyenda>
          <Leyenda color="var(--color-salvia)">Hecha</Leyenda>
          <Leyenda color="var(--color-pizarra)">Reevaluación</Leyenda>
          <Leyenda color="var(--color-tinta)">Examen</Leyenda>
        </ul>
      </div>

      <Aparecer evento className="relative mt-4">
        {/* Columnas por día (cuando el panel tiene ancho). La vista que no toca se oculta con
            visibility y sin alto, no con display:none: así, si el ancho cambia un instante, los
            bloques no vuelven a animarse ni quedan a medio aparecer. */}
        <ol
          className={cx(
            "grid gap-1 @min-[700px]:gap-1.5 @min-[880px]:gap-2",
            "invisible absolute inset-x-0 top-0 h-0 overflow-hidden",
            "@min-[600px]:visible @min-[600px]:static @min-[600px]:h-auto @min-[600px]:overflow-visible",
          )}
          style={{ gridTemplateColumns: plantilla }}
        >
          {columnas.map((c) => {
            if (c.tipo === "libres") {
              return (
                <li
                  key={`libres-${c.desde}`}
                  className="flex min-h-[236px] flex-col items-center justify-center gap-1 rounded-caja px-1 text-center text-gris"
                  style={{
                    backgroundImage:
                      "repeating-linear-gradient(135deg, rgb(30 26 22 / 0.05) 0 6px, transparent 6px 12px)",
                  }}
                >
                  <span className="cifra text-[20px] text-tinta-2">{c.n}</span>
                  <span className="text-[11px] font-semibold leading-tight">días libres</span>
                  <span className="sr-only">
                    , del {fechaCorta(c.desde)} al {fechaCorta(c.hasta)}
                  </span>
                </li>
              );
            }
            if (c.examen) {
              return (
                <li
                  key={c.fecha}
                  className="banda-tinta sobre-oscuro relative flex min-h-[236px] animate-aparecer flex-col overflow-hidden rounded-caja px-2.5 pb-3 pt-4 shadow-libro"
                  style={estiloExamen}
                >
                  <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-mostaza" />
                  <CabeceraDia fecha={c.fecha} hoy={c.hoy} claro />
                  <p className="mt-3 text-[13px] font-bold leading-4 text-hoja">Examen</p>
                  {c.eventos.length > 0 && <div className="mt-2 space-y-2">{c.eventos.map((e) => bloque(e, true))}</div>}
                  {faltan && <p className="mt-auto pt-3 text-[12px] font-medium leading-4 text-sobre-tinta-2">{faltan}</p>}
                </li>
              );
            }
            return (
              <li
                key={c.fecha}
                className={cx(
                  "flex min-h-[236px] min-w-0 flex-col rounded-caja px-1 pb-1 pt-2.5",
                  c.hoy ? "bg-mostaza-suave/70 shadow-[inset_0_0_0_1px_rgb(229_164_54/0.35)]" : "bg-papel/80",
                )}
                aria-current={c.hoy ? "date" : undefined}
              >
                <div className="px-1.5 pb-2.5">
                  <CabeceraDia fecha={c.fecha} hoy={c.hoy} />
                </div>
                {c.eventos.length > 0 ? (
                  <div className="flex flex-col gap-1.5">{c.eventos.map((e) => bloque(e, true))}</div>
                ) : (
                  <p className="px-1.5 text-[12px] font-medium leading-4 text-gris">Libre</p>
                )}
              </li>
            );
          })}
        </ol>

        {/* Lista por día (celular o panel angosto) */}
        <ol
          className={cx(
            "space-y-2",
            "@min-[600px]:invisible @min-[600px]:absolute @min-[600px]:inset-x-0 @min-[600px]:top-0 @min-[600px]:h-0 @min-[600px]:overflow-hidden",
          )}
        >
          {diasConAlgo.map((c) =>
            c.examen ? (
              <li
                key={c.fecha}
                className="banda-tinta sobre-oscuro relative grid animate-aparecer grid-cols-[64px_minmax(0,1fr)] items-center gap-3 overflow-hidden rounded-caja px-3 pb-3 pt-4 shadow-libro"
                style={estiloExamen}
              >
                <span aria-hidden className="absolute inset-x-0 top-0 h-1 bg-mostaza" />
                <CabeceraDia fecha={c.fecha} hoy={c.hoy} claro />
                <div className="min-w-0">
                  <p className="text-[15px] font-bold leading-5 text-hoja">Examen</p>
                  <p className="text-[13px] leading-[18px] text-sobre-tinta-2">
                    {fechaLegible(c.fecha)}
                    {faltan && ` · ${faltan}`}
                  </p>
                  {c.eventos.length > 0 && <div className="mt-2 space-y-2">{c.eventos.map((e) => bloque(e, false))}</div>}
                </div>
              </li>
            ) : (
              <li
                key={c.fecha}
                aria-current={c.hoy ? "date" : undefined}
                className={cx(
                  "grid grid-cols-[64px_minmax(0,1fr)] gap-3 rounded-caja p-2",
                  c.hoy && "bg-mostaza-suave/70",
                )}
              >
                <div className="pl-1 pt-1.5">
                  <CabeceraDia fecha={c.fecha} hoy={c.hoy} />
                </div>
                <div className="min-w-0 space-y-2">{c.eventos.map((e) => bloque(e, false))}</div>
              </li>
            ),
          )}
        </ol>
      </Aparecer>

      <NotaProxima agenda={agenda} hoy={hoy} rendida={rendida} yaRindio={yaRindio} />
    </Tarjeta>
  );
}

function Leyenda({ color, children }: { color: string; children: ReactNode }) {
  return (
    <li className="inline-flex items-center gap-1.5">
      <span className="size-2 rounded-full" style={{ background: color }} />
      {children}
    </li>
  );
}

/** «Próxima sesión: …» o, si ya están todas, qué falta. */
function NotaProxima({
  agenda,
  hoy,
  rendida,
  yaRindio,
}: {
  agenda: Agenda;
  hoy: string;
  rendida: (e: EventoAgenda) => boolean;
  yaRindio: boolean;
}) {
  const sesiones = agenda.eventos
    .filter((e) => e.tipo === "sesion")
    .sort((a, b) => a.inicio.localeCompare(b.inicio));
  if (!sesiones.length) return null;
  const proxima = sesiones.find((e) => !e.hecha);
  // La reevaluación que falta es la más próxima sin rendir (tras un refuerzo hay otra).
  const reev = agenda.eventos
    .filter((e) => e.tipo === "reevaluacion" && !rendida(e))
    .sort((a, b) => a.inicio.localeCompare(b.inicio))[0];
  const n = sesiones.length;

  let contenido: ReactNode;
  if (proxima) {
    const fecha = proxima.inicio.slice(0, 10);
    const atrasada = FECHA.test(hoy) && fecha < hoy;
    contenido = (
      <>
        <b className="font-semibold text-tinta">
          {atrasada ? "Te quedó pendiente" : "Próxima sesión"} · {cuandoEs(fecha, hoy)}, {horaLegible(proxima.inicio)}:
        </b>{" "}
        {proxima.titulo}
        {proxima.objetivo ? ` — ${proxima.objetivo}` : ""}
      </>
    );
  } else {
    const tus = n === 1 ? "tu sesión" : `tus ${n} sesiones`;
    contenido = !reev && yaRindio ? (
      <>
        <b className="font-semibold text-tinta">Hiciste {tus}</b> y ya rendiste tu reevaluación.
      </>
    ) : (
      <>
        <b className="font-semibold text-tinta">Hiciste {tus}.</b>{" "}
        {reev ? `Te falta la reevaluación del ${fechaLegible(reev.inicio.slice(0, 10))}.` : "Te falta tu reevaluación."}
      </>
    );
  }

  return (
    <div className="mt-4 flex items-start gap-3 rounded-caja bg-rosa-suave/60 p-4">
      <RetratoAgente id="planificador" tamano={28} encuadre="cara" className="mt-px" />
      <p aria-live="polite" className="min-w-0 text-[15px] leading-[22px] text-tinta-2">
        {contenido}
      </p>
    </div>
  );
}
