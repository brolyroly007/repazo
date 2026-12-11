"use client";

import type { Clase } from "../tipos";
import { aInstante, fechaLegible } from "../fechas";

/* Archivos que el estudiante se lleva: diapositivas (.pptx), apuntes (.docx) y agenda (.ics). */

function bajar(blob: Blob, nombre: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function nombreArchivo(c: Clase, extension: string): string {
  const base = (c.titulo || "clase")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase()
    .slice(0, 60);
  return `repazo-${base || "clase"}.${extension}`;
}

const TINTA = "1E1A16";
const PAPEL = "FBF7EF";
const ACENTOS = ["E5A436", "EF6F57", "3D8FD1", "4FA67A", "8C7AE6", "E0699A"];

export async function descargarDiapositivas(c: Clase) {
  if (!c.material) return;
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pptx = new PptxGenJS();
  pptx.layout = "LAYOUT_WIDE"; // 13,33 x 7,5 pulgadas
  pptx.title = c.titulo;
  pptx.author = "Repazo";
  const temas = c.analisis?.temas ?? [];
  const diapositivas = c.material.diapositivas;

  diapositivas.forEach((d, i) => {
    const s = pptx.addSlide();
    const esPortada = i === 0;
    const esCierre = i === diapositivas.length - 1 && diapositivas.length > 2;
    const indiceTema = temas.findIndex((t) => t.id === d.tema_id);
    const acento = ACENTOS[(indiceTema >= 0 ? indiceTema : i) % ACENTOS.length];

    if (esPortada) {
      s.background = { color: TINTA };
      s.addShape("rect", { x: 0.7, y: 4.62, w: 3.2, h: 0.12, fill: { color: "E5A436" } });
      s.addText(d.titulo, {
        x: 0.7, y: 1.6, w: 11.5, h: 2.4,
        fontFace: "Georgia", fontSize: 44, bold: true, color: PAPEL, valign: "bottom",
      });
      s.addText(d.puntos.join(" · "), {
        x: 0.7, y: 4.95, w: 11.5, h: 1.1, fontFace: "Calibri", fontSize: 20, color: "D9D2C5",
      });
      s.addText(c.curso || "Repazo", {
        x: 0.7, y: 0.6, w: 8, h: 0.5, fontFace: "Calibri", fontSize: 14, color: "B8AF9F", bold: true,
      });
    } else {
      s.background = { color: esCierre ? "F3ECDF" : PAPEL };
      s.addShape("rect", { x: 0, y: 0, w: 0.28, h: 7.5, fill: { color: acento } });
      const etiqueta = esCierre ? "Para no olvidar" : indiceTema >= 0 ? temas[indiceTema].nombre : "";
      if (etiqueta) {
        s.addText(etiqueta.toUpperCase(), {
          x: 0.8, y: 0.45, w: 11, h: 0.4, fontFace: "Calibri", fontSize: 12, bold: true, color: acento,
          charSpacing: 2,
        });
      }
      s.addText(d.titulo, {
        x: 0.8, y: 0.85, w: 11.7, h: 1.2, fontFace: "Georgia", fontSize: 32, bold: true, color: TINTA,
        valign: "top",
      });
      s.addText(
        d.puntos.map((p) => ({ text: p, options: { bullet: { code: "25CF" }, paraSpaceAfter: 14 } })),
        { x: 0.9, y: 2.25, w: 11.4, h: 4.6, fontFace: "Calibri", fontSize: 22, color: "3A332C", valign: "top" },
      );
    }
    s.addText(`${i + 1}`, {
      x: 12.3, y: 6.9, w: 0.7, h: 0.4, fontSize: 11, color: esPortada ? "B8AF9F" : "8A8174", align: "right",
    });
    if (d.nota) s.addNotes(d.nota);
  });

  const blob = (await pptx.write({ outputType: "blob" })) as Blob;
  bajar(blob, nombreArchivo(c, "pptx"));
}

export async function descargarApuntes(c: Clase) {
  if (!c.material && !c.apuntes) return;
  const d = await import("docx");
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType } = d;
  const bloques: InstanceType<typeof Paragraph>[] = [];

  const parrafo = (texto: string, op: { negrita?: boolean; cursiva?: boolean; color?: string } = {}) =>
    new Paragraph({
      spacing: { after: 140, line: 300 },
      children: [new TextRun({ text: texto, bold: op.negrita, italics: op.cursiva, color: op.color })],
    });
  const vineta = (texto: string) =>
    new Paragraph({ bullet: { level: 0 }, spacing: { after: 80 }, children: [new TextRun(texto)] });
  const subtitulo = (texto: string) =>
    new Paragraph({ heading: HeadingLevel.HEADING_3, spacing: { before: 200, after: 100 }, children: [new TextRun(texto)] });

  bloques.push(
    new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(c.titulo || "Apuntes de clase")] }),
    new Paragraph({
      spacing: { after: 300 },
      children: [
        new TextRun({
          text: [c.curso, `Examen: ${fechaLegible(c.fechaExamen)}`].filter(Boolean).join(" · "),
          color: "7A7064",
        }),
      ],
    }),
  );

  const r = c.material?.resumen;
  if (r) {
    bloques.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Resumen")] }));
    bloques.push(parrafo(r.idea_central, { negrita: true }));
    r.puntos_clave.forEach((p) => bloques.push(vineta(p)));
    bloques.push(subtitulo("Conceptos"));
    r.conceptos.forEach((k) =>
      bloques.push(
        new Paragraph({
          spacing: { after: 100 },
          children: [new TextRun({ text: `${k.termino}: `, bold: true }), new TextRun(k.definicion)],
        }),
      ),
    );
    bloques.push(parrafo(r.para_recordar, { cursiva: true, color: "8A5A00" }));
  }

  if (c.apuntes) {
    bloques.push(new Paragraph({ heading: HeadingLevel.HEADING_1, pageBreakBefore: true, children: [new TextRun("Apuntes por tema")] }));
    c.apuntes.secciones.forEach((s, i) => {
      bloques.push(
        new Paragraph({
          heading: HeadingLevel.HEADING_2,
          spacing: { before: 280, after: 120 },
          children: [new TextRun(`${i + 1}. ${s.titulo}`), ...(s.momento ? [new TextRun({ text: `  (min ${s.momento})`, color: "8A8174", size: 20 })] : [])],
        }),
      );
      s.explicacion.split(/\n\s*\n/).forEach((p) => bloques.push(parrafo(p.trim())));
      bloques.push(subtitulo("Ideas clave"));
      s.ideas_clave.forEach((x) => bloques.push(vineta(x)));
      bloques.push(subtitulo("Ejemplo"));
      bloques.push(parrafo(s.ejemplo));
      if (s.errores_comunes.length) {
        bloques.push(subtitulo("Cuidado con"));
        s.errores_comunes.forEach((x) => bloques.push(vineta(x)));
      }
    });
  }

  bloques.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 400 },
      children: [new TextRun({ text: "Hecho con Repazo", color: "A39A8C", size: 18 })],
    }),
  );

  const doc = new Document({
    creator: "Repazo",
    title: c.titulo,
    styles: { default: { document: { run: { font: "Calibri", size: 23 } } } },
    numbering: { config: [] },
    sections: [{ children: bloques }],
  });
  bajar(await Packer.toBlob(doc), nombreArchivo(c, "docx"));
}

