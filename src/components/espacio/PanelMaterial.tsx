"use client";

import { useId, useState, type ReactNode } from "react";
import { reintentar, ultimoIntento } from "@/lib/cliente/conductor";
import type { ActividadAgente, Clase, Paso } from "@/lib/tipos";
import { CabeceraPaso, TrabajandoAgente, ultimosDe } from "../agentes-piezas";
import { Subrayado } from "../marca";
import { RetratoAgente } from "../RetratoAgente";
import { Aviso, Boton, Icono, Marco, Pestanas, Tarjeta, idPanel, idPestana, plural } from "../ui";
import { Apuntes } from "./material/Apuntes";
import { AvisoSimulacro } from "./material/AvisoSimulacro";
import { Descargas } from "./material/Descargas";
import { Diapositivas } from "./material/Diapositivas";
import { IndiceTemas, NotaOrquestador } from "./material/IndiceTemas";
import { Infografia } from "./material/Infografia";
import { Resumen } from "./material/Resumen";
import { BotonSustentar, InvitacionSustentar } from "../sustentacion/Sustentacion";

/* Paso 2 · Material: lo que encontró el Orquestador y lo que escribe el Redactor. */

type Pestana = "resumen" | "apuntes" | "diapositivas" | "infografia";

const PESTANAS: { id: Pestana; texto: string; corto?: string }[] = [
  { id: "resumen", texto: "Resumen" },
  { id: "apuntes", texto: "Apuntes por tema", corto: "Apuntes" },
  { id: "diapositivas", texto: "Diapositivas", corto: "Diapos" },
  { id: "infografia", texto: "Infografía" },
];

const TITULO_ESPERA: Record<Pestana, string> = {
  // El resumen y las diapositivas salen del mismo encargo: el avance que se ve es «Diapositiva 4 de 9».
  resumen: "El Redactor está escribiendo tu resumen y tus diapositivas",
  apuntes: "El Redactor está ordenando tus apuntes por tema",
  diapositivas: "El Redactor está armando tus diapositivas",
  infografia: "El Redactor está escribiendo lo que va en tu infografía",
};

/** El color del paso (el del Redactor, como la cabecera de la clase y el riel): el Orquestador va
 *  primero en los retratos, pero el marco no cambia de color al pasar del riel al panel. */
const TONO_PASO = "var(--color-mostaza-suave)";

const QUE_FALTA: Record<Pestana, string> = {
  resumen: "tu resumen",
  apuntes: "tus apuntes por tema",
  diapositivas: "tus diapositivas",
  infografia: "tu infografía",
};

/** Lo último que hizo el Redactor sobre ESA parte (el resumen y las diapositivas llegan juntos). */
function detalleDe(clase: Clase, pestana: Pestana): string | null {
  const movs = ultimosDe(clase, "redactor", 30);
  const tema = pestana === "apuntes" ? /apunte/i : /resumen|diapositiva/i;
  return (movs.find((m) => tema.test(m.msg)) ?? movs[0])?.msg ?? null;
}

/** Los movimientos anteriores del agente (sin el último, que ya se muestra como detalle). */
function anteriores(clase: Clase, agente: "orquestador", n: number): ActividadAgente[] {
  return ultimosDe(clase, agente, n + 1)
    .slice(1)
    .filter((m) => m.tipo !== "decision");
}