function utc(local: string, zona: string): string {
  return new Date(aInstante(local, zona)).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function escaparICS(t: string): string {
  return t.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function descargarAgenda(c: Clase) {
  if (!c.agenda) return;
  const temas = c.analisis?.temas ?? [];
  const enlace = `${location.origin}/clase/${c.id}`;
  const ahora = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const eventos = c.agenda.eventos.map((e) => {
    const nombres = e.tema_ids.map((id) => temas.find((t) => t.id === id)?.nombre ?? id).join(", ");
    return [
      "BEGIN:VEVENT",
      `UID:${c.id}-${e.id}@repazo`,
      `DTSTAMP:${ahora}`,
      `DTSTART:${utc(e.inicio, c.agenda!.zona)}`,
      `DTEND:${utc(e.fin, c.agenda!.zona)}`,
      `SUMMARY:${escaparICS(e.tipo === "sesion" ? `Repazo · ${e.titulo}` : "Repazo · Reevaluación")}`,
      `DESCRIPTION:${escaparICS(`Temas: ${nombres}${e.objetivo ? `\nObjetivo: ${e.objetivo}` : ""}\nÁbrelo aquí: ${enlace}`)}`,
      `URL:${enlace}`,
      "BEGIN:VALARM",
      "TRIGGER:-PT15M",
      "ACTION:DISPLAY",
      "DESCRIPTION:Repaso",
      "END:VALARM",
      "END:VEVENT",
    ].join("\r\n");
  });
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Repazo//ES", "CALSCALE:GREGORIAN", ...eventos, "END:VCALENDAR"].join("\r\n");
  bajar(new Blob([ics], { type: "text/calendar;charset=utf-8" }), nombreArchivo(c, "ics"));
}

/** El plan en el formato que entiende el panel de Repazo para Deska (se pega en el panel). */
export function datosParaDeska(c: Clase): string {
  const dominio = new Map<string, number>();
  for (const i of c.intentos) for (const d of i.correccion?.dominio ?? []) dominio.set(d.tema_id, Math.round(d.porcentaje));
  const preguntas = [...(c.practica ?? []), ...c.intentos.flatMap((i) => i.examen.preguntas)]
    .filter((p) => p.tipo === "opcion_multiple" && p.correcta >= 0 && p.opciones.length >= 2)
    .filter((p, i, todas) => todas.findIndex((x) => x.enunciado === p.enunciado) === i)
    .slice(0, 40);
  return JSON.stringify({
    repazo: 1,
    clase: c.titulo,
    curso: c.curso || c.analisis?.curso || "",
    examen: c.fechaExamen,
    temas: (c.analisis?.temas ?? []).map((t) => ({ id: t.id, nombre: t.nombre, dominio: dominio.get(t.id) ?? null })),
    sesiones: (c.agenda?.eventos ?? []).map((e) => ({
      id: e.id,
      tipo: e.tipo,
      titulo: e.titulo,
      inicio: e.inicio,
      fin: e.fin,
      temas: e.tema_ids,
      objetivo: e.objetivo ?? "",
      hecha: !!e.hecha,
    })),
    practica: preguntas.map((p, i) => ({
      id: `q${i + 1}`,
      tema: p.tema_id,
      enunciado: p.enunciado,
      opciones: p.opciones,
      correcta: p.correcta,
      explicacion: p.explicacion,
    })),
  });
}