export function PanelMaterial({ clase, onIr }: { clase: Clase; onIr: (p: Paso) => void }) {
  const idBase = useId();
  const [pestana, setPestana] = useState<Pestana>("resumen");
  const estado = clase.pasos.material;
  const a = clase.analisis;
  const sim = ultimoIntento(clase, "simulacro");

  /* ---------- Sin análisis todavía ---------- */
  if (!a) {
    if (estado === "error") {
      return (
        <CabeceraPaso
          agentes={["orquestador", "redactor"]}
          tono="var(--color-coral-suave)"
          rotulo="Paso 2 · Material"
          titulo="No se pudo preparar tu material"
          bajada="Tu clase ya está en texto. Lo que falló fue buscar sus temas para armar tu material: puedes pedirlo de nuevo."
        >
          <Tarjeta className="space-y-4 p-5 sm:p-6">
            <Aviso tipo="error">{clase.errores.material ?? "No se pudo preparar tu material."}</Aviso>
            <Boton onClick={() => void reintentar(clase.id, "material")}>
              <Icono nombre="reintentar" /> Reintentar
            </Boton>
          </Tarjeta>
        </CabeceraPaso>
      );
    }
    if (clase.pasos.captura !== "listo") {
      return (
        <Marco tono="var(--color-papel-2)" className="p-8 text-center sm:p-10">
          <RetratoAgente id="redactor" forma="cuadro" tamano={72} apagado className="mx-auto" />
          <p className="titulo mx-auto mt-5 max-w-[30ch] text-tarjeta text-tinta">
            Tu material aparecerá cuando tu clase esté en texto.
          </p>
          <p className="mx-auto mt-2 max-w-[46ch] text-[15px] leading-[22px] text-tinta-2">
            Primero el Transcriptor y el Lector terminan de pasar tus archivos a texto.
          </p>
          <Boton variante="secundario" className="mt-6" onClick={() => onIr("captura")}>
            Ver mi clase <Icono nombre="flecha" />
          </Boton>
        </Marco>
      );
    }
    const ultimo = ultimosDe(clase, "orquestador", 1)[0];
    return (
      <CabeceraPaso
        agentes={["orquestador", "redactor"]}
        tono={TONO_PASO}
        rotulo="Paso 2 · Material"
        titulo={
          <>
            Preparando tu{" "}
            <Subrayado forma={2} color="#E5A436">
              material
            </Subrayado>
          </>
        }
        bajada="El Orquestador lee tu clase para encontrar sus temas. Después, el Redactor escribe tu material y el Examinador arma tu simulacro."
      >
        {/* La espera va como tarjeta blanca sobre el borde (con la pista de su anillo visible). */}
        <div className="[--color-hoja:var(--color-papel-3)]">
          <TrabajandoAgente
            agente="orquestador"
            titulo="El Orquestador está leyendo tu clase"
            detalle={ultimo?.msg ?? "Busca los temas de tu clase para repartir el trabajo."}
            entregables={[
              { texto: "Los temas de tu clase", listo: false },
              { texto: "El encargo del Redactor", listo: false },
              { texto: "El encargo del Examinador", listo: false },
            ]}
            movimientos={anteriores(clase, "orquestador", 3)}
            className="bg-none bg-[#fffdf9] shadow-flotante"
          />
        </div>
      </CabeceraPaso>
    );
  }

  /* ---------- Con análisis ---------- */
  const n = a.temas.length;
  const listo: Record<Pestana, boolean> = {
    resumen: !!clase.material,
    apuntes: !!clase.apuntes,
    diapositivas: !!clase.material,
    infografia: !!clase.material,
  };
  const marca = (p: Pestana): "trabajando" | "error" | undefined =>
    listo[p] ? undefined : estado === "error" ? "error" : "trabajando";
  const diapositivas = a.encargo_redactor?.numero_diapositivas || clase.material?.diapositivas.length || 0;
  const entregables = [
    { texto: "Resumen de una página", listo: listo.resumen },
    { texto: `Apuntes de ${plural(n, "tema", "temas")}`, listo: listo.apuntes },
    { texto: diapositivas ? plural(diapositivas, "diapositiva", "diapositivas") : "Diapositivas", listo: listo.diapositivas },
  ];
  const faltaAlgo = !listo.resumen || !listo.apuntes;

  let contenido: ReactNode;
  if (listo[pestana]) {
    contenido =
      pestana === "resumen" ? (
        <Resumen m={clase.material!} />
      ) : pestana === "apuntes" ? (
        <Apuntes a={clase.apuntes!} />
      ) : pestana === "infografia" ? (
        <Infografia clase={clase} />
      ) : (
        <>
          <InvitacionSustentar clase={clase} />
          <Diapositivas clase={clase} />
        </>
      );
  } else if (estado === "error") {
    contenido = (
      <Tarjeta className="flex items-center gap-4 p-5 sm:p-6">
        <RetratoAgente id="redactor" tamano={48} error />
        <p className="text-[15px] leading-[22px] text-tinta-2">
          El Redactor no alcanzó a terminar {QUE_FALTA[pestana]}. Puedes pedirlo de nuevo arriba.
        </p>
      </Tarjeta>
    );
  } else {
    // Dentro del tapete mostaza, la espera va como tarjeta blanca. Su anillo «4/9» pinta la pista
    // con el color hoja: aquí se cambia por papel-3 para que la pista se vea sobre el blanco.
    contenido = (
      <div className="[--color-hoja:var(--color-papel-3)]">
        <TrabajandoAgente
          agente="redactor"
          titulo={TITULO_ESPERA[pestana]}
          detalle={detalleDe(clase, pestana)}
          entregables={entregables}
          className="bg-none bg-[#fffdf9] shadow-flotante"
        />
      </div>
    );
  }

  return (
    <CabeceraPaso
      agentes={["orquestador", "redactor"]}
      tono={TONO_PASO}
      rotulo="Paso 2 · Material"
      titulo={
        <>
          El Orquestador encontró{" "}
          <Subrayado forma={3} color="#E5A436">
            {plural(n, "tema", "temas")}
          </Subrayado>
        </>
      }
      bajada={a.resumen_breve}
      cifras={
        // Bajo 640 CabeceraPaso pone los retratos arriba: el índice y la nota ya usan todo el ancho.
        <div className="space-y-5">
          <IndiceTemas temas={a.temas} />
          {a.mensaje_estudiante && <NotaOrquestador texto={a.mensaje_estudiante} />}
        </div>
      }
    >
      {!sim && <AvisoSimulacro clase={clase} onIr={onIr} />}

      {/* El tapete del material: se monta sobre el borde de la cabecera (o debajo del aviso) y
          guarda su color hasta abajo, para que las hojas blancas nunca queden sobre el papel. */}
      <Marco
        tono="var(--color-mostaza-suave)"
        className="p-2 shadow-suave [background-image:linear-gradient(180deg,var(--tono),color-mix(in_oklab,var(--tono)_62%,var(--color-papel)))] sm:p-4 lg:p-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 px-0.5 pt-0.5">
          <Pestanas
            etiqueta="Tu material"
            idBase={idBase}
            claro
            opciones={PESTANAS.map((p) => ({ ...p, marca: marca(p.id) }))}
            valor={pestana}
            onCambio={(id) => setPestana(id as Pestana)}
            className="shadow-[inset_0_1px_2px_rgb(138_90_0/0.10)] max-sm:[&>[role=tab]]:px-2"
          />
          <div className="flex flex-wrap items-center gap-2">
            {pestana !== "diapositivas" && <BotonSustentar clase={clase} className="max-sm:hidden" />}
            <Descargas clase={clase} />
          </div>
        </div>

        {estado === "error" && faltaAlgo && (
          <Aviso tipo="error" titulo="Faltó una parte de tu material." className="mt-4">
            <p>{clase.errores.material ?? "El Redactor no alcanzó a terminar todo."}</p>
            <Boton variante="secundario" tamano="sm" className="mt-3" onClick={() => void reintentar(clase.id, "material")}>
              <Icono nombre="reintentar" tamano={16} /> Reintentar lo que faltó
            </Boton>
          </Aviso>
        )}

        <div
          role="tabpanel"
          id={idPanel(idBase, pestana)}
          aria-labelledby={idPestana(idBase, pestana)}
          tabIndex={0}
          className="mt-3 min-w-0 rounded-tarjeta sm:mt-5"
        >
          {contenido}
        </div>
        {/* Los paneles de las otras pestañas existen vacíos y ocultos: cada aria-controls apunta a uno. */}
        {PESTANAS.filter((p) => p.id !== pestana).map((p) => (
          <div key={p.id} role="tabpanel" id={idPanel(idBase, p.id)} aria-labelledby={idPestana(idBase, p.id)} hidden />
        ))}
      </Marco>

      {/* Con el simulacro ya rendido no queda aviso arriba: el material cierra, como los demás
          pasos, con el botón al paso que sigue (abajo a la derecha). */}
      {sim && (
        <div className="flex justify-end">
          <Boton tamano="lg" onClick={() => onIr("simulacro")}>
            Ver mi simulacro <Icono nombre="flecha" />
          </Boton>
        </div>
      )}
    </CabeceraPaso>
  );
}
